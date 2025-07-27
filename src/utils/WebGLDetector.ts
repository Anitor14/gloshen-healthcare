/**
 * Enhanced WebGL Detection and Performance Utilities
 * Includes security checks, error handling, and performance optimizations
 */

export interface DeviceCapabilities {
  isMobile: boolean;
  isLowEnd: boolean;
  hasWebGL: boolean;
  hasWebGL2: boolean;
  recommendedMode: '2d' | '3d';
  maxTextureSize: number;
  maxVertexAttributes: number;
  performanceScore: number;
  memoryLimit: number;
}

export interface WebGLSupport {
  webgl1: boolean;
  webgl2: boolean;
  extensions: string[];
  maxTextureSize: number;
  maxVertexAttributes: number;
}

export class WebGLDetector {
  private static _instance: WebGLDetector;
  private _cache: Map<string, any> = new Map();

  static getInstance(): WebGLDetector {
    if (!WebGLDetector._instance) {
      WebGLDetector._instance = new WebGLDetector();
    }
    return WebGLDetector._instance;
  }

  /**
   * Check if WebGL is available with error handling
   */
  isWebGLAvailable(): boolean {
    try {
      const cached = this._cache.get('webgl-available');
      if (cached !== undefined) return cached;

      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      const result = !!gl;
      
      this._cache.set('webgl-available', result);
      canvas.remove();
      
      return result;
    } catch (error) {
      console.warn('WebGL detection failed:', error);
      return false;
    }
  }

  /**
   * Check WebGL 2.0 support
   */
  isWebGL2Available(): boolean {
    try {
      const cached = this._cache.get('webgl2-available');
      if (cached !== undefined) return cached;

      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2');
      const result = !!gl;
      
      this._cache.set('webgl2-available', result);
      canvas.remove();
      
      return result;
    } catch (error) {
      console.warn('WebGL2 detection failed:', error);
      return false;
    }
  }

  /**
   * Get comprehensive WebGL support information
   */
  getWebGLSupport(): WebGLSupport {
    const cached = this._cache.get('webgl-support');
    if (cached) return cached;

    const support: WebGLSupport = {
      webgl1: false,
      webgl2: false,
      extensions: [],
      maxTextureSize: 0,
      maxVertexAttributes: 0
    };

    try {
      const canvas = document.createElement('canvas');
      
      // Check WebGL 1.0
      const gl1 = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl1) {
        support.webgl1 = true;
        support.maxTextureSize = gl1.getParameter(gl1.MAX_TEXTURE_SIZE);
        support.maxVertexAttributes = gl1.getParameter(gl1.MAX_VERTEX_ATTRIBS);
        
        const ext = gl1.getSupportedExtensions();
        if (ext) support.extensions = ext;
      }

      // Check WebGL 2.0
      const gl2 = canvas.getContext('webgl2');
      if (gl2) {
        support.webgl2 = true;
        // WebGL2 capabilities override WebGL1 if available
        support.maxTextureSize = Math.max(support.maxTextureSize, gl2.getParameter(gl2.MAX_TEXTURE_SIZE));
        support.maxVertexAttributes = Math.max(support.maxVertexAttributes, gl2.getParameter(gl2.MAX_VERTEX_ATTRIBS));
      }

      canvas.remove();
    } catch (error) {
      console.warn('WebGL support detection failed:', error);
    }

    this._cache.set('webgl-support', support);
    return support;
  }

  /**
   * Detect comprehensive device capabilities with performance scoring
   */
  detectDeviceCapabilities(): DeviceCapabilities {
    const cached = this._cache.get('device-capabilities');
    if (cached) return cached;

    const userAgent = navigator.userAgent.toLowerCase();
    const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
    const hardwareConcurrency = navigator.hardwareConcurrency || 1;
    const memory = (navigator as any).deviceMemory || 4; // GB estimate
    
    const webglSupport = this.getWebGLSupport();
    const hasWebGL = webglSupport.webgl1;
    const hasWebGL2 = webglSupport.webgl2;

    // Performance scoring (0-100)
    let performanceScore = 50; // Base score
    
    // Hardware factors
    performanceScore += Math.min(hardwareConcurrency * 5, 25); // CPU cores
    performanceScore += Math.min(memory * 3, 15); // Memory
    
    // WebGL factors
    if (hasWebGL2) performanceScore += 15;
    else if (hasWebGL) performanceScore += 10;
    
    // Texture size factor
    if (webglSupport.maxTextureSize >= 4096) performanceScore += 10;
    else if (webglSupport.maxTextureSize >= 2048) performanceScore += 5;
    
    // Mobile penalty
    if (isMobile) performanceScore -= 20;
    
    // Low-end detection
    const isLowEnd = performanceScore < 40 || hardwareConcurrency < 4 || memory < 3;
    
    // Memory limit estimation (MB)
    const memoryLimit = isMobile ? 512 : Math.min(memory * 256, 2048);
    
    const capabilities: DeviceCapabilities = {
      isMobile,
      isLowEnd,
      hasWebGL,
      hasWebGL2,
      recommendedMode: (hasWebGL && !isLowEnd) ? '3d' : '2d',
      maxTextureSize: webglSupport.maxTextureSize,
      maxVertexAttributes: webglSupport.maxVertexAttributes,
      performanceScore,
      memoryLimit
    };

    this._cache.set('device-capabilities', capabilities);
    return capabilities;
  }

  /**
   * Show user-friendly error message for WebGL issues
   */
  showWebGLError(container?: HTMLElement): void {
    const errorHTML = `
      <div style="
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 2rem;
        border-radius: 1rem;
        text-align: center;
        max-width: 400px;
        box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        z-index: 1000;
      ">
        <h3 style="margin: 0 0 1rem 0; font-size: 1.5rem;">⚠️ WebGL Not Supported</h3>
        <p style="margin: 0 0 1rem 0; line-height: 1.5;">
          Your device doesn't support WebGL, which is required for 3D graphics. 
          The game will run in 2D compatibility mode.
        </p>
        <p style="margin: 0; font-size: 0.9rem; opacity: 0.8;">
          For the best experience, please update your browser or device.
        </p>
      </div>
    `;

    const target = container || document.body;
    const errorDiv = document.createElement('div');
    errorDiv.innerHTML = errorHTML;
    target.appendChild(errorDiv);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (errorDiv.parentNode) {
        errorDiv.parentNode.removeChild(errorDiv);
      }
    }, 5000);
  }

  /**
   * Clear cache for fresh detection
   */
  clearCache(): void {
    this._cache.clear();
  }
}

// Singleton instance
export const webglDetector = WebGLDetector.getInstance();

// Legacy compatibility
export const WEBGL = {
  isWebGLAvailable: () => webglDetector.isWebGLAvailable(),
  isWebGL2Available: () => webglDetector.isWebGL2Available(),
  getWebGLSupport: () => webglDetector.getWebGLSupport(),
};
