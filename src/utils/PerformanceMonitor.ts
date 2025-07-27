/**
 * Performance Monitoring and Optimization Utilities
 * Provides real-time performance tracking and optimization suggestions
 */

export interface PerformanceMetrics {
  fps: number;
  frameTime: number;
  memoryUsage: number;
  drawCalls: number;
  triangles: number;
  cpuUsage: number;
  gpuUsage: number;
  batteryLevel?: number;
  thermalState?: string;
}

export interface OptimizationSuggestion {
  type: 'quality' | 'effects' | 'resolution' | 'framerate';
  message: string;
  impact: 'low' | 'medium' | 'high';
  action: () => void;
}

export class PerformanceMonitor {
  private static _instance: PerformanceMonitor;
  private _metrics: PerformanceMetrics;
  private _frameHistory: number[] = [];
  private _lastTime = 0;
  private _frameCount = 0;
  private _observers: ((metrics: PerformanceMetrics) => void)[] = [];
  private _animationFrame?: number;
  private _isMonitoring = false;

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor._instance) {
      PerformanceMonitor._instance = new PerformanceMonitor();
    }
    return PerformanceMonitor._instance;
  }

  constructor() {
    this._metrics = {
      fps: 60,
      frameTime: 16.67,
      memoryUsage: 0,
      drawCalls: 0,
      triangles: 0,
      cpuUsage: 0,
      gpuUsage: 0
    };
  }

  startMonitoring(): void {
    if (this._isMonitoring) return;
    
    this._isMonitoring = true;
    this._lastTime = performance.now();
    this._frameCount = 0;
    this._frameHistory = [];
    
    const monitor = (currentTime: number) => {
      if (!this._isMonitoring) return;

      const deltaTime = currentTime - this._lastTime;
      this._frameHistory.push(deltaTime);
      
      // Keep only last 60 frames for FPS calculation
      if (this._frameHistory.length > 60) {
        this._frameHistory.shift();
      }

      this._frameCount++;
      
      // Update metrics every 60 frames or 1 second
      if (this._frameCount >= 60 || deltaTime >= 1000) {
        this.updateMetrics();
        this._frameCount = 0;
      }

      this._lastTime = currentTime;
      this._animationFrame = requestAnimationFrame(monitor);
    };

    this._animationFrame = requestAnimationFrame(monitor);
  }

  stopMonitoring(): void {
    this._isMonitoring = false;
    if (this._animationFrame) {
      cancelAnimationFrame(this._animationFrame);
      this._animationFrame = undefined;
    }
  }

  private updateMetrics(): void {
    // Calculate FPS from frame history
    if (this._frameHistory.length > 0) {
      const avgFrameTime = this._frameHistory.reduce((a, b) => a + b, 0) / this._frameHistory.length;
      this._metrics.fps = Math.round(1000 / avgFrameTime);
      this._metrics.frameTime = avgFrameTime;
    }

    // Memory usage (if available)
    if ('memory' in performance) {
      const memInfo = (performance as any).memory;
      this._metrics.memoryUsage = Math.round(memInfo.usedJSHeapSize / 1024 / 1024); // MB
    }

    // Battery level (if available)
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        this._metrics.batteryLevel = Math.round(battery.level * 100);
      }).catch(() => {
        // Battery API not available
      });
    }

    // Thermal state (if available)
    if ('deviceThermalState' in navigator) {
      this._metrics.thermalState = (navigator as any).deviceThermalState;
    }

    // Notify observers
    this._observers.forEach(observer => observer(this._metrics));
  }

  getMetrics(): PerformanceMetrics {
    return { ...this._metrics };
  }

  subscribe(observer: (metrics: PerformanceMetrics) => void): () => void {
    this._observers.push(observer);
    return () => {
      const index = this._observers.indexOf(observer);
      if (index > -1) {
        this._observers.splice(index, 1);
      }
    };
  }

  /**
   * Get optimization suggestions based on current performance
   */
  getOptimizationSuggestions(): OptimizationSuggestion[] {
    const suggestions: OptimizationSuggestion[] = [];
    const { fps, memoryUsage, batteryLevel, thermalState } = this._metrics;

    // Low FPS suggestions
    if (fps < 30) {
      suggestions.push({
        type: 'quality',
        message: 'Reduce graphics quality to improve performance',
        impact: 'high',
        action: () => console.log('Reducing graphics quality...')
      });

      suggestions.push({
        type: 'effects',
        message: 'Disable particle effects and animations',
        impact: 'medium',
        action: () => console.log('Disabling effects...')
      });
    } else if (fps < 45) {
      suggestions.push({
        type: 'resolution',
        message: 'Consider reducing render resolution',
        impact: 'medium',
        action: () => console.log('Reducing resolution...')
      });
    }

    // Memory usage suggestions
    if (memoryUsage > 500) {
      suggestions.push({
        type: 'quality',
        message: 'High memory usage detected - reduce texture quality',
        impact: 'medium',
        action: () => console.log('Reducing texture quality...')
      });
    }

    // Battery optimization
    if (batteryLevel !== undefined && batteryLevel < 20) {
      suggestions.push({
        type: 'framerate',
        message: 'Low battery - enable power saving mode',
        impact: 'high',
        action: () => console.log('Enabling power saving...')
      });
    }

    // Thermal management
    if (thermalState === 'critical' || thermalState === 'serious') {
      suggestions.push({
        type: 'quality',
        message: 'Device overheating - reduce performance settings',
        impact: 'high',
        action: () => console.log('Enabling thermal protection...')
      });
    }

    return suggestions;
  }

  /**
   * Auto-apply performance optimizations
   */
  autoOptimize(): void {
    const suggestions = this.getOptimizationSuggestions();
    const highImpactSuggestions = suggestions.filter(s => s.impact === 'high');
    
    // Auto-apply high impact optimizations
    highImpactSuggestions.forEach(suggestion => {
      suggestion.action();
    });
  }
}

export const performanceMonitor = PerformanceMonitor.getInstance();
