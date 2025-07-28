/**
 * Memory Leak Detection and Prevention Utility
 * Provides tools to identify and clean up memory leaks
 */

export interface MemoryLeakInfo {
  type: 'interval' | 'timeout' | 'eventListener' | 'websocket' | 'animationFrame';
  id: number | string;
  description: string;
  timestamp: number;
  stack?: string;
}

export interface MemoryUsage {
  used: number;
  total: number;
  limit: number;
  percentage: number;
}

class MemoryLeakDetector {
  private static _instance: MemoryLeakDetector;
  private _activeIntervals: Set<number> = new Set();
  private _activeTimeouts: Set<number> = new Set();
  private _activeEventListeners: Map<string, Set<number>> = new Map();
  private _activeWebSockets: Set<WebSocket> = new Set();
  private _activeAnimationFrames: Set<number> = new Set();
  private _leakHistory: MemoryLeakInfo[] = [];
  private _isMonitoring = false;
  private _monitoringInterval?: number;

  static getInstance(): MemoryLeakDetector {
    if (!MemoryLeakDetector._instance) {
      MemoryLeakDetector._instance = new MemoryLeakDetector();
    }
    return MemoryLeakDetector._instance;
  }

  /**
   * Start monitoring for memory leaks
   */
  startMonitoring(): void {
    if (this._isMonitoring) return;
    
    this._isMonitoring = true;
    this.overrideTimers();
    this.overrideEventListeners();
    this.overrideWebSocket();
    this.overrideRequestAnimationFrame();
    
    // Monitor memory usage
    this._monitoringInterval = window.setInterval(() => {
      this.checkMemoryUsage();
    }, 5000); // Check every 5 seconds
    
    console.log('Memory leak monitoring started');
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(): void {
    if (!this._isMonitoring) return;
    
    this._isMonitoring = false;
    
    if (this._monitoringInterval) {
      clearInterval(this._monitoringInterval);
      this._monitoringInterval = undefined;
    }
    
    console.log('Memory leak monitoring stopped');
  }

  /**
   * Override setTimeout and setInterval to track them
   */
  private overrideTimers(): void {
    const originalSetTimeout = window.setTimeout;
    const originalSetInterval = window.setInterval;
    const originalClearTimeout = window.clearTimeout;
    const originalClearInterval = window.clearInterval;

    window.setTimeout = ((callback: Function, delay: number, ...args: any[]) => {
      const id = originalSetTimeout(callback, delay, ...args);
      this._activeTimeouts.add(id);
      
      this._leakHistory.push({
        type: 'timeout',
        id,
        description: `setTimeout - ${delay}ms`,
        timestamp: Date.now(),
        stack: new Error().stack
      });
      
      return id;
    }) as typeof window.setTimeout;

    window.setInterval = ((callback: Function, delay: number, ...args: any[]) => {
      const id = originalSetInterval(callback, delay, ...args);
      this._activeIntervals.add(id);
      
      this._leakHistory.push({
        type: 'interval',
        id,
        description: `setInterval - ${delay}ms`,
        timestamp: Date.now(),
        stack: new Error().stack
      });
      
      return id;
    }) as typeof window.setInterval;

    window.clearTimeout = ((id: number) => {
      this._activeTimeouts.delete(id);
      return originalClearTimeout(id);
    }) as typeof window.clearTimeout;

    window.clearInterval = ((id: number) => {
      this._activeIntervals.delete(id);
      return originalClearInterval(id);
    }) as typeof window.clearInterval;
  }

  /**
   * Override addEventListener and removeEventListener
   */
  private overrideEventListeners(): void {
    const originalAddEventListener = EventTarget.prototype.addEventListener;
    const originalRemoveEventListener = EventTarget.prototype.removeEventListener;

    EventTarget.prototype.addEventListener = function(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) {
      const id = this._generateListenerId ? this._generateListenerId() : Math.random();
      
      if (!MemoryLeakDetector.getInstance()._activeEventListeners.has(type)) {
        MemoryLeakDetector.getInstance()._activeEventListeners.set(type, new Set());
      }
      MemoryLeakDetector.getInstance()._activeEventListeners.get(type)!.add(id);
      
      MemoryLeakDetector.getInstance()._leakHistory.push({
        type: 'eventListener',
        id: id.toString(),
        description: `addEventListener - ${type}`,
        timestamp: Date.now(),
        stack: new Error().stack
      });
      
      return originalAddEventListener.call(this, type, listener, options);
    };

    EventTarget.prototype.removeEventListener = function(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) {
      const id = this._generateListenerId ? this._generateListenerId() : Math.random();
      
      const listeners = MemoryLeakDetector.getInstance()._activeEventListeners.get(type);
      if (listeners) {
        listeners.delete(id);
      }
      
      return originalRemoveEventListener.call(this, type, listener, options);
    };
  }

  /**
   * Override WebSocket constructor
   */
  private overrideWebSocket(): void {
    const OriginalWebSocket = window.WebSocket;
    
    window.WebSocket = function(url: string | URL, protocols?: string | string[]) {
      const ws = new OriginalWebSocket(url, protocols);
      MemoryLeakDetector.getInstance()._activeWebSockets.add(ws);
      
      MemoryLeakDetector.getInstance()._leakHistory.push({
        type: 'websocket',
        id: `ws_${Date.now()}`,
        description: `WebSocket - ${url}`,
        timestamp: Date.now(),
        stack: new Error().stack
      });
      
      // Track when WebSocket is closed
      const originalClose = ws.close;
      ws.close = function(code?: number, reason?: string) {
        MemoryLeakDetector.getInstance()._activeWebSockets.delete(ws);
        return originalClose.call(this, code, reason);
      };
      
      return ws;
    } as typeof WebSocket;
  }

  /**
   * Override requestAnimationFrame
   */
  private overrideRequestAnimationFrame(): void {
    const originalRequestAnimationFrame = window.requestAnimationFrame;
    const originalCancelAnimationFrame = window.cancelAnimationFrame;
    
    window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      const id = originalRequestAnimationFrame(callback);
      MemoryLeakDetector.getInstance()._activeAnimationFrames.add(id);
      
      MemoryLeakDetector.getInstance()._leakHistory.push({
        type: 'animationFrame',
        id,
        description: 'requestAnimationFrame',
        timestamp: Date.now(),
        stack: new Error().stack
      });
      
      return id;
    }) as typeof window.requestAnimationFrame;
    
    window.cancelAnimationFrame = ((handle: number) => {
      MemoryLeakDetector.getInstance()._activeAnimationFrames.delete(handle);
      return originalCancelAnimationFrame(handle);
    }) as typeof window.cancelAnimationFrame;
  }

  /**
   * Check current memory usage
   */
  private checkMemoryUsage(): void {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      const usage: MemoryUsage = {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        limit: memory.jsHeapSizeLimit,
        percentage: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100
      };
      
      // Warn if memory usage is high
      if (usage.percentage > 80) {
        console.warn('High memory usage detected:', usage);
        this.reportMemoryLeaks();
      }
    }
  }

  /**
   * Get current memory usage
   */
  getMemoryUsage(): MemoryUsage | null {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        limit: memory.jsHeapSizeLimit,
        percentage: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100
      };
    }
    return null;
  }

  /**
   * Get active resources
   */
  getActiveResources() {
    return {
      intervals: this._activeIntervals.size,
      timeouts: this._activeTimeouts.size,
      eventListeners: Array.from(this._activeEventListeners.entries()).map(([type, listeners]) => ({
        type,
        count: listeners.size
      })),
      webSockets: this._activeWebSockets.size,
      animationFrames: this._activeAnimationFrames.size
    };
  }

  /**
   * Clean up all active resources
   */
  cleanupAll(): void {
    // Clear all intervals
    this._activeIntervals.forEach(id => {
      clearInterval(id);
    });
    this._activeIntervals.clear();

    // Clear all timeouts
    this._activeTimeouts.forEach(id => {
      clearTimeout(id);
    });
    this._activeTimeouts.clear();

    // Close all WebSockets
    this._activeWebSockets.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    });
    this._activeWebSockets.clear();

    // Cancel all animation frames
    this._activeAnimationFrames.forEach(id => {
      cancelAnimationFrame(id);
    });
    this._activeAnimationFrames.clear();

    console.log('All active resources cleaned up');
  }

  /**
   * Report potential memory leaks
   */
  reportMemoryLeaks(): void {
    const resources = this.getActiveResources();
    const leaks: string[] = [];

    if (resources.intervals > 10) {
      leaks.push(`${resources.intervals} active intervals`);
    }
    if (resources.timeouts > 20) {
      leaks.push(`${resources.timeouts} active timeouts`);
    }
    if (resources.webSockets > 5) {
      leaks.push(`${resources.webSockets} active WebSockets`);
    }
    if (resources.animationFrames > 5) {
      leaks.push(`${resources.animationFrames} active animation frames`);
    }

    const eventListenerCount = resources.eventListeners.reduce((sum, el) => sum + el.count, 0);
    if (eventListenerCount > 50) {
      leaks.push(`${eventListenerCount} active event listeners`);
    }

    if (leaks.length > 0) {
      console.warn('Potential memory leaks detected:', leaks);
      console.log('Active resources:', resources);
    }
  }

  /**
   * Get leak history
   */
  getLeakHistory(): MemoryLeakInfo[] {
    return [...this._leakHistory];
  }

  /**
   * Clear leak history
   */
  clearLeakHistory(): void {
    this._leakHistory = [];
  }

  /**
   * Destroy the detector and clean up
   */
  destroy(): void {
    this.stopMonitoring();
    this.cleanupAll();
    this.clearLeakHistory();
  }
}

export const memoryLeakDetector = MemoryLeakDetector.getInstance();

// Auto-start monitoring in development
if (process.env.NODE_ENV === 'development') {
  memoryLeakDetector.startMonitoring();
}