/**
 * WebGL Support Detection Utility
 * Provides comprehensive WebGL capability detection and fallback handling
 */

export interface WebGLCapabilities {
  supported: boolean;
  version: number;
  renderer: string;
  vendor: string;
  maxTextureSize: number;
  maxRenderBufferSize: number;
  extensions: string[];
}

/**
 * Detects WebGL support and capabilities
 */
export function detectWebGLSupport(): WebGLCapabilities {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  
  if (!gl) {
    return {
      supported: false,
      version: 0,
      renderer: 'None',
      vendor: 'None',
      maxTextureSize: 0,
      maxRenderBufferSize: 0,
      extensions: []
    };
  }

  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  
  return {
    supported: true,
    version: gl instanceof WebGL2RenderingContext ? 2 : 1,
    renderer: debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    vendor: debugInfo ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    maxRenderBufferSize: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
    extensions: gl.getSupportedExtensions() || []
  };
}

/**
 * Checks if WebGL is available and meets minimum requirements
 */
export function isWebGLAvailable(): boolean {
  const capabilities = detectWebGLSupport();
  return capabilities.supported && capabilities.maxTextureSize >= 1024;
}

/**
 * Gets performance tier based on GPU capabilities
 */
export function getPerformanceTier(): 'low' | 'medium' | 'high' {
  const capabilities = detectWebGLSupport();
  
  if (!capabilities.supported) return 'low';
  
  const renderer = capabilities.renderer.toLowerCase();
  
  // High-end GPUs
  if (renderer.includes('nvidia') && (renderer.includes('rtx') || renderer.includes('gtx'))) {
    return 'high';
  }
  
  if (renderer.includes('amd') && renderer.includes('rx')) {
    return 'high';
  }
  
  // Medium-tier GPUs
  if (capabilities.maxTextureSize >= 4096) {
    return 'medium';
  }
  
  return 'low';
}

/**
 * Error handler for WebGL context loss
 */
export function handleWebGLContextLoss(canvas: HTMLCanvasElement, onRestore?: () => void): void {
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    console.warn('WebGL context lost. Attempting to restore...');
  });
  
  canvas.addEventListener('webglcontextrestored', () => {
    console.log('WebGL context restored');
    onRestore?.();
  });
}
