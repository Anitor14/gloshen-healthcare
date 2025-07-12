/**
 * Advanced WebGL Context Manager for Medical 3D Visualization
 * Handles context loss/restoration, performance monitoring, and error recovery
 */

import * as THREE from 'three';

export interface WebGLContextState {
  isValid: boolean;
  isContextLost: boolean;
  error: string | null;
  performance: {
    fps: number;
    memoryUsage: number;
    drawCalls: number;
    triangles: number;
  };
  capabilities: {
    maxTextureSize: number;
    maxVertexTextures: number;
    maxFragmentTextures: number;
    maxRenderTargets: number;
    floatTextures: boolean;
    anisotropicFiltering: number;
  };
}

export class WebGLContextManager {
  private static instance: WebGLContextManager;
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private contextState: WebGLContextState;
  private performanceMonitor: PerformanceMonitor;
  private contextLostHandler: ((event: Event) => void) | null = null;
  private contextRestoredHandler: ((event: Event) => void) | null = null;

  private constructor() {
    this.contextState = {
      isValid: false,
      isContextLost: false,
      error: null,
      performance: {
        fps: 0,
        memoryUsage: 0,
        drawCalls: 0,
        triangles: 0
      },
      capabilities: {
        maxTextureSize: 0,
        maxVertexTextures: 0,
        maxFragmentTextures: 0,
        maxRenderTargets: 0,
        floatTextures: false,
        anisotropicFiltering: 0
      }
    };
    this.performanceMonitor = new PerformanceMonitor();
  }

  public static getInstance(): WebGLContextManager {
    if (!WebGLContextManager.instance) {
      WebGLContextManager.instance = new WebGLContextManager();
    }
    return WebGLContextManager.instance;
  }

  public initialize(canvas: HTMLCanvasElement): boolean {
    try {
      this.canvas = canvas;
      this.setupContextEventListeners();
      this.detectWebGLCapabilities();
      this.contextState.isValid = true;
      this.contextState.error = null;
      console.log('WebGL Context Manager initialized successfully');
      return true;
    } catch (error) {
      this.handleError(`Failed to initialize WebGL context: ${error}`);
      return false;
    }
  }

  public setRenderer(renderer: THREE.WebGLRenderer): void {
    this.renderer = renderer;
    this.gl = renderer.getContext();
    this.performanceMonitor.setRenderer(renderer);
  }

  private setupContextEventListeners(): void {
    if (!this.canvas) return;

    this.contextLostHandler = (event: Event) => {
      event.preventDefault();
      console.warn('WebGL context lost');
      this.contextState.isContextLost = true;
      this.contextState.isValid = false;
      this.contextState.error = 'WebGL context was lost. This may be due to GPU driver issues or memory constraints.';
    };

    this.contextRestoredHandler = (event: Event) => {
      console.log('WebGL context restored');
      this.contextState.isContextLost = false;
      this.contextState.isValid = true;
      this.contextState.error = null;
      this.reinitializeResources();
    };

    this.canvas.addEventListener('webglcontextlost', this.contextLostHandler);
    this.canvas.addEventListener('webglcontextrestored', this.contextRestoredHandler);
  }

  private detectWebGLCapabilities(): void {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    
    if (!gl) {
      throw new Error('WebGL not supported');
    }

    this.contextState.capabilities = {
      maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      maxVertexTextures: gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS),
      maxFragmentTextures: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),
      maxRenderTargets: gl.getParameter(gl.MAX_DRAW_BUFFERS) || 1,
      floatTextures: !!gl.getExtension('OES_texture_float'),
      anisotropicFiltering: this.getMaxAnisotropy(gl)
    };
  }

  private getMaxAnisotropy(gl: WebGLRenderingContext | WebGL2RenderingContext): number {
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    return ext ? gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;
  }

  private reinitializeResources(): void {
    // Reinitialize textures, shaders, and other WebGL resources
    console.log('Reinitializing WebGL resources after context restoration');
    // This would typically involve reloading all textures, recompiling shaders, etc.
  }

  public updatePerformanceMetrics(): void {
    if (this.renderer && this.contextState.isValid) {
      const info = this.renderer.info;
      this.contextState.performance = {
        fps: this.performanceMonitor.getFPS(),
        memoryUsage: this.performanceMonitor.getMemoryUsage(),
        drawCalls: info.render.calls,
        triangles: info.render.triangles
      };
    }
  }

  public getContextState(): WebGLContextState {
    return { ...this.contextState };
  }

  public isContextValid(): boolean {
    return this.contextState.isValid && !this.contextState.isContextLost;
  }

  public handleError(error: string): void {
    console.error('WebGL Error:', error);
    this.contextState.error = error;
    this.contextState.isValid = false;
  }

  public dispose(): void {
    if (this.canvas && this.contextLostHandler && this.contextRestoredHandler) {
      this.canvas.removeEventListener('webglcontextlost', this.contextLostHandler);
      this.canvas.removeEventListener('webglcontextrestored', this.contextRestoredHandler);
    }
    this.performanceMonitor.dispose();
  }

  // Quality optimization methods
  public getOptimalSettings(deviceCapabilities: any): any {
    const { maxTextureSize, floatTextures, anisotropicFiltering } = this.contextState.capabilities;
    
    return {
      shadowMapSize: Math.min(2048, maxTextureSize / 4),
      anisotropy: Math.min(16, anisotropicFiltering),
      useFloatTextures: floatTextures,
      maxLights: 8,
      enablePostProcessing: maxTextureSize >= 2048
    };
  }
}

/**
 * Performance monitoring utility
 */
class PerformanceMonitor {
  private renderer: THREE.WebGLRenderer | null = null;
  private frameCount = 0;
  private lastTime = performance.now();
  private fps = 0;

  public setRenderer(renderer: THREE.WebGLRenderer): void {
    this.renderer = renderer;
  }

  public getFPS(): number {
    const currentTime = performance.now();
    this.frameCount++;
    
    if (currentTime - this.lastTime >= 1000) {
      this.fps = Math.round((this.frameCount * 1000) / (currentTime - this.lastTime));
      this.frameCount = 0;
      this.lastTime = currentTime;
    }
    
    return this.fps;
  }

  public getMemoryUsage(): number {
    if (this.renderer) {
      const info = this.renderer.info;
      return info.memory.geometries + info.memory.textures;
    }
    return 0;
  }

  public dispose(): void {
    this.renderer = null;
  }
}

// Export singleton instance
export const webGLContextManager = WebGLContextManager.getInstance();