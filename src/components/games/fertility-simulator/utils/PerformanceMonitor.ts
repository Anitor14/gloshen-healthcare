/**
 * Performance Monitoring and Analytics System
 * Tracks game performance metrics and user interactions
 */

interface MemoryInfo {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

interface PerformanceWithMemory extends Performance {
  memory?: MemoryInfo;
}

interface PerformanceMetrics {
  fps: number;
  memoryUsage: number;
  loadTime: number;
  renderTime: number;
  interactionLatency: number;
}

interface AnalyticsEventData {
  [key: string]: string | number | boolean | undefined;
}

interface GameAnalytics {
  levelStartTime: number;
  levelEndTime: number;
  correctAnswers: number;
  incorrectAnswers: number;
  hintsUsed: number;
  timeSpent: number;
  retries: number;
  deviceInfo: {
    userAgent: string;
    screenResolution: string;
    pixelRatio: number;
    platform: string;
  };
}

class PerformanceMonitor {
  private frameCount = 0;
  private lastTime = performance.now();
  private fps = 0;
  private memoryUsage = 0;
  private observers: Array<(metrics: PerformanceMetrics) => void> = [];

  constructor() {
    this.startMonitoring();
  }

  private startMonitoring() {
    const updateMetrics = () => {
      const currentTime = performance.now();
      this.frameCount++;

      // Calculate FPS every second
      if (currentTime - this.lastTime >= 1000) {
        this.fps = Math.round((this.frameCount * 1000) / (currentTime - this.lastTime));
        this.frameCount = 0;
        this.lastTime = currentTime;

        // Get memory usage if available
        const perfWithMemory = performance as PerformanceWithMemory;
        if (perfWithMemory.memory) {
          this.memoryUsage = perfWithMemory.memory.usedJSHeapSize / 1048576; // MB
        }

        this.notifyObservers();
      }

      requestAnimationFrame(updateMetrics);
    };

    requestAnimationFrame(updateMetrics);
  }

  private notifyObservers() {
    const metrics: PerformanceMetrics = {
      fps: this.fps,
      memoryUsage: this.memoryUsage,
      loadTime: 0, // Will be set separately
      renderTime: 0, // Will be set separately
      interactionLatency: 0 // Will be set separately
    };

    this.observers.forEach(observer => observer(metrics));
  }

  public subscribe(callback: (metrics: PerformanceMetrics) => void) {
    this.observers.push(callback);
  }

  public unsubscribe(callback: (metrics: PerformanceMetrics) => void) {
    this.observers = this.observers.filter(obs => obs !== callback);
  }

  public measureLoadTime<T>(asyncOperation: () => Promise<T>): Promise<T> {
    const startTime = performance.now();
    return asyncOperation().then(result => {
      const loadTime = performance.now() - startTime;
      console.log(`Load time: ${loadTime.toFixed(2)}ms`);
      return result;
    });
  }
}

class GameAnalyticsTracker {
  private currentSession: Partial<GameAnalytics> = {};
  private events: Array<{
    type: string;
    timestamp: number;
    data: AnalyticsEventData;
  }> = [];

  constructor() {
    this.initializeSession();
  }

  private initializeSession() {
    this.currentSession = {
      deviceInfo: {
        userAgent: navigator.userAgent,
        screenResolution: `${screen.width}x${screen.height}`,
        pixelRatio: window.devicePixelRatio,
        platform: navigator.platform
      }
    };
  }

  public startLevel(levelId: number) {
    this.currentSession.levelStartTime = Date.now();
    this.trackEvent('level_start', { levelId });
  }

  public endLevel(levelId: number, score: number) {
    this.currentSession.levelEndTime = Date.now();
    this.currentSession.timeSpent = 
      (this.currentSession.levelEndTime - (this.currentSession.levelStartTime || 0)) / 1000;
    
    this.trackEvent('level_complete', { 
      levelId, 
      score, 
      timeSpent: this.currentSession.timeSpent 
    });
  }

  public trackCorrectAnswer(questionId: string) {
    this.currentSession.correctAnswers = (this.currentSession.correctAnswers || 0) + 1;
    this.trackEvent('correct_answer', { questionId });
  }

  public trackIncorrectAnswer(questionId: string, userAnswer: string) {
    this.currentSession.incorrectAnswers = (this.currentSession.incorrectAnswers || 0) + 1;
    this.trackEvent('incorrect_answer', { questionId, userAnswer });
  }

  public trackHintUsed(questionId: string) {
    this.currentSession.hintsUsed = (this.currentSession.hintsUsed || 0) + 1;
    this.trackEvent('hint_used', { questionId });
  }

  private trackEvent(type: string, data: AnalyticsEventData) {
    this.events.push({
      type,
      timestamp: Date.now(),
      data
    });

    // Send to analytics service (implement based on your needs)
    this.sendToAnalytics(type, data);
  }

  private async sendToAnalytics(type: string, data: AnalyticsEventData) {
    // Example implementation - replace with your analytics service
    try {
      await fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type,
          data,
          session: this.currentSession,
          timestamp: Date.now()
        })
      });
    } catch (error) {
      console.warn('Failed to send analytics:', error);
    }
  }

  public getSessionData(): GameAnalytics {
    return this.currentSession as GameAnalytics;
  }

  public exportEvents() {
    return [...this.events];
  }
}

// Singleton instances
export const performanceMonitor = new PerformanceMonitor();
export const analyticsTracker = new GameAnalyticsTracker();

// Performance optimization utilities
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Memory management utilities
export function cleanupResources(resources: Array<{ dispose?: () => void }>) {
  resources.forEach(resource => {
    if (resource && typeof resource.dispose === 'function') {
      resource.dispose();
    }
  });
}

export function measureMemoryUsage(): number {
  const perfWithMemory = performance as PerformanceWithMemory;
  if (perfWithMemory.memory) {
    return perfWithMemory.memory.usedJSHeapSize / 1048576; // MB
  }
  return 0;
}
