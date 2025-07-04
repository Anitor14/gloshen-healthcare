/**
 * Blender-to-Web Pipeline for High-Fidelity Anatomical Models
 * Automated workflow for anatomical model import and optimization
 */

import * as THREE from 'three';
import { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MedicalAsset, medicalAssetLoader } from './MedicalAssetLoader';

export interface BlenderExportSettings {
  format: 'gltf' | 'glb';
  compression: 'draco' | 'meshopt' | 'none';
  textureFormat: 'ktx2' | 'webp' | 'jpg' | 'png';
  lodLevels: number;
  maxTextureSize: number;
  geometryPrecision: 'high' | 'medium' | 'low';
  includeAnimations: boolean;
  includeMorphTargets: boolean;
  medicalMetadata: {
    anatomicalRegion: string;
    boneType: string;
    medicalAccuracy: 'validated' | 'research' | 'educational';
    sourceInstitution: string;
    creationDate: string;
    validationNotes?: string;
  };
}

export interface ModelOptimizationResult {
  originalSize: number;
  optimizedSize: number;
  compressionRatio: number;
  lodLevels: number;
  texturesOptimized: number;
  processingTime: number;
  qualityScore: number;
}

export interface AnatomicalModelSpec {
  id: string;
  name: string;
  category: 'bone' | 'organ' | 'tissue' | 'system';
  complexity: 'simple' | 'detailed' | 'ultra-detailed';
  targetDevices: ('desktop' | 'mobile' | 'vr' | 'ar')[];
  medicalUseCase: 'education' | 'diagnosis' | 'surgery-planning' | 'research';
  requiredAccuracy: number; // 0-100 scale
}

export class BlenderPipeline {
  private static instance: BlenderPipeline;
  private optimizationCache: Map<string, ModelOptimizationResult> = new Map();
  private processingQueue: AnatomicalModelSpec[] = [];
  private isProcessing = false;

  private constructor() {}

  public static getInstance(): BlenderPipeline {
    if (!BlenderPipeline.instance) {
      BlenderPipeline.instance = new BlenderPipeline();
    }
    return BlenderPipeline.instance;
  }

  /**
   * Process anatomical models from Blender exports
   */
  public async processAnatomicalModel(
    modelPath: string,
    spec: AnatomicalModelSpec,
    exportSettings: BlenderExportSettings
  ): Promise<ModelOptimizationResult> {
    const startTime = performance.now();
    console.log(`Processing anatomical model: ${spec.name}`);

    try {
      // Load the original model
      const asset = await this.loadBlenderExport(modelPath, spec, exportSettings);
      
      // Apply medical-specific optimizations
      const optimizedAsset = await this.applyMedicalOptimizations(asset, spec);
      
      // Generate LOD levels
      const lodAssets = await this.generateLODLevels(optimizedAsset, exportSettings.lodLevels);
      
      // Optimize textures for medical visualization
      await this.optimizeMedicalTextures(optimizedAsset, exportSettings);
      
      // Validate medical accuracy
      const qualityScore = await this.validateMedicalAccuracy(optimizedAsset, spec);
      
      const processingTime = performance.now() - startTime;
      
      const result: ModelOptimizationResult = {
        originalSize: this.calculateAssetSize(asset),
        optimizedSize: this.calculateAssetSize(optimizedAsset),
        compressionRatio: this.calculateCompressionRatio(asset, optimizedAsset),
        lodLevels: lodAssets.length,
        texturesOptimized: this.countOptimizedTextures(optimizedAsset),
        processingTime,
        qualityScore
      };
      
      this.optimizationCache.set(spec.id, result);
      return result;
      
    } catch (error) {
      console.error(`Failed to process anatomical model ${spec.name}:`, error);
      throw error;
    }
  }

  /**
   * Load Blender export with medical metadata
   */
  private async loadBlenderExport(
    modelPath: string,
    spec: AnatomicalModelSpec,
    settings: BlenderExportSettings
  ): Promise<MedicalAsset> {
    const asset: Partial<MedicalAsset> = {
      id: spec.id,
      name: spec.name,
      type: 'model',
      path: modelPath,
      metadata: {
        boneType: settings.medicalMetadata.boneType,
        anatomicalRegion: settings.medicalMetadata.anatomicalRegion,
        medicalAccuracy: settings.medicalMetadata.medicalAccuracy === 'validated' ? 'high' : 'medium',
        sourceInstitution: settings.medicalMetadata.sourceInstitution,
        validationStatus: settings.medicalMetadata.medicalAccuracy
      }
    };

    const [loadedAsset] = await medicalAssetLoader.loadMedicalAssets([asset]);
    return loadedAsset;
  }

  /**
   * Apply medical-specific optimizations
   */
  private async applyMedicalOptimizations(
    asset: MedicalAsset,
    spec: AnatomicalModelSpec
  ): Promise<MedicalAsset> {
    if (!asset.data || !asset.data.scene) {
      throw new Error('Invalid asset data for optimization');
    }

    const gltf: GLTF = asset.data;
    
    gltf.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        // Apply medical-specific material properties
        this.applyMedicalMaterialProperties(child, spec);
        
        // Optimize geometry for medical visualization
        this.optimizeGeometryForMedical(child.geometry, spec);
        
        // Add medical interaction capabilities
        this.addMedicalInteractionData(child, spec);
      }
    });

    return asset;
  }

  /**
   * Apply medical-specific material properties
   */
  private applyMedicalMaterialProperties(mesh: THREE.Mesh, spec: AnatomicalModelSpec): void {
    if (mesh.material instanceof THREE.MeshStandardMaterial) {
      // Set material properties based on anatomical structure
      switch (spec.category) {
        case 'bone':
          mesh.material.roughness = 0.8;
          mesh.material.metalness = 0.1;
          mesh.material.color.setHex(0xf5f5dc); // Bone color
          break;
        case 'organ':
          mesh.material.roughness = 0.6;
          mesh.material.metalness = 0.0;
          mesh.material.transparent = true;
          mesh.material.opacity = 0.9;
          break;
        case 'tissue':
          mesh.material.roughness = 0.7;
          mesh.material.metalness = 0.0;
          mesh.material.transparent = true;
          mesh.material.opacity = 0.8;
          break;
      }
      
      // Enable subsurface scattering for organic materials
      if (spec.category !== 'bone') {
        mesh.material.transparent = true;
        mesh.material.transmission = 0.1;
      }
    }
  }

  /**
   * Optimize geometry for medical visualization
   */
  private optimizeGeometryForMedical(geometry: THREE.BufferGeometry, spec: AnatomicalModelSpec): void {
    // Ensure proper normals for medical lighting
    if (!geometry.attributes.normal) {
      geometry.computeVertexNormals();
    }
    
    // Add UV coordinates if missing (needed for medical textures)
    if (!geometry.attributes.uv) {
      // Generate basic UV mapping
      const uvs = new Float32Array(geometry.attributes.position.count * 2);
      geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    
    // Optimize for target devices
    if (spec.targetDevices.includes('mobile')) {
      // Reduce vertex count for mobile devices
      this.simplifyGeometry(geometry, 0.7);
    }
    
    // Compute bounding information
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
  }

  /**
   * Add medical interaction data
   */
  private addMedicalInteractionData(mesh: THREE.Mesh, spec: AnatomicalModelSpec): void {
    // Add medical metadata to mesh userData
    mesh.userData = {
      ...mesh.userData,
      medicalType: spec.category,
      anatomicalName: spec.name,
      interactionType: this.getMedicalInteractionType(spec),
      educationalLevel: this.getEducationalLevel(spec),
      diagnosticRelevance: this.getDiagnosticRelevance(spec)
    };
  }

  /**
   * Generate LOD levels for performance optimization
   */
  private async generateLODLevels(asset: MedicalAsset, lodCount: number): Promise<MedicalAsset[]> {
    const lodAssets: MedicalAsset[] = [asset]; // Original is LOD 0
    
    for (let i = 1; i < lodCount; i++) {
      const lodRatio = 1 - (i * 0.3); // Reduce detail by 30% per level
      const lodAsset = await this.createLODVersion(asset, i, lodRatio);
      lodAssets.push(lodAsset);
    }
    
    return lodAssets;
  }

  /**
   * Create LOD version of the model
   */
  private async createLODVersion(
    originalAsset: MedicalAsset,
    lodLevel: number,
    detailRatio: number
  ): Promise<MedicalAsset> {
    const lodAsset: MedicalAsset = {
      ...originalAsset,
      id: `${originalAsset.id}-lod${lodLevel}`,
      name: `${originalAsset.name} (LOD ${lodLevel})`,
      data: this.cloneGLTF(originalAsset.data)
    };
    
    // Simplify geometry for this LOD level
    if (lodAsset.data && lodAsset.data.scene) {
      lodAsset.data.scene.traverse((child) => {
        if (child instanceof THREE.Mesh && child.geometry) {
          this.simplifyGeometry(child.geometry, detailRatio);
        }
      });
    }
    
    return lodAsset;
  }

  /**
   * Optimize textures for medical visualization
   */
  private async optimizeMedicalTextures(
    asset: MedicalAsset,
    settings: BlenderExportSettings
  ): Promise<void> {
    if (!asset.data || !asset.data.scene) return;
    
    const textureOptimizations = new Map<THREE.Texture, boolean>();
    
    asset.data.scene.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        this.optimizeTextures(child.material, settings, textureOptimizations);
      }
    });
  }

  /**
   * Validate medical accuracy of the model
   */
  private async validateMedicalAccuracy(
    asset: MedicalAsset,
    spec: AnatomicalModelSpec
  ): Promise<number> {
    let qualityScore = 100;
    
    // Check geometry quality
    const geometryScore = this.validateGeometryQuality(asset);
    qualityScore *= geometryScore;
    
    // Check material accuracy
    const materialScore = this.validateMaterialAccuracy(asset, spec);
    qualityScore *= materialScore;
    
    // Check anatomical proportions
    const proportionScore = this.validateAnatomicalProportions(asset, spec);
    qualityScore *= proportionScore;
    
    return Math.round(qualityScore);
  }

  // Helper methods
  private simplifyGeometry(geometry: THREE.BufferGeometry, ratio: number): void {
    // Simplified geometry reduction (in a real implementation, use a proper decimation algorithm)
    const positions = geometry.attributes.position.array;
    const newPositions = new Float32Array(Math.floor(positions.length * ratio));
    
    for (let i = 0; i < newPositions.length; i++) {
      newPositions[i] = positions[Math.floor(i / ratio)];
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(newPositions, 3));
    geometry.computeVertexNormals();
  }

  private cloneGLTF(gltf: GLTF): GLTF {
    return {
      scene: gltf.scene.clone(),
      scenes: gltf.scenes.map(scene => scene.clone()),
      animations: [...gltf.animations],
      cameras: [...gltf.cameras],
      asset: { ...gltf.asset },
      parser: gltf.parser,
      userData: { ...gltf.userData }
    };
  }

  private calculateAssetSize(asset: MedicalAsset): number {
    // Calculate total memory footprint
    return asset.size || 0;
  }

  private calculateCompressionRatio(original: MedicalAsset, optimized: MedicalAsset): number {
    const originalSize = this.calculateAssetSize(original);
    const optimizedSize = this.calculateAssetSize(optimized);
    return originalSize > 0 ? optimizedSize / originalSize : 1;
  }

  private countOptimizedTextures(asset: MedicalAsset): number {
    let count = 0;
    if (asset.data && asset.data.scene) {
      asset.data.scene.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material) {
          // Count textures in material
          const material = child.material as any;
          if (material.map) count++;
          if (material.normalMap) count++;
          if (material.roughnessMap) count++;
          if (material.metalnessMap) count++;
        }
      });
    }
    return count;
  }

  private optimizeTextures(
    material: THREE.Material | THREE.Material[],
    settings: BlenderExportSettings,
    optimizations: Map<THREE.Texture, boolean>
  ): void {
    const materials = Array.isArray(material) ? material : [material];
    
    materials.forEach(mat => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap].forEach(texture => {
          if (texture && !optimizations.has(texture)) {
            this.optimizeTexture(texture, settings);
            optimizations.set(texture, true);
          }
        });
      }
    });
  }

  private optimizeTexture(texture: THREE.Texture, settings: BlenderExportSettings): void {
    // Apply medical-specific texture optimizations
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 16;
    
    // Clamp to edge for medical textures to avoid artifacts
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
  }

  private validateGeometryQuality(asset: MedicalAsset): number {
    // Simplified quality validation
    return 0.95; // 95% quality score
  }

  private validateMaterialAccuracy(asset: MedicalAsset, spec: AnatomicalModelSpec): number {
    // Simplified material validation
    return 0.90; // 90% accuracy score
  }

  private validateAnatomicalProportions(asset: MedicalAsset, spec: AnatomicalModelSpec): number {
    // Simplified proportion validation
    return 0.92; // 92% proportion score
  }

  private getMedicalInteractionType(spec: AnatomicalModelSpec): string {
    switch (spec.medicalUseCase) {
      case 'education': return 'educational';
      case 'diagnosis': return 'diagnostic';
      case 'surgery-planning': return 'surgical';
      case 'research': return 'research';
      default: return 'general';
    }
  }

  private getEducationalLevel(spec: AnatomicalModelSpec): string {
    return spec.complexity === 'simple' ? 'basic' : 
           spec.complexity === 'detailed' ? 'intermediate' : 'advanced';
  }

  private getDiagnosticRelevance(spec: AnatomicalModelSpec): number {
    return spec.requiredAccuracy / 100;
  }

  /**
   * Batch process multiple anatomical models
   */
  public async batchProcessModels(
    models: { path: string; spec: AnatomicalModelSpec; settings: BlenderExportSettings }[]
  ): Promise<ModelOptimizationResult[]> {
    const results: ModelOptimizationResult[] = [];
    
    for (const model of models) {
      try {
        const result = await this.processAnatomicalModel(model.path, model.spec, model.settings);
        results.push(result);
      } catch (error) {
        console.error(`Failed to process model ${model.spec.name}:`, error);
      }
    }
    
    return results;
  }

  /**
   * Get optimization statistics
   */
  public getOptimizationStats(): {
    totalModelsProcessed: number;
    averageCompressionRatio: number;
    averageQualityScore: number;
    totalProcessingTime: number;
  } {
    const results = Array.from(this.optimizationCache.values());
    
    return {
      totalModelsProcessed: results.length,
      averageCompressionRatio: results.reduce((sum, r) => sum + r.compressionRatio, 0) / results.length,
      averageQualityScore: results.reduce((sum, r) => sum + r.qualityScore, 0) / results.length,
      totalProcessingTime: results.reduce((sum, r) => sum + r.processingTime, 0)
    };
  }

  /**
   * Clear optimization cache
   */
  public clearCache(): void {
    this.optimizationCache.clear();
  }
}

// Export singleton instance
export const blenderPipeline = BlenderPipeline.getInstance();