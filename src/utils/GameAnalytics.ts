/**
 * Game Analytics and Telemetry System
 * Provides comprehensive analytics for data-driven design decisions
 */

export interface GameEvent {
  type: string;
  level?: number;
  timestamp: number;
  userId?: string;
  sessionId: string;
  data: Record<string, any>;
}

export interface PlayerMetrics {
  accuracy: number;
  averageTime: number;
  completionRate: number;
  retryCount: number;
  preferredDifficulty: string;
  deviceType: string;
  performanceScore: number;
}

export interface LevelAnalytics {
  levelId: number;
  averageCompletionTime: number;
  completionRate: number;
  averageAttempts: number;
  dropoffPoints: number[];
  difficultyRating: number;
  playerFeedback: number;
}

export interface SessionData {
  sessionId: string;
  userId?: string;
  startTime: number;
  endTime?: number;
  totalPlayTime: number;
  levelsCompleted: number;
  totalScore: number;
  averageAccuracy: number;
  deviceInfo: {
    userAgent: string;
    screen: { width: number; height: number };
    webgl: boolean;
    mobile: boolean;
  };
  events: GameEvent[];
}

export class GameAnalytics {
  private static _instance: GameAnalytics;
  private _sessionId: string;
  private _userId?: string;
  private _sessionData: SessionData;
  private _eventQueue: GameEvent[] = [];
  private _isEnabled = true;
  private _batchSize = 10;
  private _flushInterval = 5000; // 5 seconds
  private _flushTimer?: number;
  private _beforeUnloadHandler?: () => void;

  static getInstance(): GameAnalytics {
    if (!GameAnalytics._instance) {
      GameAnalytics._instance = new GameAnalytics();
    }
    return GameAnalytics._instance;
  }

  constructor() {
    this._sessionId = this.generateSessionId();
    this._sessionData = this.initializeSession();
    this.startAutoFlush();
    this.setupBeforeUnload();
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeSession(): SessionData {
    return {
      sessionId: this._sessionId,
      userId: this._userId,
      startTime: Date.now(),
      totalPlayTime: 0,
      levelsCompleted: 0,
      totalScore: 0,
      averageAccuracy: 0,
      deviceInfo: {
        userAgent: navigator.userAgent,
        screen: { width: screen.width, height: screen.height },
        webgl: this.checkWebGLSupport(),
        mobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      },
      events: []
    };
  }

  private checkWebGLSupport(): boolean {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      return !!gl;
    } catch {
      return false;
    }
  }

  private startAutoFlush(): void {
    // Clear any existing timer to prevent memory leaks
    if (this._flushTimer) {
      clearInterval(this._flushTimer);
    }
    
    this._flushTimer = window.setInterval(() => {
      this.flush();
    }, this._flushInterval);
  }

  private setupBeforeUnload(): void {
    // Remove any existing handler to prevent memory leaks
    if (this._beforeUnloadHandler) {
      window.removeEventListener('beforeunload', this._beforeUnloadHandler);
    }
    
    this._beforeUnloadHandler = () => {
      this.endSession();
      this.flush(true); // Force immediate flush
    };
    
    window.addEventListener('beforeunload', this._beforeUnloadHandler);
  }

  /**
   * Set user ID for tracking
   */
  setUserId(userId: string): void {
    this._userId = userId;
    this._sessionData.userId = userId;
  }

  /**
   * Enable or disable analytics
   */
  setEnabled(enabled: boolean): void {
    this._isEnabled = enabled;
  }

  /**
   * Track a game event
   */
  trackEvent(type: string, data: Record<string, any> = {}, level?: number): void {
    if (!this._isEnabled) return;

    const event: GameEvent = {
      type,
      level,
      timestamp: Date.now(),
      userId: this._userId,
      sessionId: this._sessionId,
      data
    };

    this._eventQueue.push(event);
    this._sessionData.events.push(event);

    // Auto-flush if queue is full
    if (this._eventQueue.length >= this._batchSize) {
      this.flush();
    }
  }

  /**
   * Track level start
   */
  trackLevelStart(level: number, difficulty: string): void {
    this.trackEvent('level_start', { 
      difficulty,
      attempt: this.getLevelAttempts(level) + 1
    }, level);
  }

  /**
   * Track level completion
   */
  trackLevelComplete(level: number, data: {
    score: number;
    time: number;
    accuracy: number;
    attempts: number;
  }): void {
    this.trackEvent('level_complete', data, level);
    this._sessionData.levelsCompleted++;
    this._sessionData.totalScore += data.score;
  }

  /**
   * Track level failure
   */
  trackLevelFail(level: number, reason: string, timeSpent: number): void {
    this.trackEvent('level_fail', { reason, timeSpent }, level);
  }

  /**
   * Track user interaction
   */
  trackInteraction(type: string, element: string, data: Record<string, any> = {}): void {
    this.trackEvent('interaction', { type, element, ...data });
  }

  /**
   * Track performance metrics
   */
  trackPerformance(metrics: {
    fps: number;
    memoryUsage: number;
    loadTime: number;
    renderMode: string;
  }): void {
    this.trackEvent('performance', metrics);
  }

  /**
   * Track error events
   */
  trackError(error: Error, context?: string): void {
    this.trackEvent('error', {
      message: error.message,
      stack: error.stack,
      context
    });
  }

  /**
   * Get level attempt count
   */
  private getLevelAttempts(level: number): number {
    return this._sessionData.events.filter(
      e => e.type === 'level_start' && e.level === level
    ).length;
  }

  /**
   * Calculate player metrics - memoized for performance
   */
  private _cachedPlayerMetrics?: PlayerMetrics;
  private _lastMetricsCalculation = 0;
  
  getPlayerMetrics(): PlayerMetrics {
    const currentTime = Date.now();
    // Cache metrics for 1 second to avoid expensive recalculations
    if (this._cachedPlayerMetrics && (currentTime - this._lastMetricsCalculation) < 1000) {
      return this._cachedPlayerMetrics;
    }
    
    const completedLevels = this._sessionData.events.filter(e => e.type === 'level_complete');
    const totalAttempts = this._sessionData.events.filter(e => e.type === 'level_start').length;
    
    const accuracySum = completedLevels.reduce((sum, event) => sum + (event.data.accuracy || 0), 0);
    const timeSum = completedLevels.reduce((sum, event) => sum + (event.data.time || 0), 0);

    this._cachedPlayerMetrics = {
      accuracy: completedLevels.length > 0 ? accuracySum / completedLevels.length : 0,
      averageTime: completedLevels.length > 0 ? timeSum / completedLevels.length : 0,
      completionRate: totalAttempts > 0 ? completedLevels.length / totalAttempts : 0,
      retryCount: totalAttempts - completedLevels.length,
      preferredDifficulty: this.getPreferredDifficulty(),
      deviceType: this._sessionData.deviceInfo.mobile ? 'mobile' : 'desktop',
      performanceScore: this.calculatePerformanceScore()
    };
    
    this._lastMetricsCalculation = currentTime;
    return this._cachedPlayerMetrics;
  }

  private getPreferredDifficulty(): string {
    const difficulties = this._sessionData.events
      .filter(e => e.type === 'level_complete')
      .map(e => e.data.difficulty)
      .filter(Boolean);
    
    const counts = difficulties.reduce((acc, diff) => {
      acc[diff] = (acc[diff] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b, 'basic');
  }

  /**
   * Calculate performance score - memoized for performance
   */
  private _cachedPerformanceScore?: number;
  private _lastPerformanceCalculation = 0;
  
  private calculatePerformanceScore(): number {
    const currentTime = Date.now();
    // Cache performance score for 1 second to avoid expensive recalculations
    if (this._cachedPerformanceScore !== undefined && (currentTime - this._lastPerformanceCalculation) < 1000) {
      return this._cachedPerformanceScore;
    }
    
    const performanceEvents = this._sessionData.events.filter(e => e.type === 'performance');
    if (performanceEvents.length === 0) {
      this._cachedPerformanceScore = 50;
      this._lastPerformanceCalculation = currentTime;
      return 50;
    }

    const avgFps = performanceEvents.reduce((sum, e) => sum + (e.data.fps || 0), 0) / performanceEvents.length;
    this._cachedPerformanceScore = Math.min(Math.max((avgFps / 60) * 100, 0), 100);
    this._lastPerformanceCalculation = currentTime;
    return this._cachedPerformanceScore;
  }

  /**
   * End current session
   */
  endSession(): void {
    this._sessionData.endTime = Date.now();
    this._sessionData.totalPlayTime = this._sessionData.endTime - this._sessionData.startTime;
    
    this.trackEvent('session_end', {
      duration: this._sessionData.totalPlayTime,
      levelsCompleted: this._sessionData.levelsCompleted,
      totalScore: this._sessionData.totalScore
    });
  }

  /**
   * Flush events to analytics service
   */
  private async flush(immediate = false): Promise<void> {
    if (this._eventQueue.length === 0) return;

    const events = [...this._eventQueue];
    this._eventQueue = [];

    try {
      // Send to analytics service
      await this.sendToAnalytics(events, immediate);
    } catch (error) {
      console.warn('Failed to send analytics:', error);
      // Re-queue events on failure (with limit to prevent memory leak)
      if (this._eventQueue.length < 100) {
        this._eventQueue.unshift(...events);
      }
    }
  }

  private async sendToAnalytics(events: GameEvent[], immediate = false): Promise<void> {
    // In a real implementation, this would send to your analytics service
    // For now, we'll just log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Analytics Events:', events);
    }

    // Example API call structure:
    /*
    const response = await fetch('/api/analytics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sessionId: this._sessionId,
        events,
        immediate
      })
    });

    if (!response.ok) {
      throw new Error(`Analytics API error: ${response.status}`);
    }
    */
  }

  /**
   * Get session summary for debugging
   */
  getSessionSummary(): SessionData {
    return { ...this._sessionData };
  }

  /**
   * Generate level analytics report
   */
  generateLevelAnalytics(levelId: number): LevelAnalytics {
    const levelEvents = this._sessionData.events.filter(e => e.level === levelId);
    const starts = levelEvents.filter(e => e.type === 'level_start');
    const completions = levelEvents.filter(e => e.type === 'level_complete');
    const failures = levelEvents.filter(e => e.type === 'level_fail');

    const completionTimes = completions.map(e => e.data.time || 0);
    const averageTime = completionTimes.length > 0 
      ? completionTimes.reduce((a, b) => a + b, 0) / completionTimes.length 
      : 0;

    return {
      levelId,
      averageCompletionTime: averageTime,
      completionRate: starts.length > 0 ? completions.length / starts.length : 0,
      averageAttempts: starts.length / Math.max(completions.length, 1),
      dropoffPoints: failures.map(e => e.data.timeSpent || 0),
      difficultyRating: this.calculateDifficultyRating(levelId),
      playerFeedback: this.getPlayerFeedback(levelId)
    };
  }

  private calculateDifficultyRating(levelId: number): number {
    const levelEvents = this._sessionData.events.filter(e => e.level === levelId);
    const attempts = levelEvents.filter(e => e.type === 'level_start').length;
    const completions = levelEvents.filter(e => e.type === 'level_complete').length;
    
    if (completions === 0) return 10; // Maximum difficulty if never completed
    return Math.min(Math.max(attempts / completions, 1), 10);
  }

  private getPlayerFeedback(levelId: number): number {
    // This would integrate with a feedback system
    // For now, return neutral rating
    return 5;
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    // Clear interval
    if (this._flushTimer) {
      clearInterval(this._flushTimer);
      this._flushTimer = undefined;
    }
    
    // Remove event listener
    if (this._beforeUnloadHandler) {
      window.removeEventListener('beforeunload', this._beforeUnloadHandler);
      this._beforeUnloadHandler = undefined;
    }
    
    // Force flush before destroying
    this.flush(true);
    
    // Clear data to prevent memory leaks
    this._eventQueue = [];
    this._sessionData.events = [];
  }
}

// Singleton instance
export const gameAnalytics = GameAnalytics.getInstance();
