/**
 * Enhanced Fertility Simulator with Performance Optimization, Multiplayer, and Security
 * Integrates all advanced features: WebGL detection, 2D fallback, procedural content, security
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GAME_LEVELS } from './data/GameData';
import { performanceMonitor, analyticsTracker } from './utils/PerformanceMonitor';
import { detectWebGLSupport, WebGLCapabilities } from './utils/WebGLSupport';
import { useSecurity } from './security/SecurityManager';
import { useMultiplayer } from './multiplayer/MultiplayerManager';
import { useProceduralContent } from './procedural/ContentGenerator';

// Direct imports instead of lazy loading to avoid React version issues
import FertilitySimulator2D from './FertilitySimulator2D';
import MultiplayerLobby from './components/MultiplayerLobby';
import PerformanceMonitorDisplay from './components/PerformanceMonitorDisplay';

interface EnhancedFertilitySimulatorProps {
  onComplete?: (score: number) => void;
  onProgress?: (level: number, progress: number) => void;
  enableMultiplayer?: boolean;
  enableProceduralContent?: boolean;
  userId?: string;
}

type GameMode = 'single_player' | 'multiplayer' | 'procedural' | 'adaptive';
type RenderMode = '3d' | '2d' | 'auto';

const EnhancedFertilitySimulator: React.FC<EnhancedFertilitySimulatorProps> = ({
const EnhancedFertilitySimulator = ({
  onComplete,
  onProgress,
  enableMultiplayer = false,
  enableProceduralContent = false,
  userId = 'default_user'
}: EnhancedFertilitySimulatorProps) => {
  // Core game state
  const [currentLevel, setCurrentLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [gameMode, setGameMode] = useState<GameMode>('single_player');
  const [renderMode, setRenderMode] = useState<RenderMode>('auto');
  const [isInitialized, setIsInitialized] = useState(false);
  const [webglCapability, setWebglCapability] = useState<WebGLCapabilities | null>(null);
  // Performance monitoring
  const [performanceMetrics, setPerformanceMetrics] = useState({
    fps: 0,
    memoryUsage: 0,
    loadTime: 0
  });
  const [showPerformanceMonitor, setShowPerformanceMonitor] = useState(false);

  // Feature hooks
  const security = useSecurity();
  const multiplayer = useMultiplayer();
  const proceduralContent = useProceduralContent();

  // Initialize system
  useEffect(() => {
    const initializeSystem = async () => {
      try {
        // Detect WebGL capability
        const capability = await detectWebGLSupport();
        setWebglCapability(capability);

        // Determine optimal render mode
        // Determine optimal render mode
        if (capability.supported && capability.maxTextureSize >= 2048) {
          setRenderMode('3d');
        } else {
          setRenderMode('2d');
        }

        // Subscribe to performance monitoring
        performanceMonitor.subscribe((metrics) => {
          setPerformanceMetrics({
            fps: metrics.fps,
            memoryUsage: metrics.memoryUsage,
            loadTime: metrics.loadTime
          });
        });

        // Log system initialization - using console.log since trackEvent is private
        console.log('System initialized:', {
          webglSupported: capability.supported,
          maxTextureSize: capability.maxTextureSize,
          renderMode: renderMode,
          userId
        });
        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize system:', error);
        setRenderMode('2d'); // Fallback to 2D
        setIsInitialized(true);
      }
    };

    initializeSystem();

    return () => {
      performanceMonitor.unsubscribe(() => {});
    };
  }, [renderMode, userId]);

  // Adaptive performance optimization
  useEffect(() => {
    if (!isInitialized) return;

    const optimizePerformance = () => {
      if (performanceMetrics.fps < 30 && renderMode === '3d') {
      if (performanceMetrics.fps < 30 && renderMode === '3d') {
        console.log('Performance degradation detected, switching to 2D mode');
        setRenderMode('2d');
        console.log('Performance fallback:', {
          previousMode: '3d',
          newMode: '2d',
          fps: performanceMetrics.fps
        });
      }
      if (performanceMetrics.memoryUsage > 100) { // 100MB threshold
        console.log('High memory usage detected, triggering cleanup');
        // Trigger garbage collection if available
        if (typeof window !== 'undefined' && window.gc) {
          window.gc();
        }
      }
    };

    const interval = setInterval(optimizePerformance, 5000);
    return () => clearInterval(interval);
  }, [performanceMetrics, renderMode, isInitialized]);

  // Security validation
  const validateGameAction = useCallback((action: string, data: unknown) => {
    if (!security.isAuthenticated && gameMode === 'multiplayer') {
      console.warn('Unauthorized game action attempted');
      return false;
    }

    // Validate input data
    if (typeof data === 'string') {
      const validation = security.validateInput(data);
      if (!validation.isValid) {
        console.warn('Invalid input detected:', validation.errors);
        return false;
      }
    }

    return true;
  }, [security, gameMode]);

  // Game level management with procedural content
  const gameContent = useMemo(() => {
    if (enableProceduralContent && proceduralContent.generatedLevels.length > 0) {
      return [...GAME_LEVELS, ...proceduralContent.generatedLevels];
    }
    return GAME_LEVELS;
  }, [enableProceduralContent, proceduralContent.generatedLevels]);

  const currentLevelData = useMemo(() => {
    return gameContent.find(level => level.id === currentLevel);
  }, [gameContent, currentLevel]);

  // Game actions
  const handleLevelComplete = useCallback((levelScore: number, timeSpent: number) => {
    if (!validateGameAction('level_complete', { levelScore, timeSpent })) return;

    const newScore = score + levelScore;
    setScore(newScore);

    // Update user profile for procedural content
    if (enableProceduralContent) {
      proceduralContent.updateUserProfile(userId, {
        averageScore: newScore / currentLevel,
        averageTime: timeSpent
      });
    }

    // Multiplayer synchronization
    if (gameMode === 'multiplayer' && multiplayer.isConnected) {
      multiplayer.submitAnswer(
        currentLevel.toString(),
        'completed',
        timeSpent
      );
    }

    // Progress tracking
    onProgress?.(currentLevel, (currentLevel / gameContent.length) * 100);

    // Check for game completion
    if (currentLevel >= gameContent.length) {
      onComplete?.(newScore);
      analyticsTracker.endLevel(currentLevel, newScore);
    } else {
      setCurrentLevel(prev => prev + 1);
    }
  }, [
    validateGameAction,
    score,
    currentLevel,
    gameContent.length,
    enableProceduralContent,
    proceduralContent,
    userId,
    gameMode,
    multiplayer,
    onProgress,
    onComplete
  ]);

  const handleAnswerSubmit = useCallback((answer: string, responseTime: number) => {
    if (!validateGameAction('answer_submit', answer) || !currentLevelData) return;

    const isCorrect = answer === currentLevelData.correctAnswer;
    
    // Track analytics
    if (isCorrect) {
      analyticsTracker.trackCorrectAnswer(currentLevel.toString());
    } else {
      analyticsTracker.trackIncorrectAnswer(currentLevel.toString(), answer);
    }

    // Multiplayer synchronization
    if (gameMode === 'multiplayer' && multiplayer.isConnected) {
      multiplayer.submitAnswer(currentLevel.toString(), answer, responseTime);
    }

    // Continue with level completion
    handleLevelComplete(isCorrect ? 1 : 0, responseTime);
  }, [validateGameAction, currentLevelData, currentLevel, gameMode, multiplayer, handleLevelComplete]);

  // Generate procedural content
  const generateNewContent = useCallback((difficulty?: 'beginner' | 'intermediate' | 'advanced' | 'expert') => {
    if (enableProceduralContent) {
      proceduralContent.generateLevel(userId, difficulty);
    }
  }, [enableProceduralContent, proceduralContent, userId]);

  // Mode switching
  const switchGameMode = useCallback((newMode: GameMode) => {
    if (newMode === 'multiplayer' && !security.isAuthenticated) {
      console.warn('Authentication required for multiplayer mode');
      return;
    }

    setGameMode(newMode);
    setGameMode(newMode);
    console.log('Game mode changed:', {
      previousMode: gameMode,
      newMode: newMode
    });
  }, [gameMode, security.isAuthenticated]);
  // Render mode switching
  const switchRenderMode = useCallback((newMode: RenderMode) => {
  const switchRenderMode = useCallback((newMode: RenderMode) => {
    if (newMode === '3d' && (!webglCapability?.supported || webglCapability.maxTextureSize < 1024)) {
      console.warn('3D mode not supported on this device');
      return;
    }

    setRenderMode(newMode);
    console.log('Render mode changed:', {
      previousMode: renderMode,
      newMode: newMode
    });
  }, [renderMode, webglCapability]);
  // Loading screen
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-xl text-gray-700 mb-2">Initializing Fertility Simulator</p>
          <p className="text-sm text-gray-500">Optimizing for your device...</p>
        </div>
      </div>
    );
  }

  return (
  return (
    <div className="enhanced-fertility-simulator min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      {/* Header with controls */}dow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-4">
                <h1 className="text-2xl font-bold text-gray-800">
                  Enhanced Fertility Simulator
                </h1>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Mode:</span>
                  <select
                    value={gameMode}
                    onChange={(e) => switchGameMode(e.target.value as GameMode)}
                    className="text-sm border rounded px-2 py-1"
                  >
                    <option value="single_player">Single Player</option>
                    {enableMultiplayer && <option value="multiplayer">Multiplayer</option>}
                    {enableProceduralContent && <option value="procedural">Procedural</option>}
                    <option value="adaptive">Adaptive</option>
                  </select>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Render:</span>
                  <select
                  <select
                    value={renderMode}
                    onChange={(e) => switchRenderMode(e.target.value as RenderMode)}
                    className="text-sm border rounded px-2 py-1"
                  >
                    <option value="auto">Auto</option>
                    <option value="2d">2D Mode</option>
                    {webglCapability?.supported && <option value="3d">3D Mode</option>}
                  </select>
              </div>

              <div className="flex items-center space-x-4">
                {/* Performance indicator */}
                <div className="flex items-center space-x-2 text-sm">
                  <div className={`w-2 h-2 rounded-full ${
                    performanceMetrics.fps > 45 ? 'bg-green-500' : 
                    performanceMetrics.fps > 25 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></div>
                  <span className="text-gray-600">{performanceMetrics.fps} FPS</span>
                </div>

                {/* Connection status for multiplayer */}
                {gameMode === 'multiplayer' && (
                  <div className="flex items-center space-x-2 text-sm">
                    <div className={`w-2 h-2 rounded-full ${
                      multiplayer.isConnected ? 'bg-green-500' : 'bg-red-500'
                    }`}></div>
                    <span className="text-gray-600">
                      {multiplayer.isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                )}

                <button
                  onClick={() => setShowPerformanceMonitor(!showPerformanceMonitor)}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  {showPerformanceMonitor ? 'Hide' : 'Show'} Monitor
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Performance Monitor */}
        {showPerformanceMonitor && (
          <Suspense fallback={<div>Loading monitor...</div>}>
            <PerformanceMonitorDisplay
              metrics={performanceMetrics}
              webglCapability={webglCapability}
            />
          </Suspense>
        )}

        {/* Main Content */}
        <div className="flex-1">
          {/* Multiplayer Lobby */}
          {gameMode === 'multiplayer' && !multiplayer.currentRoom && (
            <Suspense fallback={<div>Loading multiplayer...</div>}>
              <MultiplayerLobby />
            </Suspense>
          )}

          {/* Game Content */}
          {(gameMode !== 'multiplayer' || multiplayer.currentRoom) && (
            <div className="max-w-6xl mx-auto p-4">
              {/* Procedural Content Controls */}
              {enableProceduralContent && gameMode === 'procedural' && (
                <div className="bg-white rounded-lg shadow-md p-4 mb-6">
                  <h3 className="font-semibold mb-4">Procedural Content Generator</h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => generateNewContent('beginner')}
                      disabled={proceduralContent.isGenerating}
                      className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50"
                    >
                      Generate Beginner Level
                    </button>
                    <button
                      onClick={() => generateNewContent('intermediate')}
                      disabled={proceduralContent.isGenerating}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
                    >
                      Generate Intermediate Level
                    </button>
                    <button
                      onClick={() => generateNewContent('advanced')}
                      disabled={proceduralContent.isGenerating}
                      className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded disabled:opacity-50"
                    >
                      Generate Advanced Level
                    </button>
                    <button
                      onClick={() => proceduralContent.generateCurriculum(userId)}
                      disabled={proceduralContent.isGenerating}
                      className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded disabled:opacity-50"
                    >
                      Generate Full Curriculum
                    </button>
                  </div>
                </div>
              )}

              {/* Game Component based on render mode */}
              {renderMode === '2d' ? (
                <Suspense fallback={<div>Loading 2D simulator...</div>}>
                  <FertilitySimulator2D
                    onComplete={onComplete}
                    onProgress={onProgress}
                  />
                </Suspense>
              ) : (
                <div className="bg-white rounded-lg shadow-xl p-6">
                  <div className="text-center py-16">
                    <h2 className="text-2xl font-bold text-gray-800 mb-4">
                      3D Fertility Simulator
                    </h2>
                    <p className="text-gray-600 mb-6">
                      Enhanced 3D experience with WebGL rendering
                    </p>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                      <p className="text-blue-800">
                        3D mode implementation in progress. Currently showing 2D fallback.
                      </p>
                    </div>
                    <Suspense fallback={<div>Loading simulator...</div>}>
                      <FertilitySimulator2D
                        onComplete={onComplete}
                        onProgress={onProgress}
                      />
                    </Suspense>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer with system info */}
        <div className="bg-gray-50 border-t p-4">
          <div className="max-w-7xl mx-auto flex justify-between items-center text-sm text-gray-600">
            <div className="flex items-center space-x-4">
              <span>WebGL: {webglCapability?.isSupported ? 'Supported' : 'Not Supported'}</span>
              <span>WebGL: {webglCapability?.supported ? 'Supported' : 'Not Supported'}</span>
              <span>Max Texture: {webglCapability?.maxTextureSize || 0}px</span>
            </div>
            <div className="flex items-center space-x-2">
              <span>Secure Mode: {security.isAuthenticated ? 'Active' : 'Inactive'}</span>
              {gameMode === 'multiplayer' && (
                <span>Players: {multiplayer.players.length}</span>
              )}
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};port default EnhancedFertilitySimulator;
