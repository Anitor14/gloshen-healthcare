/**
 * Performance Monitor Display Component
 * Shows real-time performance metrics and system information
 */

import React from 'react';
import { WebGLCapability } from '../utils/WebGLSupport';

interface PerformanceMetrics {
  fps: number;
  memoryUsage: number;
  loadTime: number;
}

interface PerformanceMonitorDisplayProps {
  metrics: PerformanceMetrics;
  webglCapability: WebGLCapability | null;
}

const PerformanceMonitorDisplay: React.FC<PerformanceMonitorDisplayProps> = ({
  metrics,
  webglCapability
}) => {
  const getPerformanceColor = (value: number, thresholds: [number, number]) => {
    if (value >= thresholds[1]) return 'text-green-600';
    if (value >= thresholds[0]) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getMemoryColor = (usage: number) => {
    if (usage < 50) return 'text-green-600';
    if (usage < 100) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="performance-monitor bg-white border-b shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
          {/* FPS */}
          <div className="flex items-center space-x-2">
            <span className="text-gray-600">FPS:</span>
            <span className={`font-semibold ${getPerformanceColor(metrics.fps, [30, 45])}`}>
              {metrics.fps}
            </span>
          </div>

          {/* Memory Usage */}
          <div className="flex items-center space-x-2">
            <span className="text-gray-600">Memory:</span>
            <span className={`font-semibold ${getMemoryColor(metrics.memoryUsage)}`}>
              {metrics.memoryUsage.toFixed(1)}MB
            </span>
          </div>

          {/* Load Time */}
          <div className="flex items-center space-x-2">
            <span className="text-gray-600">Load:</span>
            <span className="font-semibold text-gray-800">
              {metrics.loadTime.toFixed(0)}ms
            </span>
          </div>

          {/* WebGL Status */}
          <div className="flex items-center space-x-2">
            <span className="text-gray-600">WebGL:</span>
            <span className={`font-semibold ${
              webglCapability?.isSupported ? 'text-green-600' : 'text-red-600'
            }`}>
              {webglCapability?.isSupported ? 'Yes' : 'No'}
            </span>
          </div>

          {/* Performance Tier */}
          {webglCapability?.isSupported && (
            <div className="flex items-center space-x-2">
              <span className="text-gray-600">Tier:</span>
              <span className={`font-semibold ${
                webglCapability.performanceTier >= 3 ? 'text-green-600' :
                webglCapability.performanceTier >= 2 ? 'text-yellow-600' :
                'text-red-600'
              }`}>
                {webglCapability.performanceTier}/3
              </span>
            </div>
          )}

          {/* Max Texture Size */}
          {webglCapability?.isSupported && (
            <div className="flex items-center space-x-2">
              <span className="text-gray-600">Texture:</span>
              <span className="font-semibold text-gray-800">
                {webglCapability.maxTextureSize}px
              </span>
            </div>
          )}
        </div>

        {/* Detailed WebGL Info (expandable) */}
        {webglCapability && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm text-blue-600 hover:text-blue-800">
              Show WebGL Details
            </summary>
            <div className="mt-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-gray-600">
              <div>
                <span className="font-medium">Renderer:</span>
                <br />
                <span className="break-all">{webglCapability.renderer}</span>
              </div>
              <div>
                <span className="font-medium">Vendor:</span>
                <br />
                <span>{webglCapability.vendor}</span>
              </div>
              <div>
                <span className="font-medium">Version:</span>
                <br />
                <span>{webglCapability.version}</span>
              </div>
              <div>
                <span className="font-medium">Max Renderbuffers:</span>
                <br />
                <span>{webglCapability.maxRenderbufferSize}px</span>
              </div>
              <div>
                <span className="font-medium">Max Viewport:</span>
                <br />
                <span>{webglCapability.maxViewportDims?.[0]}×{webglCapability.maxViewportDims?.[1]}</span>
              </div>
              <div>
                <span className="font-medium">Texture Units:</span>
                <br />
                <span>{webglCapability.maxTextureImageUnits}</span>
              </div>
            </div>
          </details>
        )}

        {/* Performance Tips */}
        <div className="mt-3 text-xs text-gray-500">
          {metrics.fps < 30 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded px-2 py-1 mb-1">
              ⚠️ Low FPS detected. Consider switching to 2D mode for better performance.
            </div>
          )}
          {metrics.memoryUsage > 100 && (
            <div className="bg-red-50 border border-red-200 rounded px-2 py-1 mb-1">
              🔴 High memory usage. Close other browser tabs or restart the application.
            </div>
          )}
          {!webglCapability?.isSupported && (
            <div className="bg-blue-50 border border-blue-200 rounded px-2 py-1">
              ℹ️ WebGL not supported. Using 2D fallback mode for optimal compatibility.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PerformanceMonitorDisplay;
