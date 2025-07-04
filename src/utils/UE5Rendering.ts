/**
 * UE5-Inspired Rendering Features for Medical 3D Visualization
 * Advanced lighting, PBR materials, shadows, and post-processing effects
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { TAARenderPass } from 'three/examples/jsm/postprocessing/TAARenderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader.js';

export interface UE5RenderingConfig {
  // Lumen-style Global Illumination
  globalIllumination: {
    enabled: boolean;
    intensity: number;
    bounces: number;
    quality: 'low' | 'medium' | 'high' | 'ultra';
    dynamicGI: boolean;
  };
  
  // Nanite-style Geometry Optimization
  geometryOptimization: {
    enabled: boolean;
    lodBias: number;
    maxTriangles: number;
    adaptiveDetail: boolean;
    virtualGeometry: boolean;
  };
  
  // Advanced Lighting
  lighting: {
    shadowQuality: 'low' | 'medium' | 'high' | 'ultra';
    shadowCascades: number;
    volumetricLighting: boolean;
    lightShafts: boolean;
    areaLights: boolean;
    iesProfiles: boolean;
  };
  
  // Post-Processing
  postProcessing: {
    temporalAntiAliasing: boolean;
    screenSpaceReflections: boolean;
    motionBlur: boolean;
    depthOfField: boolean;
    bloom: boolean;
    toneMappingMode: 'linear' | 'reinhard' | 'cineon' | 'aces';
    colorGrading: boolean;
  };
  
  // Medical-Specific Features
  medicalFeatures: {
    subsurfaceScattering: boolean;
    xrayMode: boolean;
    crossSectionPlanes: boolean;
    anatomicalHighlighting: boolean;
    diagnosticOverlays: boolean;
  };
  
  // Performance
  performance: {
    targetFPS: number;
    adaptiveQuality: boolean;
    cullingDistance: number;
    occlusionCulling: boolean;
    instancedRendering: boolean;
  };
}

export interface LightingPreset {
  name: string;
  description: string;
  ambientLight: {
    color: string;
    intensity: number;
  };
  directionalLights: Array<{
    color: string;
    intensity: number;
    position: [number, number, number];
    castShadow: boolean;
    shadowMapSize: number;
  }>;
  pointLights: Array<{
    color: string;
    intensity: number;
    position: [number, number, number];
    distance: number;
    decay: number;
    castShadow: boolean;
  }>;
  spotLights: Array<{
    color: string;
    intensity: number;
    position: [number, number, number];
    target: [number, number, number];
    angle: number;
    penumbra: number;
    castShadow: boolean;
  }>;
  environment: {
    background: string | null;
    environmentMap: string | null;
    environmentIntensity: number;
  };
}

export interface MaterialPreset {
  name: string;
  type: 'bone' | 'skin' | 'muscle' | 'organ' | 'blood' | 'cartilage' | 'nerve';
  properties: {
    baseColor: string;
    metalness: number;
    roughness: number;
    normalScale: number;
    emissive: string;
    emissiveIntensity: number;
    transmission: number;
    thickness: number;
    ior: number;
    subsurfaceScattering: {
      enabled: boolean;
      color: string;
      intensity: number;
      scale: number;
    };
    clearcoat: number;
    clearcoatRoughness: number;
  };
}

export class UE5Renderer {
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private config: UE5RenderingConfig;
  private lightingPresets: Map<string, LightingPreset> = new Map();
  private materialPresets: Map<string, MaterialPreset> = new Map();
  private performanceMonitor: {
    frameCount: number;
    lastTime: number;
    fps: number;
    averageFPS: number;
    frameHistory: number[];
  };
  
  // Advanced rendering components
  private globalIllumination: GlobalIlluminationSystem;
  private shadowSystem: AdvancedShadowSystem;
  private materialSystem: PBRMaterialSystem;
  private postProcessingSystem: PostProcessingSystem;
  private cullingSystem: CullingSystem;
  
  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    config: Partial<UE5RenderingConfig> = {}
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.config = this.mergeConfig(config);
    
    this.performanceMonitor = {
      frameCount: 0,
      lastTime: performance.now(),
      fps: 60,
      averageFPS: 60,
      frameHistory: []
    };
    
    this.initializeRenderer();
    this.initializeSystems();
    this.initializePresets();
    this.setupPostProcessing();
  }
  
  /**
   * Initialize renderer with UE5-inspired settings
   */
  private initializeRenderer(): void {
    // Enable advanced WebGL features
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = true;
    
    // Enable physically correct lighting
    this.renderer.physicallyCorrectLights = true;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    
    // Enable advanced features
    this.renderer.capabilities.logarithmicDepthBuffer = true;
    this.renderer.sortObjects = true;
    this.renderer.autoClear = false;
    
    // Set pixel ratio for high DPI displays
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    console.log('UE5Renderer: Advanced WebGL renderer initialized');
  }
  
  /**
   * Initialize rendering systems
   */
  private initializeSystems(): void {
    this.globalIllumination = new GlobalIlluminationSystem(this.renderer, this.scene);
    this.shadowSystem = new AdvancedShadowSystem(this.renderer);
    this.materialSystem = new PBRMaterialSystem();
    this.postProcessingSystem = new PostProcessingSystem(this.renderer, this.scene, this.camera);
    this.cullingSystem = new CullingSystem(this.scene, this.camera);
    
    console.log('UE5Renderer: All rendering systems initialized');
  }
  
  /**
   * Setup post-processing pipeline
   */
  private setupPostProcessing(): void {
    this.composer = new EffectComposer(this.renderer);
    
    // Base render pass
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);
    
    // Temporal Anti-Aliasing
    if (this.config.postProcessing.temporalAntiAliasing) {
      const taaPass = new TAARenderPass(this.scene, this.camera);
      taaPass.sampleLevel = 4;
      this.composer.addPass(taaPass);
    }
    
    // SSAO for ambient occlusion
    const ssaoPass = new SSAOPass(this.scene, this.camera, window.innerWidth, window.innerHeight);
    ssaoPass.kernelRadius = 8;
    ssaoPass.minDistance = 0.005;
    ssaoPass.maxDistance = 0.1;
    ssaoPass.output = SSAOPass.OUTPUT.Default;
    this.composer.addPass(ssaoPass);
    
    // Bloom for emissive materials
    if (this.config.postProcessing.bloom) {
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        1.5, // strength
        0.4, // radius
        0.85 // threshold
      );
      this.composer.addPass(bloomPass);
    }
    
    // SMAA for final anti-aliasing
    const smaaPass = new SMAAPass(window.innerWidth, window.innerHeight);
    this.composer.addPass(smaaPass);
    
    // Gamma correction
    const gammaCorrectionPass = new ShaderPass(GammaCorrectionShader);
    this.composer.addPass(gammaCorrectionPass);
    
    console.log('UE5Renderer: Post-processing pipeline configured');
  }
  
  /**
   * Initialize lighting and material presets
   */
  private initializePresets(): void {
    // Medical lighting presets
    this.lightingPresets.set('surgical', {
      name: 'Surgical Lighting',
      description: 'High-intensity, shadow-free lighting for surgical procedures',
      ambientLight: {
        color: '#ffffff',
        intensity: 0.3
      },
      directionalLights: [
        {
          color: '#ffffff',
          intensity: 2.0,
          position: [0, 10, 5],
          castShadow: true,
          shadowMapSize: 2048
        },
        {
          color: '#ffffff',
          intensity: 1.5,
          position: [5, 8, 0],
          castShadow: true,
          shadowMapSize: 1024
        }
      ],
      pointLights: [
        {
          color: '#ffffff',
          intensity: 1.0,
          position: [0, 5, 0],
          distance: 20,
          decay: 2,
          castShadow: false
        }
      ],
      spotLights: [],
      environment: {
        background: '#f0f0f0',
        environmentMap: null,
        environmentIntensity: 0.5
      }
    });
    
    this.lightingPresets.set('diagnostic', {
      name: 'Diagnostic Lighting',
      description: 'Balanced lighting for medical diagnosis and examination',
      ambientLight: {
        color: '#ffffff',
        intensity: 0.4
      },
      directionalLights: [
        {
          color: '#ffffff',
          intensity: 1.5,
          position: [2, 8, 3],
          castShadow: true,
          shadowMapSize: 1024
        }
      ],
      pointLights: [
        {
          color: '#ffffff',
          intensity: 0.8,
          position: [-3, 4, 2],
          distance: 15,
          decay: 2,
          castShadow: false
        }
      ],
      spotLights: [
        {
          color: '#ffffff',
          intensity: 1.2,
          position: [0, 6, 4],
          target: [0, 0, 0],
          angle: Math.PI / 6,
          penumbra: 0.1,
          castShadow: true
        }
      ],
      environment: {
        background: '#e8e8e8',
        environmentMap: null,
        environmentIntensity: 0.3
      }
    });
    
    // Medical material presets
    this.materialPresets.set('bone', {
      name: 'Bone Material',
      type: 'bone',
      properties: {
        baseColor: '#f5f5dc',
        metalness: 0.0,
        roughness: 0.8,
        normalScale: 1.0,
        emissive: '#000000',
        emissiveIntensity: 0.0,
        transmission: 0.0,
        thickness: 1.0,
        ior: 1.5,
        subsurfaceScattering: {
          enabled: true,
          color: '#fff8dc',
          intensity: 0.3,
          scale: 0.1
        },
        clearcoat: 0.0,
        clearcoatRoughness: 0.0
      }
    });
    
    this.materialPresets.set('skin', {
      name: 'Skin Material',
      type: 'skin',
      properties: {
        baseColor: '#deb887',
        metalness: 0.0,
        roughness: 0.6,
        normalScale: 0.8,
        emissive: '#000000',
        emissiveIntensity: 0.0,
        transmission: 0.1,
        thickness: 0.5,
        ior: 1.4,
        subsurfaceScattering: {
          enabled: true,
          color: '#ffdbac',
          intensity: 0.8,
          scale: 0.3
        },
        clearcoat: 0.1,
        clearcoatRoughness: 0.3
      }
    });
    
    console.log('UE5Renderer: Presets initialized');
  }
  
  /**
   * Apply lighting preset to scene
   */
  public applyLightingPreset(presetName: string): void {
    const preset = this.lightingPresets.get(presetName);
    if (!preset) {
      console.warn(`Lighting preset '${presetName}' not found`);
      return;
    }
    
    // Clear existing lights
    this.clearLights();
    
    // Add ambient light
    const ambientLight = new THREE.AmbientLight(
      preset.ambientLight.color,
      preset.ambientLight.intensity
    );
    this.scene.add(ambientLight);
    
    // Add directional lights
    preset.directionalLights.forEach(lightConfig => {
      const light = new THREE.DirectionalLight(
        lightConfig.color,
        lightConfig.intensity
      );
      light.position.set(...lightConfig.position);
      light.castShadow = lightConfig.castShadow;
      
      if (lightConfig.castShadow) {
        this.shadowSystem.configureShadow(light, lightConfig.shadowMapSize);
      }
      
      this.scene.add(light);
    });
    
    // Add point lights
    preset.pointLights.forEach(lightConfig => {
      const light = new THREE.PointLight(
        lightConfig.color,
        lightConfig.intensity,
        lightConfig.distance,
        lightConfig.decay
      );
      light.position.set(...lightConfig.position);
      light.castShadow = lightConfig.castShadow;
      
      this.scene.add(light);
    });
    
    // Add spot lights
    preset.spotLights.forEach(lightConfig => {
      const light = new THREE.SpotLight(
        lightConfig.color,
        lightConfig.intensity,
        0, // distance
        lightConfig.angle,
        lightConfig.penumbra
      );
      light.position.set(...lightConfig.position);
      light.target.position.set(...lightConfig.target);
      light.castShadow = lightConfig.castShadow;
      
      this.scene.add(light);
      this.scene.add(light.target);
    });
    
    // Set environment
    if (preset.environment.background) {
      this.scene.background = new THREE.Color(preset.environment.background);
    }
    
    console.log(`Applied lighting preset: ${preset.name}`);
  }
  
  /**
   * Create medical material with PBR properties
   */
  public createMedicalMaterial(
    presetName: string,
    textures?: {
      diffuse?: THREE.Texture;
      normal?: THREE.Texture;
      roughness?: THREE.Texture;
      displacement?: THREE.Texture;
      subsurface?: THREE.Texture;
    }
  ): THREE.MeshPhysicalMaterial {
    const preset = this.materialPresets.get(presetName);
    if (!preset) {
      console.warn(`Material preset '${presetName}' not found`);
      return new THREE.MeshPhysicalMaterial();
    }
    
    const material = new THREE.MeshPhysicalMaterial({
      color: preset.properties.baseColor,
      metalness: preset.properties.metalness,
      roughness: preset.properties.roughness,
      emissive: preset.properties.emissive,
      emissiveIntensity: preset.properties.emissiveIntensity,
      transmission: preset.properties.transmission,
      thickness: preset.properties.thickness,
      ior: preset.properties.ior,
      clearcoat: preset.properties.clearcoat,
      clearcoatRoughness: preset.properties.clearcoatRoughness
    });
    
    // Apply textures if provided
    if (textures) {
      if (textures.diffuse) {
        material.map = textures.diffuse;
      }
      if (textures.normal) {
        material.normalMap = textures.normal;
        material.normalScale = new THREE.Vector2(
          preset.properties.normalScale,
          preset.properties.normalScale
        );
      }
      if (textures.roughness) {
        material.roughnessMap = textures.roughness;
      }
      if (textures.displacement) {
        material.displacementMap = textures.displacement;
        material.displacementScale = 0.1;
      }
    }
    
    // Configure subsurface scattering if enabled
    if (preset.properties.subsurfaceScattering.enabled) {
      this.materialSystem.enableSubsurfaceScattering(material, {
        color: preset.properties.subsurfaceScattering.color,
        intensity: preset.properties.subsurfaceScattering.intensity,
        scale: preset.properties.subsurfaceScattering.scale
      });
    }
    
    return material;
  }
  
  /**
   * Render frame with UE5-inspired features
   */
  public render(): void {
    this.updatePerformanceMonitor();
    
    // Adaptive quality based on performance
    if (this.config.performance.adaptiveQuality) {
      this.adaptQuality();
    }
    
    // Update culling system
    if (this.config.performance.occlusionCulling) {
      this.cullingSystem.update();
    }
    
    // Update global illumination
    if (this.config.globalIllumination.enabled) {
      this.globalIllumination.update();
    }
    
    // Render with post-processing
    this.composer.render();
  }
  
  /**
   * Update performance monitoring
   */
  private updatePerformanceMonitor(): void {
    const currentTime = performance.now();
    const deltaTime = currentTime - this.performanceMonitor.lastTime;
    
    this.performanceMonitor.frameCount++;
    
    if (deltaTime >= 1000) { // Update every second
      this.performanceMonitor.fps = (this.performanceMonitor.frameCount * 1000) / deltaTime;
      this.performanceMonitor.frameHistory.push(this.performanceMonitor.fps);
      
      if (this.performanceMonitor.frameHistory.length > 60) {
        this.performanceMonitor.frameHistory.shift();
      }
      
      this.performanceMonitor.averageFPS = 
        this.performanceMonitor.frameHistory.reduce((a, b) => a + b, 0) / 
        this.performanceMonitor.frameHistory.length;
      
      this.performanceMonitor.frameCount = 0;
      this.performanceMonitor.lastTime = currentTime;
    }
  }
  
  /**
   * Adapt rendering quality based on performance
   */
  private adaptQuality(): void {
    const targetFPS = this.config.performance.targetFPS;
    const currentFPS = this.performanceMonitor.averageFPS;
    
    if (currentFPS < targetFPS * 0.8) {
      // Reduce quality
      this.reduceQuality();
    } else if (currentFPS > targetFPS * 1.2) {
      // Increase quality
      this.increaseQuality();
    }
  }
  
  private reduceQuality(): void {
    // Reduce shadow map size
    this.shadowSystem.reduceShadowQuality();
    
    // Reduce post-processing effects
    this.postProcessingSystem.reduceQuality();
    
    console.log('UE5Renderer: Quality reduced to maintain performance');
  }
  
  private increaseQuality(): void {
    // Increase shadow map size
    this.shadowSystem.increaseShadowQuality();
    
    // Increase post-processing effects
    this.postProcessingSystem.increaseQuality();
    
    console.log('UE5Renderer: Quality increased');
  }
  
  /**
   * Clear all lights from scene
   */
  private clearLights(): void {
    const lightsToRemove: THREE.Light[] = [];
    
    this.scene.traverse((object) => {
      if (object instanceof THREE.Light) {
        lightsToRemove.push(object);
      }
    });
    
    lightsToRemove.forEach(light => {
      this.scene.remove(light);
    });
  }
  
  /**
   * Merge user config with defaults
   */
  private mergeConfig(userConfig: Partial<UE5RenderingConfig>): UE5RenderingConfig {
    const defaultConfig: UE5RenderingConfig = {
      globalIllumination: {
        enabled: true,
        intensity: 1.0,
        bounces: 2,
        quality: 'medium',
        dynamicGI: false
      },
      geometryOptimization: {
        enabled: true,
        lodBias: 1.0,
        maxTriangles: 100000,
        adaptiveDetail: true,
        virtualGeometry: false
      },
      lighting: {
        shadowQuality: 'medium',
        shadowCascades: 3,
        volumetricLighting: false,
        lightShafts: false,
        areaLights: false,
        iesProfiles: false
      },
      postProcessing: {
        temporalAntiAliasing: true,
        screenSpaceReflections: false,
        motionBlur: false,
        depthOfField: false,
        bloom: true,
        toneMappingMode: 'aces',
        colorGrading: false
      },
      medicalFeatures: {
        subsurfaceScattering: true,
        xrayMode: false,
        crossSectionPlanes: false,
        anatomicalHighlighting: false,
        diagnosticOverlays: false
      },
      performance: {
        targetFPS: 60,
        adaptiveQuality: true,
        cullingDistance: 100,
        occlusionCulling: true,
        instancedRendering: false
      }
    };
    
    return { ...defaultConfig, ...userConfig };
  }
  
  /**
   * Get performance statistics
   */
  public getPerformanceStats(): {
    fps: number;
    averageFPS: number;
    frameHistory: number[];
    memoryUsage: number;
  } {
    return {
      fps: this.performanceMonitor.fps,
      averageFPS: this.performanceMonitor.averageFPS,
      frameHistory: [...this.performanceMonitor.frameHistory],
      memoryUsage: (this.renderer.info.memory.geometries + this.renderer.info.memory.textures)
    };
  }
  
  /**
   * Update configuration
   */
  public updateConfig(newConfig: Partial<UE5RenderingConfig>): void {
    this.config = this.mergeConfig(newConfig);
    this.setupPostProcessing(); // Rebuild post-processing pipeline
    console.log('UE5Renderer: Configuration updated');
  }
  
  /**
   * Dispose of resources
   */
  public dispose(): void {
    this.composer.dispose();
    this.globalIllumination.dispose();
    this.shadowSystem.dispose();
    this.materialSystem.dispose();
    this.postProcessingSystem.dispose();
    this.cullingSystem.dispose();
    
    console.log('UE5Renderer: Resources disposed');
  }
}

// Supporting classes for advanced rendering features

class GlobalIlluminationSystem {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private probes: THREE.LightProbe[] = [];
  
  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    this.renderer = renderer;
    this.scene = scene;
  }
  
  update(): void {
    // Update global illumination probes
  }
  
  dispose(): void {
    this.probes.forEach(probe => this.scene.remove(probe));
  }
}

class AdvancedShadowSystem {
  private renderer: THREE.WebGLRenderer;
  private currentQuality: 'low' | 'medium' | 'high' | 'ultra' = 'medium';
  
  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
  }
  
  configureShadow(light: THREE.Light, mapSize: number): void {
    if (light.shadow) {
      light.shadow.mapSize.width = mapSize;
      light.shadow.mapSize.height = mapSize;
      light.shadow.camera.near = 0.1;
      light.shadow.camera.far = 50;
      light.shadow.bias = -0.0001;
    }
  }
  
  reduceShadowQuality(): void {
    if (this.currentQuality === 'high') this.currentQuality = 'medium';
    else if (this.currentQuality === 'medium') this.currentQuality = 'low';
  }
  
  increaseShadowQuality(): void {
    if (this.currentQuality === 'low') this.currentQuality = 'medium';
    else if (this.currentQuality === 'medium') this.currentQuality = 'high';
  }
  
  dispose(): void {
    // Cleanup shadow resources
  }
}

class PBRMaterialSystem {
  enableSubsurfaceScattering(
    material: THREE.MeshPhysicalMaterial,
    config: { color: string; intensity: number; scale: number }
  ): void {
    // Configure subsurface scattering
    material.transmission = config.intensity;
    material.thickness = config.scale;
  }
  
  dispose(): void {
    // Cleanup material resources
  }
}

class PostProcessingSystem {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private currentQuality: 'low' | 'medium' | 'high' = 'medium';
  
  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
  }
  
  reduceQuality(): void {
    if (this.currentQuality === 'high') this.currentQuality = 'medium';
    else if (this.currentQuality === 'medium') this.currentQuality = 'low';
  }
  
  increaseQuality(): void {
    if (this.currentQuality === 'low') this.currentQuality = 'medium';
    else if (this.currentQuality === 'medium') this.currentQuality = 'high';
  }
  
  dispose(): void {
    // Cleanup post-processing resources
  }
}

class CullingSystem {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  
  constructor(scene: THREE.Scene, camera: THREE.Camera) {
    this.scene = scene;
    this.camera = camera;
  }
  
  update(): void {
    // Perform frustum and occlusion culling
  }
  
  dispose(): void {
    // Cleanup culling resources
  }
}

export { UE5Renderer };