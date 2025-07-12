/**
 * Advanced Medical Asset Loader for 3D Models and Textures
 * Handles GLB/GLTF loading, texture streaming, and asset caching
 */

import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface MedicalAsset {
  id: string;
  name: string;
  type: 'model' | 'texture' | 'animation';
  path: string;
  size: number;
  loaded: boolean;
  progress: number;
  error?: string;
  data?: any;
  metadata?: {
    boneType?: string;
    fractureType?: string;
    anatomicalRegion?: string;
    medicalAccuracy?: 'high' | 'medium' | 'low';
    sourceInstitution?: string;
    validationStatus?: 'validated' | 'pending' | 'unvalidated';
  };
}

export interface LoadingProgress {
  totalAssets: number;
  loadedAssets: number;
  currentAsset: string;
  overallProgress: number;
  estimatedTimeRemaining: number;
}

export class MedicalAssetLoader {
  private static instance: MedicalAssetLoader;
  private gltfLoader: GLTFLoader;
  private dracoLoader: DRACOLoader;
  private ktx2Loader: KTX2Loader;
  private textureLoader: THREE.TextureLoader;
  private loadingManager: THREE.LoadingManager;
  private assetCache: Map<string, MedicalAsset> = new Map();
  private loadingQueue: MedicalAsset[] = [];
  private isLoading = false;
  private progressCallback?: (progress: LoadingProgress) => void;
  private errorCallback?: (error: string, asset: MedicalAsset) => void;

  private constructor() {
    this.setupLoaders();
  }

  public static getInstance(): MedicalAssetLoader {
    if (!MedicalAssetLoader.instance) {
      MedicalAssetLoader.instance = new MedicalAssetLoader();
    }
    return MedicalAssetLoader.instance;
  }

  private setupLoaders(): void {
    // Setup loading manager
    this.loadingManager = new THREE.LoadingManager();
    this.loadingManager.onLoad = () => {
      console.log('All medical assets loaded successfully');
    };
    this.loadingManager.onError = (url) => {
      console.error('Failed to load asset:', url);
    };

    // Setup GLTF loader with optimizations
    this.gltfLoader = new GLTFLoader(this.loadingManager);
    
    // Setup DRACO loader for compressed geometry
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('/draco/');
    this.dracoLoader.setDecoderConfig({ type: 'js' });
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    // Setup KTX2 loader for compressed textures
    this.ktx2Loader = new KTX2Loader();
    this.ktx2Loader.setTranscoderPath('/basis/');
    this.gltfLoader.setKTX2Loader(this.ktx2Loader);

    // Setup Meshopt decoder for additional compression
    this.gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    // Setup texture loader
    this.textureLoader = new THREE.TextureLoader(this.loadingManager);
  }

  public async loadMedicalAssets(assets: Partial<MedicalAsset>[]): Promise<MedicalAsset[]> {
    const medicalAssets: MedicalAsset[] = assets.map((asset, index) => ({
      id: asset.id || `asset-${index}`,
      name: asset.name || `Medical Asset ${index}`,
      type: asset.type || 'model',
      path: asset.path || '',
      size: asset.size || 0,
      loaded: false,
      progress: 0,
      metadata: asset.metadata || {}
    }));

    this.loadingQueue = [...medicalAssets];
    return this.processLoadingQueue();
  }

  private async processLoadingQueue(): Promise<MedicalAsset[]> {
    if (this.isLoading) {
      console.warn('Asset loading already in progress');
      return [];
    }

    this.isLoading = true;
    const loadedAssets: MedicalAsset[] = [];
    const startTime = performance.now();

    try {
      for (let i = 0; i < this.loadingQueue.length; i++) {
        const asset = this.loadingQueue[i];
        
        // Check cache first
        const cachedAsset = this.assetCache.get(asset.id);
        if (cachedAsset && cachedAsset.loaded) {
          loadedAssets.push(cachedAsset);
          this.updateProgress(i + 1, this.loadingQueue.length, asset.name, startTime);
          continue;
        }

        try {
          const loadedAsset = await this.loadSingleAsset(asset);
          this.assetCache.set(asset.id, loadedAsset);
          loadedAssets.push(loadedAsset);
          this.updateProgress(i + 1, this.loadingQueue.length, asset.name, startTime);
        } catch (error) {
          console.error(`Failed to load asset ${asset.name}:`, error);
          asset.error = error instanceof Error ? error.message : 'Unknown error';
          if (this.errorCallback) {
            this.errorCallback(asset.error, asset);
          }
        }
      }
    } finally {
      this.isLoading = false;
      this.loadingQueue = [];
    }

    return loadedAssets;
  }

  private async loadSingleAsset(asset: MedicalAsset): Promise<MedicalAsset> {
    return new Promise((resolve, reject) => {
      const onProgress = (progress: ProgressEvent) => {
        if (progress.lengthComputable) {
          asset.progress = (progress.loaded / progress.total) * 100;
        }
      };

      const onError = (error: any) => {
        reject(new Error(`Failed to load ${asset.type} from ${asset.path}: ${error.message || error}`));
      };

      switch (asset.type) {
        case 'model':
          this.loadGLTFModel(asset, onProgress, resolve, onError);
          break;
        case 'texture':
          this.loadTexture(asset, onProgress, resolve, onError);
          break;
        default:
          reject(new Error(`Unsupported asset type: ${asset.type}`));
      }
    });
  }

  private loadGLTFModel(
    asset: MedicalAsset,
    onProgress: (progress: ProgressEvent) => void,
    onLoad: (asset: MedicalAsset) => void,
    onError: (error: any) => void
  ): void {
    this.gltfLoader.load(
      asset.path,
      (gltf: GLTF) => {
        // Process and optimize the loaded model
        this.optimizeGLTFModel(gltf);
        
        asset.data = gltf;
        asset.loaded = true;
        asset.progress = 100;
        asset.size = this.calculateModelSize(gltf);
        
        // Add medical-specific metadata
        this.extractMedicalMetadata(asset, gltf);
        
        console.log(`Successfully loaded medical model: ${asset.name}`);
        onLoad(asset);
      },
      onProgress,
      onError
    );
  }

  private loadTexture(
    asset: MedicalAsset,
    onProgress: (progress: ProgressEvent) => void,
    onLoad: (asset: MedicalAsset) => void,
    onError: (error: any) => void
  ): void {
    this.textureLoader.load(
      asset.path,
      (texture: THREE.Texture) => {
        // Optimize texture settings
        this.optimizeTexture(texture);
        
        asset.data = texture;
        asset.loaded = true;
        asset.progress = 100;
        asset.size = this.calculateTextureSize(texture);
        
        console.log(`Successfully loaded medical texture: ${asset.name}`);
        onLoad(asset);
      },
      onProgress,
      onError
    );
  }

  private optimizeGLTFModel(gltf: GLTF): void {
    gltf.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        // Enable shadows
        child.castShadow = true;
        child.receiveShadow = true;
        
        // Optimize materials
        if (child.material instanceof THREE.Material) {
          this.optimizeMaterial(child.material);
        }
        
        // Optimize geometry
        if (child.geometry) {
          child.geometry.computeBoundingSphere();
          child.geometry.computeBoundingBox();
        }
      }
    });
  }

  private optimizeMaterial(material: THREE.Material): void {
    if (material instanceof THREE.MeshStandardMaterial) {
      // Enable proper lighting
      material.needsUpdate = true;
      
      // Optimize for medical visualization
      material.roughness = material.roughness || 0.7;
      material.metalness = material.metalness || 0.1;
    }
  }

  private optimizeTexture(texture: THREE.Texture): void {
    // Set appropriate texture settings for medical imagery
    texture.generateMipmaps = true;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 16; // Maximum anisotropic filtering
    texture.flipY = false; // Common for medical textures
  }

  private calculateModelSize(gltf: GLTF): number {
    let totalSize = 0;
    gltf.scene.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const geometry = child.geometry;
        const attributes = geometry.attributes;
        
        for (const attributeName in attributes) {
          const attribute = attributes[attributeName];
          totalSize += attribute.array.byteLength;
        }
        
        if (geometry.index) {
          totalSize += geometry.index.array.byteLength;
        }
      }
    });
    return totalSize;
  }

  private calculateTextureSize(texture: THREE.Texture): number {
    if (texture.image) {
      const { width, height } = texture.image;
      return width * height * 4; // Assuming RGBA
    }
    return 0;
  }

  private extractMedicalMetadata(asset: MedicalAsset, gltf: GLTF): void {
    // Extract medical-specific information from GLTF extras
    const extras = gltf.asset?.extras;
    if (extras) {
      asset.metadata = {
        ...asset.metadata,
        boneType: extras.boneType,
        fractureType: extras.fractureType,
        anatomicalRegion: extras.anatomicalRegion,
        medicalAccuracy: extras.medicalAccuracy || 'medium',
        sourceInstitution: extras.sourceInstitution,
        validationStatus: extras.validationStatus || 'unvalidated'
      };
    }
  }

  private updateProgress(
    loadedCount: number,
    totalCount: number,
    currentAsset: string,
    startTime: number
  ): void {
    const progress: LoadingProgress = {
      totalAssets: totalCount,
      loadedAssets: loadedCount,
      currentAsset,
      overallProgress: (loadedCount / totalCount) * 100,
      estimatedTimeRemaining: this.calculateETA(loadedCount, totalCount, startTime)
    };

    if (this.progressCallback) {
      this.progressCallback(progress);
    }
  }

  private calculateETA(loaded: number, total: number, startTime: number): number {
    if (loaded === 0) return 0;
    
    const elapsed = performance.now() - startTime;
    const rate = loaded / elapsed;
    const remaining = total - loaded;
    
    return remaining / rate;
  }

  // Public API methods
  public setProgressCallback(callback: (progress: LoadingProgress) => void): void {
    this.progressCallback = callback;
  }

  public setErrorCallback(callback: (error: string, asset: MedicalAsset) => void): void {
    this.errorCallback = callback;
  }

  public getAsset(id: string): MedicalAsset | undefined {
    return this.assetCache.get(id);
  }

  public getAllAssets(): MedicalAsset[] {
    return Array.from(this.assetCache.values());
  }

  public clearCache(): void {
    this.assetCache.clear();
  }

  public preloadCommonAssets(): Promise<MedicalAsset[]> {
    const commonAssets: Partial<MedicalAsset>[] = [
      {
        id: 'femur-model',
        name: 'Femur Bone Model',
        type: 'model',
        path: '/models/medical/femur.glb',
        metadata: {
          boneType: 'femur',
          anatomicalRegion: 'leg',
          medicalAccuracy: 'high'
        }
      },
      {
        id: 'tibia-model',
        name: 'Tibia Bone Model',
        type: 'model',
        path: '/models/medical/tibia.glb',
        metadata: {
          boneType: 'tibia',
          anatomicalRegion: 'leg',
          medicalAccuracy: 'high'
        }
      },
      {
        id: 'humerus-model',
        name: 'Humerus Bone Model',
        type: 'model',
        path: '/models/medical/humerus.glb',
        metadata: {
          boneType: 'humerus',
          anatomicalRegion: 'arm',
          medicalAccuracy: 'high'
        }
      },
      {
        id: 'skull-model',
        name: 'Skull Model',
        type: 'model',
        path: '/models/medical/skull.glb',
        metadata: {
          boneType: 'skull',
          anatomicalRegion: 'head',
          medicalAccuracy: 'high'
        }
      }
    ];

    return this.loadMedicalAssets(commonAssets);
  }

  public dispose(): void {
    this.dracoLoader.dispose();
    this.ktx2Loader.dispose();
    this.clearCache();
  }
}

// Export singleton instance
export const medicalAssetLoader = MedicalAssetLoader.getInstance();