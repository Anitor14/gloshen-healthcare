# Medical Games Platform - Performance Optimization Guide

## Performance Philosophy

The Medical Games Platform demands exceptional performance to deliver seamless educational experiences. Our optimization strategy focuses on achieving sub-second load times, 60+ FPS rendering, and responsive interactions across all devices while maintaining medical accuracy and accessibility.

## Performance Targets

### Core Performance Metrics
- **Initial Load Time**: < 2 seconds
- **Time to Interactive**: < 3 seconds
- **3D Rendering**: 60+ FPS on desktop, 30+ FPS on mobile
- **Memory Usage**: < 512MB on mobile, < 2GB on desktop
- **Network Requests**: < 50 initial requests
- **Bundle Size**: < 1MB initial, < 5MB total

### Medical-Specific Metrics
- **3D Model Load Time**: < 500ms per organ
- **Animation Smoothness**: 0 frame drops during medical simulations
- **UE5 Integration Latency**: < 100ms
- **AI Response Time**: < 200ms for personalization
- **Accessibility Response**: < 50ms for screen reader updates

## 1. Frontend Performance Optimization

### React Performance Optimization
```typescript
// packages/frontend/src/hooks/usePerformanceOptimization.ts
import { useCallback, useMemo, useRef, useEffect } from 'react';
import { debounce, throttle } from 'lodash-es';

export interface PerformanceConfig {
  enableVirtualization: boolean;
  maxConcurrentAnimations: number;
  renderQuality: 'low' | 'medium' | 'high' | 'ultra';
  adaptiveQuality: boolean;
}

export const usePerformanceOptimization = () => {
  const frameTimeRef = useRef<number[]>([]);
  const lastFrameTime = useRef<number>(performance.now());
  
  // Monitor frame rate
  const measureFrameRate = useCallback(() => {
    const now = performance.now();
    const frameTime = now - lastFrameTime.current;
    
    frameTimeRef.current.push(frameTime);
    if (frameTimeRef.current.length > 60) {
      frameTimeRef.current.shift();
    }
    
    lastFrameTime.current = now;
    
    const avgFrameTime = frameTimeRef.current.reduce((a, b) => a + b, 0) / frameTimeRef.current.length;
    const fps = 1000 / avgFrameTime;
    
    return fps;
  }, []);
  
  // Adaptive quality adjustment
  const adjustQuality = useCallback((currentFPS: number): PerformanceConfig => {
    if (currentFPS < 30) {
      return {
        enableVirtualization: true,
        maxConcurrentAnimations: 2,
        renderQuality: 'low',
        adaptiveQuality: true
      };
    } else if (currentFPS < 45) {
      return {
        enableVirtualization: true,
        maxConcurrentAnimations: 4,
        renderQuality: 'medium',
        adaptiveQuality: true
      };
    } else if (currentFPS < 55) {
      return {
        enableVirtualization: false,
        maxConcurrentAnimations: 6,
        renderQuality: 'high',
        adaptiveQuality: true
      };
    } else {
      return {
        enableVirtualization: false,
        maxConcurrentAnimations: 10,
        renderQuality: 'ultra',
        adaptiveQuality: true
      };
    }
  }, []);
  
  // Debounced performance monitoring
  const debouncedQualityAdjustment = useMemo(
    () => debounce((fps: number) => {
      const newConfig = adjustQuality(fps);
      // Apply configuration changes
      window.dispatchEvent(new CustomEvent('performance-config-change', { detail: newConfig }));
    }, 1000),
    [adjustQuality]
  );
  
  // Memory monitoring
  const monitorMemoryUsage = useCallback(() => {
    if ('memory' in performance) {
      const memInfo = (performance as any).memory;
      const usedMB = memInfo.usedJSHeapSize / 1024 / 1024;
      const totalMB = memInfo.totalJSHeapSize / 1024 / 1024;
      const limitMB = memInfo.jsHeapSizeLimit / 1024 / 1024;
      
      if (usedMB > limitMB * 0.8) {
        // Trigger garbage collection hints
        window.dispatchEvent(new CustomEvent('memory-pressure', { 
          detail: { used: usedMB, total: totalMB, limit: limitMB }
        }));
      }
      
      return { used: usedMB, total: totalMB, limit: limitMB };
    }
    return null;
  }, []);
  
  return {
    measureFrameRate,
    adjustQuality,
    monitorMemoryUsage,
    debouncedQualityAdjustment
  };
};
```

### Component Optimization
```typescript
// packages/frontend/src/components/medical/OptimizedMedicalViewer.tsx
import React, { memo, useMemo, useCallback, useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Suspense, lazy } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useVirtualizer } from '@tanstack/react-virtual';
import { usePerformanceOptimization } from '../../hooks/usePerformanceOptimization';

// Lazy load heavy components
const MedicalScene = lazy(() => import('./MedicalScene'));
const UE5Integration = lazy(() => import('./UE5Integration'));
const AIPersonalization = lazy(() => import('./AIPersonalization'));

interface MedicalViewerProps {
  organType: string;
  pathologyData?: any[];
  interactionMode: 'explore' | 'quiz' | 'simulation';
  accessibilityMode: boolean;
}

const OptimizedMedicalViewer = memo<MedicalViewerProps>(({ 
  organType, 
  pathologyData = [], 
  interactionMode, 
  accessibilityMode 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { measureFrameRate, monitorMemoryUsage } = usePerformanceOptimization();
  
  // Virtualization for large datasets
  const virtualizer = useVirtualizer({
    count: pathologyData.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => 100,
    overscan: 5
  });
  
  // Memoized scene configuration
  const sceneConfig = useMemo(() => ({
    organType,
    quality: 'adaptive',
    enableShadows: !accessibilityMode,
    enablePostProcessing: interactionMode === 'explore',
    lodLevels: 4,
    maxDrawCalls: 1000
  }), [organType, accessibilityMode, interactionMode]);
  
  // Performance monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      const fps = measureFrameRate();
      const memory = monitorMemoryUsage();
      
      // Log performance metrics
      if (process.env.NODE_ENV === 'development') {
        console.log(`FPS: ${fps.toFixed(1)}, Memory: ${memory?.used.toFixed(1)}MB`);
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [measureFrameRate, monitorMemoryUsage]);
  
  // Error fallback
  const ErrorFallback = useCallback(({ error }: { error: Error }) => (
    <div className="medical-viewer-error">
      <h3>Medical Viewer Error</h3>
      <p>Unable to load 3D medical content: {error.message}</p>
      <button onClick={() => window.location.reload()}>Reload</button>
    </div>
  ), []);
  
  // Loading fallback
  const LoadingFallback = useCallback(() => (
    <div className="medical-viewer-loading">
      <div className="loading-spinner" />
      <p>Loading medical visualization...</p>
    </div>
  ), []);
  
  return (
    <div ref={containerRef} className="medical-viewer-container">
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <Suspense fallback={<LoadingFallback />}>
          <Canvas
            camera={{ position: [0, 0, 5], fov: 75 }}
            gl={{ 
              antialias: !accessibilityMode,
              alpha: false,
              powerPreference: 'high-performance',
              stencil: false,
              depth: true
            }}
            dpr={[1, 2]} // Adaptive pixel ratio
            performance={{ min: 0.5 }} // Automatic performance scaling
          >
            <MedicalScene config={sceneConfig} />
          </Canvas>
          
          {interactionMode === 'simulation' && (
            <Suspense fallback={<div>Loading UE5 simulation...</div>}>
              <UE5Integration organType={organType} />
            </Suspense>
          )}
          
          <Suspense fallback={<div>Loading AI personalization...</div>}>
            <AIPersonalization 
              userProgress={pathologyData}
              adaptiveMode={true}
            />
          </Suspense>
        </Suspense>
      </ErrorBoundary>
    </div>
  );
});

OptimizedMedicalViewer.displayName = 'OptimizedMedicalViewer';

export default OptimizedMedicalViewer;
```

## 2. 3D Rendering Optimization

### Advanced LOD (Level of Detail) System
```typescript
// packages/frontend/src/utils/medical3D/AdvancedLODManager.ts
import * as THREE from 'three';
import { GLTF } from 'three/examples/jsm/loaders/GLTFLoader';

export interface LODLevel {
  distance: number;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  vertexCount: number;
  textureResolution: number;
}

export interface MedicalOrganLOD {
  organId: string;
  organType: string;
  levels: LODLevel[];
  currentLevel: number;
  boundingBox: THREE.Box3;
}

export class AdvancedLODManager {
  private organs: Map<string, MedicalOrganLOD> = new Map();
  private camera: THREE.Camera;
  private renderer: THREE.WebGLRenderer;
  private performanceMonitor: PerformanceMonitor;
  
  constructor(camera: THREE.Camera, renderer: THREE.WebGLRenderer) {
    this.camera = camera;
    this.renderer = renderer;
    this.performanceMonitor = new PerformanceMonitor();
  }
  
  // Create LOD levels for medical organs
  createMedicalOrganLOD(gltf: GLTF, organType: string): MedicalOrganLOD {
    const organId = `${organType}_${Date.now()}`;
    const originalMesh = gltf.scene.children[0] as THREE.Mesh;
    const originalGeometry = originalMesh.geometry;
    const originalMaterial = originalMesh.material as THREE.Material;
    
    // Calculate bounding box
    const boundingBox = new THREE.Box3().setFromObject(originalMesh);
    
    // Generate LOD levels
    const levels: LODLevel[] = [
      // Ultra High Detail (for close examination)
      {
        distance: 2,
        geometry: originalGeometry,
        material: this.createHighQualityMaterial(originalMaterial, 2048),
        vertexCount: originalGeometry.attributes.position.count,
        textureResolution: 2048
      },
      // High Detail (for normal viewing)
      {
        distance: 5,
        geometry: this.simplifyGeometry(originalGeometry, 0.8),
        material: this.createHighQualityMaterial(originalMaterial, 1024),
        vertexCount: Math.floor(originalGeometry.attributes.position.count * 0.8),
        textureResolution: 1024
      },
      // Medium Detail (for overview)
      {
        distance: 10,
        geometry: this.simplifyGeometry(originalGeometry, 0.5),
        material: this.createMediumQualityMaterial(originalMaterial, 512),
        vertexCount: Math.floor(originalGeometry.attributes.position.count * 0.5),
        textureResolution: 512
      },
      // Low Detail (for distant viewing)
      {
        distance: 20,
        geometry: this.simplifyGeometry(originalGeometry, 0.2),
        material: this.createLowQualityMaterial(originalMaterial, 256),
        vertexCount: Math.floor(originalGeometry.attributes.position.count * 0.2),
        textureResolution: 256
      },
      // Impostor (for very distant viewing)
      {
        distance: 50,
        geometry: this.createImpostorGeometry(boundingBox),
        material: this.createImpostorMaterial(originalMaterial),
        vertexCount: 12, // Simple box
        textureResolution: 128
      }
    ];
    
    const organLOD: MedicalOrganLOD = {
      organId,
      organType,
      levels,
      currentLevel: 0,
      boundingBox
    };
    
    this.organs.set(organId, organLOD);
    return organLOD;
  }
  
  // Simplify geometry using edge collapse
  private simplifyGeometry(geometry: THREE.BufferGeometry, ratio: number): THREE.BufferGeometry {
    // Implementation would use a geometry simplification algorithm
    // For now, we'll use a basic vertex reduction
    const simplified = geometry.clone();
    const positions = simplified.attributes.position.array;
    const indices = simplified.index?.array;
    
    if (indices) {
      const targetTriangles = Math.floor(indices.length / 3 * ratio);
      const newIndices = new Uint32Array(targetTriangles * 3);
      
      // Simple decimation - take every nth triangle
      const step = Math.floor(indices.length / 3 / targetTriangles);
      for (let i = 0; i < targetTriangles; i++) {
        const sourceIndex = i * step * 3;
        newIndices[i * 3] = indices[sourceIndex];
        newIndices[i * 3 + 1] = indices[sourceIndex + 1];
        newIndices[i * 3 + 2] = indices[sourceIndex + 2];
      }
      
      simplified.setIndex(new THREE.BufferAttribute(newIndices, 1));
    }
    
    return simplified;
  }
  
  // Create high-quality material with advanced features
  private createHighQualityMaterial(original: THREE.Material, textureSize: number): THREE.Material {
    if (original instanceof THREE.MeshStandardMaterial) {
      return new THREE.MeshStandardMaterial({
        map: this.resizeTexture(original.map, textureSize),
        normalMap: this.resizeTexture(original.normalMap, textureSize),
        roughnessMap: this.resizeTexture(original.roughnessMap, textureSize),
        metalnessMap: this.resizeTexture(original.metalnessMap, textureSize),
        envMap: original.envMap,
        roughness: original.roughness,
        metalness: original.metalness,
        transparent: original.transparent,
        opacity: original.opacity
      });
    }
    return original.clone();
  }
  
  // Create medium-quality material
  private createMediumQualityMaterial(original: THREE.Material, textureSize: number): THREE.Material {
    if (original instanceof THREE.MeshStandardMaterial) {
      return new THREE.MeshLambertMaterial({
        map: this.resizeTexture(original.map, textureSize),
        transparent: original.transparent,
        opacity: original.opacity
      });
    }
    return original.clone();
  }
  
  // Create low-quality material
  private createLowQualityMaterial(original: THREE.Material, textureSize: number): THREE.Material {
    return new THREE.MeshBasicMaterial({
      map: this.resizeTexture(original.map, textureSize),
      transparent: original.transparent,
      opacity: original.opacity
    });
  }
  
  // Create impostor material (billboard)
  private createImpostorMaterial(original: THREE.Material): THREE.Material {
    return new THREE.MeshBasicMaterial({
      map: this.generateImpostorTexture(original),
      transparent: true,
      alphaTest: 0.5
    });
  }
  
  // Create impostor geometry (simple quad)
  private createImpostorGeometry(boundingBox: THREE.Box3): THREE.BufferGeometry {
    const size = boundingBox.getSize(new THREE.Vector3());
    const geometry = new THREE.PlaneGeometry(size.x, size.y);
    return geometry;
  }
  
  // Resize texture to target resolution
  private resizeTexture(texture: THREE.Texture | null, targetSize: number): THREE.Texture | null {
    if (!texture) return null;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = targetSize;
    canvas.height = targetSize;
    
    const img = texture.image;
    ctx.drawImage(img, 0, 0, targetSize, targetSize);
    
    const resizedTexture = new THREE.CanvasTexture(canvas);
    resizedTexture.wrapS = texture.wrapS;
    resizedTexture.wrapT = texture.wrapT;
    resizedTexture.minFilter = texture.minFilter;
    resizedTexture.magFilter = texture.magFilter;
    
    return resizedTexture;
  }
  
  // Generate impostor texture from 3D model
  private generateImpostorTexture(material: THREE.Material): THREE.Texture {
    // This would render the 3D model to a texture from multiple angles
    // For now, return a placeholder
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(0, 0, 128, 128);
    
    return new THREE.CanvasTexture(canvas);
  }
  
  // Update LOD based on camera distance and performance
  updateLOD(organId: string, mesh: THREE.Mesh): void {
    const organ = this.organs.get(organId);
    if (!organ) return;
    
    const distance = this.camera.position.distanceTo(mesh.position);
    const currentFPS = this.performanceMonitor.getCurrentFPS();
    
    // Adjust LOD based on distance and performance
    let targetLevel = 0;
    for (let i = 0; i < organ.levels.length; i++) {
      if (distance > organ.levels[i].distance) {
        targetLevel = i;
      }
    }
    
    // Performance-based adjustment
    if (currentFPS < 30) {
      targetLevel = Math.min(targetLevel + 2, organ.levels.length - 1);
    } else if (currentFPS < 45) {
      targetLevel = Math.min(targetLevel + 1, organ.levels.length - 1);
    }
    
    // Update mesh if level changed
    if (targetLevel !== organ.currentLevel) {
      const level = organ.levels[targetLevel];
      mesh.geometry = level.geometry;
      mesh.material = level.material;
      organ.currentLevel = targetLevel;
      
      // Log LOD change for debugging
      console.log(`LOD changed for ${organ.organType}: Level ${targetLevel}, Distance: ${distance.toFixed(2)}, FPS: ${currentFPS.toFixed(1)}`);
    }
  }
  
  // Get memory usage statistics
  getMemoryUsage(): { vertices: number; textures: number; materials: number } {
    let totalVertices = 0;
    let totalTextures = 0;
    let totalMaterials = 0;
    
    this.organs.forEach(organ => {
      const currentLevel = organ.levels[organ.currentLevel];
      totalVertices += currentLevel.vertexCount;
      totalTextures += currentLevel.textureResolution * currentLevel.textureResolution * 4; // RGBA
      totalMaterials += 1;
    });
    
    return {
      vertices: totalVertices,
      textures: totalTextures,
      materials: totalMaterials
    };
  }
}

// Performance monitoring utility
class PerformanceMonitor {
  private frameTimes: number[] = [];
  private lastFrameTime: number = performance.now();
  
  update(): void {
    const now = performance.now();
    const frameTime = now - this.lastFrameTime;
    this.frameTimes.push(frameTime);
    
    if (this.frameTimes.length > 60) {
      this.frameTimes.shift();
    }
    
    this.lastFrameTime = now;
  }
  
  getCurrentFPS(): number {
    if (this.frameTimes.length === 0) return 60;
    
    const avgFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    return 1000 / avgFrameTime;
  }
  
  getAverageFrameTime(): number {
    if (this.frameTimes.length === 0) return 16.67;
    
    return this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
  }
}
```

## 3. Asset Optimization

### Intelligent Asset Loading
```typescript
// packages/frontend/src/utils/assets/IntelligentAssetLoader.ts
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module';

export interface AssetLoadingStrategy {
  priority: 'critical' | 'high' | 'medium' | 'low';
  format: 'gltf' | 'draco' | 'ktx2' | 'webp' | 'avif';
  compression: boolean;
  progressive: boolean;
  caching: boolean;
}

export interface MedicalAsset {
  id: string;
  type: 'organ' | 'pathology' | 'animation' | 'texture' | 'audio';
  url: string;
  size: number;
  strategy: AssetLoadingStrategy;
  dependencies: string[];
  metadata: {
    organSystem: string;
    complexity: 'low' | 'medium' | 'high';
    medicalAccuracy: number;
    expertValidated: boolean;
  };
}

export class IntelligentAssetLoader {
  private gltfLoader: GLTFLoader;
  private dracoLoader: DRACOLoader;
  private ktx2Loader: KTX2Loader;
  private loadingQueue: Map<string, Promise<any>> = new Map();
  private cache: Map<string, any> = new Map();
  private loadingProgress: Map<string, number> = new Map();
  private networkSpeed: number = 1; // MB/s
  private deviceCapabilities: DeviceCapabilities;
  
  constructor(renderer: THREE.WebGLRenderer) {
    this.setupLoaders(renderer);
    this.deviceCapabilities = this.detectDeviceCapabilities();
    this.measureNetworkSpeed();
  }
  
  private setupLoaders(renderer: THREE.WebGLRenderer): void {
    // DRACO loader for compressed geometry
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('/draco/');
    this.dracoLoader.setDecoderConfig({ type: 'js' });
    
    // KTX2 loader for compressed textures
    this.ktx2Loader = new KTX2Loader();
    this.ktx2Loader.setTranscoderPath('/basis/');
    this.ktx2Loader.detectSupport(renderer);
    
    // GLTF loader with extensions
    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
    this.gltfLoader.setKTX2Loader(this.ktx2Loader);
    this.gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  }
  
  // Detect device capabilities
  private detectDeviceCapabilities(): DeviceCapabilities {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    
    if (!gl) {
      return {
        webgl2: false,
        maxTextureSize: 1024,
        maxVertexUniforms: 1024,
        extensions: [],
        memory: 512,
        cores: 2,
        gpu: 'integrated'
      };
    }
    
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : '';
    
    return {
      webgl2: gl instanceof WebGL2RenderingContext,
      maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      maxVertexUniforms: gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS),
      extensions: gl.getSupportedExtensions() || [],
      memory: (navigator as any).deviceMemory || 4,
      cores: navigator.hardwareConcurrency || 4,
      gpu: this.classifyGPU(renderer)
    };
  }
  
  private classifyGPU(renderer: string): 'integrated' | 'discrete' | 'high-end' {
    const r = renderer.toLowerCase();
    if (r.includes('nvidia') && (r.includes('rtx') || r.includes('gtx'))) {
      return 'high-end';
    }
    if (r.includes('amd') && r.includes('radeon')) {
      return 'discrete';
    }
    if (r.includes('intel')) {
      return 'integrated';
    }
    return 'integrated';
  }
  
  // Measure network speed
  private async measureNetworkSpeed(): Promise<void> {
    try {
      const startTime = performance.now();
      const response = await fetch('/api/speed-test', { method: 'HEAD' });
      const endTime = performance.now();
      
      const duration = endTime - startTime;
      const size = parseInt(response.headers.get('content-length') || '0');
      this.networkSpeed = (size / 1024 / 1024) / (duration / 1000); // MB/s
    } catch (error) {
      console.warn('Network speed measurement failed:', error);
      this.networkSpeed = 1; // Default to 1 MB/s
    }
  }
  
  // Determine optimal loading strategy
  private determineLoadingStrategy(asset: MedicalAsset): AssetLoadingStrategy {
    const { type, size, metadata } = asset;
    
    // Base strategy
    let strategy: AssetLoadingStrategy = {
      priority: 'medium',
      format: 'gltf',
      compression: true,
      progressive: false,
      caching: true
    };
    
    // Adjust based on asset type
    if (type === 'organ' && metadata.complexity === 'high') {
      strategy.priority = 'high';
      strategy.format = 'draco';
      strategy.progressive = true;
    }
    
    // Adjust based on device capabilities
    if (this.deviceCapabilities.gpu === 'integrated') {
      strategy.compression = true;
      if (size > 5 * 1024 * 1024) { // 5MB
        strategy.progressive = true;
      }
    }
    
    // Adjust based on network speed
    if (this.networkSpeed < 2) { // Slow network
      strategy.compression = true;
      strategy.progressive = true;
      if (strategy.priority === 'medium') {
        strategy.priority = 'low';
      }
    }
    
    // Critical medical content always high priority
    if (metadata.expertValidated && metadata.medicalAccuracy > 95) {
      strategy.priority = 'critical';
    }
    
    return strategy;
  }
  
  // Load medical asset with intelligent optimization
  async loadMedicalAsset(asset: MedicalAsset): Promise<any> {
    const { id, url, strategy } = asset;
    
    // Check cache first
    if (this.cache.has(id)) {
      return this.cache.get(id);
    }
    
    // Check if already loading
    if (this.loadingQueue.has(id)) {
      return this.loadingQueue.get(id);
    }
    
    // Determine optimal strategy
    const optimalStrategy = this.determineLoadingStrategy(asset);
    
    // Create loading promise
    const loadingPromise = this.loadWithStrategy(asset, optimalStrategy);
    this.loadingQueue.set(id, loadingPromise);
    
    try {
      const result = await loadingPromise;
      
      // Cache if strategy allows
      if (optimalStrategy.caching) {
        this.cache.set(id, result);
      }
      
      return result;
    } finally {
      this.loadingQueue.delete(id);
    }
  }
  
  // Load with specific strategy
  private async loadWithStrategy(asset: MedicalAsset, strategy: AssetLoadingStrategy): Promise<any> {
    const { url, type } = asset;
    
    // Add progress tracking
    this.loadingProgress.set(asset.id, 0);
    
    const onProgress = (progress: ProgressEvent) => {
      if (progress.lengthComputable) {
        const percentage = (progress.loaded / progress.total) * 100;
        this.loadingProgress.set(asset.id, percentage);
        
        // Emit progress event
        window.dispatchEvent(new CustomEvent('asset-loading-progress', {
          detail: { assetId: asset.id, progress: percentage }
        }));
      }
    };
    
    try {
      let result: any;
      
      switch (type) {
        case 'organ':
        case 'pathology':
          result = await this.loadGLTF(url, onProgress);
          break;
        case 'texture':
          result = await this.loadTexture(url, strategy, onProgress);
          break;
        case 'animation':
          result = await this.loadAnimation(url, onProgress);
          break;
        case 'audio':
          result = await this.loadAudio(url, onProgress);
          break;
        default:
          throw new Error(`Unsupported asset type: ${type}`);
      }
      
      // Mark as complete
      this.loadingProgress.set(asset.id, 100);
      
      return result;
    } catch (error) {
      this.loadingProgress.delete(asset.id);
      throw error;
    }
  }
  
  // Load GLTF with optimizations
  private loadGLTF(url: string, onProgress: (progress: ProgressEvent) => void): Promise<any> {
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          // Optimize loaded GLTF
          this.optimizeGLTF(gltf);
          resolve(gltf);
        },
        onProgress,
        reject
      );
    });
  }
  
  // Optimize loaded GLTF
  private optimizeGLTF(gltf: any): void {
    gltf.scene.traverse((child: any) => {
      if (child.isMesh) {
        // Enable frustum culling
        child.frustumCulled = true;
        
        // Optimize materials
        if (child.material) {
          this.optimizeMaterial(child.material);
        }
        
        // Optimize geometry
        if (child.geometry) {
          this.optimizeGeometry(child.geometry);
        }
      }
    });
  }
  
  // Optimize material
  private optimizeMaterial(material: THREE.Material): void {
    // Disable unnecessary features for performance
    if (material instanceof THREE.MeshStandardMaterial) {
      if (this.deviceCapabilities.gpu === 'integrated') {
        // Reduce quality for integrated GPUs
        material.roughness = Math.max(material.roughness, 0.1);
        material.metalness = Math.min(material.metalness, 0.8);
      }
    }
  }
  
  // Optimize geometry
  private optimizeGeometry(geometry: THREE.BufferGeometry): void {
    // Merge vertices
    geometry.mergeVertices();
    
    // Compute vertex normals if missing
    if (!geometry.attributes.normal) {
      geometry.computeVertexNormals();
    }
    
    // Compute bounding sphere for frustum culling
    geometry.computeBoundingSphere();
  }
  
  // Load texture with format optimization
  private async loadTexture(url: string, strategy: AssetLoadingStrategy, onProgress: (progress: ProgressEvent) => void): Promise<THREE.Texture> {
    return new Promise((resolve, reject) => {
      let loader: any;
      
      if (strategy.format === 'ktx2' && this.deviceCapabilities.extensions.includes('WEBGL_compressed_texture_s3tc')) {
        loader = this.ktx2Loader;
      } else {
        loader = new THREE.TextureLoader();
      }
      
      loader.load(
        url,
        (texture: THREE.Texture) => {
          // Optimize texture settings
          texture.generateMipmaps = true;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.wrapS = THREE.ClampToEdgeWrapping;
          texture.wrapT = THREE.ClampToEdgeWrapping;
          
          resolve(texture);
        },
        onProgress,
        reject
      );
    });
  }
  
  // Load animation
  private async loadAnimation(url: string, onProgress: (progress: ProgressEvent) => void): Promise<any> {
    // Implementation for loading medical animations
    return new Promise((resolve, reject) => {
      fetch(url)
        .then(response => response.json())
        .then(resolve)
        .catch(reject);
    });
  }
  
  // Load audio
  private async loadAudio(url: string, onProgress: (progress: ProgressEvent) => void): Promise<AudioBuffer> {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    return new Promise((resolve, reject) => {
      fetch(url)
        .then(response => response.arrayBuffer())
        .then(data => audioContext.decodeAudioData(data))
        .then(resolve)
        .catch(reject);
    });
  }
  
  // Get loading progress for all assets
  getLoadingProgress(): Map<string, number> {
    return new Map(this.loadingProgress);
  }
  
  // Clear cache
  clearCache(): void {
    this.cache.clear();
  }
  
  // Get cache statistics
  getCacheStats(): { size: number; items: number; memoryUsage: number } {
    let memoryUsage = 0;
    
    this.cache.forEach((value, key) => {
      if (value && value.scene) {
        // Estimate memory usage for GLTF
        value.scene.traverse((child: any) => {
          if (child.geometry) {
            memoryUsage += child.geometry.attributes.position.count * 12; // 3 floats * 4 bytes
          }
        });
      }
    });
    
    return {
      size: this.cache.size,
      items: this.cache.size,
      memoryUsage: memoryUsage / 1024 / 1024 // MB
    };
  }
}

interface DeviceCapabilities {
  webgl2: boolean;
  maxTextureSize: number;
  maxVertexUniforms: number;
  extensions: string[];
  memory: number;
  cores: number;
  gpu: 'integrated' | 'discrete' | 'high-end';
}
```

## 4. Memory Management

### Advanced Memory Pool
```typescript
// packages/frontend/src/utils/memory/AdvancedMemoryPool.ts
export interface MemoryPoolConfig {
  maxMemoryMB: number;
  gcThresholdMB: number;
  poolSizes: {
    small: number;   // < 1MB
    medium: number;  // 1-10MB
    large: number;   // 10-50MB
    xlarge: number;  // > 50MB
  };
}

export interface PooledResource {
  id: string;
  type: 'geometry' | 'texture' | 'material' | 'audio' | 'animation';
  size: number;
  lastUsed: number;
  useCount: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
  data: any;
}

export class AdvancedMemoryPool {
  private config: MemoryPoolConfig;
  private pools: Map<string, PooledResource[]> = new Map();
  private activeResources: Map<string, PooledResource> = new Map();
  private memoryUsage: number = 0;
  private gcTimer: number | null = null;
  
  constructor(config: MemoryPoolConfig) {
    this.config = config;
    this.initializePools();
    this.startMemoryMonitoring();
  }
  
  private initializePools(): void {
    this.pools.set('small', []);
    this.pools.set('medium', []);
    this.pools.set('large', []);
    this.pools.set('xlarge', []);
  }
  
  private getPoolCategory(size: number): string {
    if (size < 1024 * 1024) return 'small';        // < 1MB
    if (size < 10 * 1024 * 1024) return 'medium';  // < 10MB
    if (size < 50 * 1024 * 1024) return 'large';   // < 50MB
    return 'xlarge';                                // >= 50MB
  }
  
  // Acquire resource from pool or create new
  acquire<T>(type: string, size: number, factory: () => T, priority: 'critical' | 'high' | 'medium' | 'low' = 'medium'): T {
    const poolCategory = this.getPoolCategory(size);
    const pool = this.pools.get(poolCategory)!;
    
    // Try to find reusable resource
    const reusableIndex = pool.findIndex(resource => 
      resource.type === type && 
      resource.size >= size * 0.8 && 
      resource.size <= size * 1.2
    );
    
    if (reusableIndex !== -1) {
      const resource = pool.splice(reusableIndex, 1)[0];
      resource.lastUsed = Date.now();
      resource.useCount++;
      resource.priority = priority;
      
      this.activeResources.set(resource.id, resource);
      return resource.data as T;
    }
    
    // Check memory limits before creating new resource
    if (this.memoryUsage + size > this.config.maxMemoryMB * 1024 * 1024) {
      this.performGarbageCollection();
      
      // If still over limit, force cleanup
      if (this.memoryUsage + size > this.config.maxMemoryMB * 1024 * 1024) {
        this.forceCleanup(size);
      }
    }
    
    // Create new resource
    const data = factory();
    const resource: PooledResource = {
      id: `${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: type as any,
      size,
      lastUsed: Date.now(),
      useCount: 1,
      priority,
      data
    };
    
    this.activeResources.set(resource.id, resource);
    this.memoryUsage += size;
    
    return data;
  }
  
  // Release resource back to pool
  release(resourceId: string): void {
    const resource = this.activeResources.get(resourceId);
    if (!resource) return;
    
    this.activeResources.delete(resourceId);
    
    const poolCategory = this.getPoolCategory(resource.size);
    const pool = this.pools.get(poolCategory)!;
    
    // Add to pool if under limit
    const maxPoolSize = this.config.poolSizes[poolCategory as keyof typeof this.config.poolSizes];
    if (pool.length < maxPoolSize) {
      pool.push(resource);
    } else {
      // Pool is full, dispose of resource
      this.disposeResource(resource);
    }
  }
  
  // Dispose of resource and free memory
  private disposeResource(resource: PooledResource): void {
    // Clean up Three.js resources
    if (resource.data) {
      if (resource.data.dispose) {
        resource.data.dispose();
      }
      
      // Handle specific Three.js types
      if (resource.data.geometry) {
        resource.data.geometry.dispose();
      }
      
      if (resource.data.material) {
        if (Array.isArray(resource.data.material)) {
          resource.data.material.forEach((mat: any) => mat.dispose());
        } else {
          resource.data.material.dispose();
        }
      }
      
      if (resource.data.texture) {
        resource.data.texture.dispose();
      }
    }
    
    this.memoryUsage -= resource.size;
  }
  
  // Perform garbage collection
  private performGarbageCollection(): void {
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 minutes
    
    // Clean up old unused resources from pools
    this.pools.forEach((pool, category) => {
      for (let i = pool.length - 1; i >= 0; i--) {
        const resource = pool[i];
        if (now - resource.lastUsed > maxAge) {
          pool.splice(i, 1);
          this.disposeResource(resource);
        }
      }
    });
    
    // Force browser garbage collection if available
    if ('gc' in window) {
      (window as any).gc();
    }
  }
  
  // Force cleanup when memory is critically low
  private forceCleanup(requiredSize: number): void {
    const resources: PooledResource[] = [];
    
    // Collect all pooled resources
    this.pools.forEach(pool => {
      resources.push(...pool);
    });
    
    // Sort by priority and last used time
    resources.sort((a, b) => {
      const priorityOrder = { 'low': 0, 'medium': 1, 'high': 2, 'critical': 3 };
      const aPriority = priorityOrder[a.priority];
      const bPriority = priorityOrder[b.priority];
      
      if (aPriority !== bPriority) {
        return aPriority - bPriority; // Lower priority first
      }
      
      return a.lastUsed - b.lastUsed; // Older first
    });
    
    // Remove resources until we have enough space
    let freedMemory = 0;
    for (const resource of resources) {
      if (freedMemory >= requiredSize) break;
      
      const poolCategory = this.getPoolCategory(resource.size);
      const pool = this.pools.get(poolCategory)!;
      const index = pool.indexOf(resource);
      
      if (index !== -1) {
        pool.splice(index, 1);
        this.disposeResource(resource);
        freedMemory += resource.size;
      }
    }
  }
  
  // Start memory monitoring
  private startMemoryMonitoring(): void {
    const checkInterval = 30000; // 30 seconds
    
    this.gcTimer = window.setInterval(() => {
      if (this.memoryUsage > this.config.gcThresholdMB * 1024 * 1024) {
        this.performGarbageCollection();
      }
      
      // Log memory statistics
      if (process.env.NODE_ENV === 'development') {
        console.log('Memory Pool Stats:', this.getMemoryStats());
      }
    }, checkInterval);
  }
  
  // Get memory statistics
  getMemoryStats(): {
    totalUsage: number;
    activeResources: number;
    pooledResources: number;
    poolBreakdown: Record<string, number>;
  } {
    let pooledResources = 0;
    const poolBreakdown: Record<string, number> = {};
    
    this.pools.forEach((pool, category) => {
      pooledResources += pool.length;
      poolBreakdown[category] = pool.length;
    });
    
    return {
      totalUsage: this.memoryUsage / 1024 / 1024, // MB
      activeResources: this.activeResources.size,
      pooledResources,
      poolBreakdown
    };
  }
  
  // Cleanup and dispose
  dispose(): void {
    if (this.gcTimer) {
      clearInterval(this.gcTimer);
      this.gcTimer = null;
    }
    
    // Dispose all resources
    this.activeResources.forEach(resource => {
      this.disposeResource(resource);
    });
    
    this.pools.forEach(pool => {
      pool.forEach(resource => {
        this.disposeResource(resource);
      });
    });
    
    this.activeResources.clear();
    this.pools.clear();
    this.memoryUsage = 0;
  }
}
```

This comprehensive performance optimization guide provides the foundation for creating a high-performance medical education platform that maintains smooth 60+ FPS rendering while delivering accurate medical content across all devices.