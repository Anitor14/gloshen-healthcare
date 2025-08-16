import { useState, useEffect, useRef, useCallback } from 'react';

interface PerformanceMetrics {
  renderTime: number;
  paintTime: number;
  memoryUsage: number;
  frameRate: number;
  componentName: string;
  timestamp: number;
}

interface PerformanceStats {
  averageRenderTime: number;
  maxRenderTime: number;
  minRenderTime: number;
  totalRenders: number;
  slowRenders: number;
  memoryLeaks: number;
}

interface PerformanceThresholds {
  maxRenderTime: number;
  maxMemoryUsage: number;
  minFrameRate: number;
}

const DEFAULT_THRESHOLDS: PerformanceThresholds = {
  maxRenderTime: 16.67, // 60fps = 16.67ms per frame
  maxMemoryUsage: 100, // MB
  minFrameRate: 30
};

class PerformanceMonitor {
  private metrics: PerformanceMetrics[] = [];
  private listeners: ((metrics: PerformanceMetrics) => void)[] = [];
  private thresholds: PerformanceThresholds;

  constructor(thresholds: PerformanceThresholds = DEFAULT_THRESHOLDS) {
    this.thresholds = { ...DEFAULT_THRESHOLDS, ...thresholds };
  }

  recordRender(componentName: string, renderStart: number, renderEnd: number) {
    const renderTime = renderEnd - renderStart;
    const paintStart = performance.now();
    
    requestAnimationFrame(() => {
      const paintTime = performance.now() - paintStart;
      const memoryUsage = performance.memory ? performance.memory.usedJSHeapSize / 1024 / 1024 : 0;
      
      const metric: PerformanceMetrics = {
        renderTime,
        paintTime,
        memoryUsage,
        frameRate: 1000 / renderTime,
        componentName,
        timestamp: Date.now()
      };

      this.metrics.push(metric);
      this.listeners.forEach(listener => listener(metric));

      // Keep only last 100 metrics to prevent memory leaks
      if (this.metrics.length > 100) {
        this.metrics = this.metrics.slice(-100);
      }
    });
  }

  getStats(componentName?: string): PerformanceStats {
    const relevantMetrics = componentName 
      ? this.metrics.filter(m => m.componentName === componentName)
      : this.metrics;

    if (relevantMetrics.length === 0) {
      return {
        averageRenderTime: 0,
        maxRenderTime: 0,
        minRenderTime: 0,
        totalRenders: 0,
        slowRenders: 0,
        memoryLeaks: 0
      };
    }

    const renderTimes = relevantMetrics.map(m => m.renderTime);
    const averageRenderTime = renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length;
    const maxRenderTime = Math.max(...renderTimes);
    const minRenderTime = Math.min(...renderTimes);
    const totalRenders = relevantMetrics.length;
    const slowRenders = relevantMetrics.filter(m => m.renderTime > this.thresholds.maxRenderTime).length;
    
    // Simple memory leak detection
    const memoryLeaks = relevantMetrics.filter(m => m.memoryUsage > this.thresholds.maxMemoryUsage).length;

    return {
      averageRenderTime,
      maxRenderTime,
      minRenderTime,
      totalRenders,
      slowRenders,
      memoryLeaks
    };
  }

  addListener(listener: (metrics: PerformanceMetrics) => void) {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  clear(componentName?: string) {
    if (componentName) {
      this.metrics = this.metrics.filter(m => m.componentName !== componentName);
    } else {
      this.metrics = [];
    }
  }

  exportData(): PerformanceMetrics[] {
    return [...this.metrics];
  }
}

// Global instance
const globalMonitor = new PerformanceMonitor();

/**
 * Hook to monitor component performance
 */
export function usePerformanceMonitor(componentName: string, options: {
  enabled?: boolean;
  thresholds?: Partial<PerformanceThresholds>;
  onWarning?: (metric: PerformanceMetrics) => void;
  onError?: (metric: PerformanceMetrics) => void;
} = {}) {
  const { enabled = true, thresholds = {}, onWarning, onError } = options;
  const renderStartRef = useRef<number>(0);
  const monitorRef = useRef<PerformanceMonitor>(globalMonitor);
  
  const [stats, setStats] = useState<PerformanceStats>(() => 
    monitorRef.current.getStats(componentName)
  );

  const thresholdsRef = useRef<PerformanceThresholds>({
    ...DEFAULT_THRESHOLDS,
    ...thresholds
  });

  // Update thresholds if they change
  useEffect(() => {
    thresholdsRef.current = { ...DEFAULT_THRESHOLDS, ...thresholds };
  }, [thresholds]);

  useEffect(() => {
    if (!enabled) return;

    const unsubscribe = monitorRef.current.addListener((metric) => {
      if (metric.componentName === componentName) {
        setStats(monitorRef.current.getStats(componentName));

        // Check thresholds
        if (metric.renderTime > thresholdsRef.current.maxRenderTime) {
          onWarning?.(metric);
        }

        if (metric.memoryUsage > thresholdsRef.current.maxMemoryUsage) {
          onError?.(metric);
        }

        if (metric.frameRate < thresholdsRef.current.minFrameRate) {
          onWarning?.(metric);
        }
      }
    });

    return unsubscribe;
  }, [componentName, enabled, onWarning, onError]);

  const startRender = useCallback(() => {
    if (enabled) {
      renderStartRef.current = performance.now();
    }
  }, [enabled]);

  const endRender = useCallback(() => {
    if (enabled && renderStartRef.current > 0) {
      const renderEnd = performance.now();
      monitorRef.current.recordRender(componentName, renderStartRef.current, renderEnd);
      renderStartRef.current = 0;
    }
  }, [componentName, enabled]);

  const clearStats = useCallback(() => {
    monitorRef.current.clear(componentName);
    setStats(monitorRef.current.getStats(componentName));
  }, [componentName]);

  const exportData = useCallback(() => {
    return monitorRef.current.exportData().filter(m => m.componentName === componentName);
  }, [componentName]);

  return {
    stats,
    startRender,
    endRender,
    clearStats,
    exportData,
    isEnabled: enabled
  };
}

/**
 * Hook for monitoring frame rate
 */
export function useFrameRateMonitor() {
  const [fps, setFps] = useState(0);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());

  useEffect(() => {
    let animationId: number;

    const updateFPS = () => {
      frameCountRef.current++;
      const now = performance.now();
      
      if (now - lastTimeRef.current >= 1000) {
        setFps(Math.round((frameCountRef.current * 1000) / (now - lastTimeRef.current)));
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }
      
      animationId = requestAnimationFrame(updateFPS);
    };

    animationId = requestAnimationFrame(updateFPS);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, []);

  return fps;
}

/**
 * Hook for measuring expensive operations
 */
export function usePerformanceMeasure(operationName: string) {
  const measureRef = useRef<string | null>(null);

  const startMeasure = useCallback(() => {
    if (typeof performance !== 'undefined' && performance.mark) {
      measureRef.current = `${operationName}_${Date.now()}`;
      performance.mark(measureRef.current);
    }
  }, [operationName]);

  const endMeasure = useCallback(() => {
    if (measureRef.current && typeof performance !== 'undefined' && performance.measure) {
      const endMark = `${measureRef.current}_end`;
      performance.mark(endMark);
      performance.measure(operationName, measureRef.current, endMark);
      measureRef.current = null;
    }
  }, [operationName]);

  return { startMeasure, endMeasure };
}

/**
 * Hook for lazy loading with performance tracking
 */
export function useLazyLoadWithPerformance<T>(
  loader: () => Promise<T>,
  componentName: string
) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadTime, setLoadTime] = useState<number>(0);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    const startTime = performance.now();
    
    try {
      const result = await loader();
      const endTime = performance.now();
      
      setData(result);
      setLoadTime(endTime - startTime);
      
      // Log performance for lazy loading
      globalMonitor.recordRender(
        `${componentName}_lazy_load`,
        startTime,
        endTime
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, [loader, componentName]);

  return {
    data,
    isLoading,
    error,
    loadTime,
    load
  };
}

/**
 * Hook for monitoring memory usage
 */
export function useMemoryMonitor() {
  const [memoryUsage, setMemoryUsage] = useState(0);
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    const supported = 'memory' in performance;
    setIsSupported(supported);

    if (!supported) return;

    const updateMemory = () => {
      if (performance.memory) {
        setMemoryUsage(performance.memory.usedJSHeapSize / 1024 / 1024);
      }
    };

    updateMemory();
    const interval = setInterval(updateMemory, 1000);

    return () => clearInterval(interval);
  }, []);

  return { memoryUsage, isSupported };
}

// Export the global monitor for advanced usage
export { globalMonitor as PerformanceMonitor };