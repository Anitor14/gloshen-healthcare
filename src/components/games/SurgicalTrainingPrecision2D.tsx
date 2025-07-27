import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSound } from '../../contexts/SoundContext';
import { useSurgicalMetrics } from './SurgicalMetrics';
import { gameAnalytics } from '../../utils/GameAnalytics';
import { performanceMonitor } from '../../utils/PerformanceMonitor';
import { useNavigate } from 'react-router-dom';

interface Shape2DConfig {
  name: string;
  positions: [number, number][];
  balls: number;
  time: number;
  hint: string;
  surgicalContext: string;
  difficulty: 'basic' | 'intermediate' | 'advanced' | 'expert';
}

// Optimized 2D Surgical Training Levels with performance considerations
const SURGICAL_2D_LEVELS: Shape2DConfig[] = [
  { name: 'triangle', positions: [[0, -50], [43, 25], [-43, 25]], balls: 3, time: 15, hint: 'Form an equilateral triangle', surgicalContext: 'Essential for trocar placement', difficulty: 'basic' },
  { name: 'square', positions: [[-40, -40], [40, -40], [40, 40], [-40, 40]], balls: 4, time: 15, hint: 'Form a perfect square', surgicalContext: 'Optimal suturing patterns', difficulty: 'basic' },
  { name: 'diamond', positions: [[0, -50], [50, 0], [0, 50], [-50, 0]], balls: 4, time: 12, hint: 'Form a diamond shape', surgicalContext: 'Microsurgical techniques', difficulty: 'basic' },
  { name: 'pentagon', positions: [[0, -50], [48, -15], [30, 40], [-30, 40], [-48, -15]], balls: 5, time: 12, hint: 'Form a regular pentagon', surgicalContext: 'OR team positioning', difficulty: 'intermediate' },
  { name: 'hexagon', positions: [[0, -50], [43, -25], [43, 25], [0, 50], [-43, 25], [-43, -25]], balls: 6, time: 12, hint: 'Form a regular hexagon', surgicalContext: 'Tissue engineering scaffolds', difficulty: 'intermediate' },
  { name: 'octagon', positions: [[0, -60], [42, -42], [60, 0], [42, 42], [0, 60], [-42, 42], [-60, 0], [-42, -42]], balls: 8, time: 10, hint: 'Form a regular octagon', surgicalContext: 'Advanced spatial coordination', difficulty: 'intermediate' },
  { name: 'star', positions: [[0, -60], [18, -18], [57, -18], [28, 7], [35, 45], [0, 25], [-35, 45], [-28, 7], [-57, -18], [-18, -18]], balls: 10, time: 10, hint: 'Form a 5-pointed star', surgicalContext: 'Complex fracture patterns', difficulty: 'advanced' },
  { name: 'spiral', positions: [[0, 0], [20, 10], [30, 30], [10, 45], [-25, 35], [-40, 10], [-25, -20]], balls: 7, time: 8, hint: 'Form an expanding spiral', surgicalContext: 'Fluid motion control', difficulty: 'advanced' }
];

interface Ball2D {
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  isPlaced: boolean;
  isDragging: boolean;
  dropVelocity: number;
  bounceCount: number;
  isDropping: boolean;
}

// Enhanced Error Boundary Component with better error handling
class GameErrorBoundary extends React.Component<
  { children: React.ReactNode; onError?: (error: Error) => void },
  { hasError: boolean; error?: Error }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('2D Game Error Boundary:', error, errorInfo);
    gameAnalytics.trackError(error, '2D Game Error Boundary');
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-screen bg-gradient-to-br from-red-900 to-red-700 flex items-center justify-center">
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 text-center text-white max-w-md">
            <h2 className="text-2xl font-bold mb-4">⚠️ 2D Game Error</h2>
            <p className="mb-4">
              An error occurred in 2D mode: {this.state.error?.message}
            </p>
            <p className="mb-6 text-sm opacity-80">
              Try switching to 3D mode or refresh the game.
            </p>
            <div className="flex gap-4 justify-center">
              <button 
                onClick={() => this.setState({ hasError: false })} 
                className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                Try Again
              </button>
              <button 
                onClick={() => window.location.reload()} 
                className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                Reload Game
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function BallArrangementGame2D() {
  const { precision, tremor, recordMovement } = useSurgicalMetrics();
  const { playClickSound } = useSound();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const lastFrameTime = useRef<number>(0);
  const gridCanvasRef = useRef<HTMLCanvasElement>(null);
  
  // Game State with optimized initial values
  const [currentLevel, setCurrentLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(15);
  const [gameStatus, setGameStatus] = useState<'starting' | 'playing' | 'completed' | 'failed'>('starting');
  const [timeBonus, setTimeBonus] = useState(0);
  const [showLevelComplete, setShowLevelComplete] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [showHomeDialog, setShowHomeDialog] = useState(false);
  const [balls, setBalls] = useState<Ball2D[]>([]);
  const [draggedBall, setDraggedBall] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [sessionId] = useState(() => `2d_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);

  // Canvas dimensions optimized for performance
  const canvasWidth = 800;
  const canvasHeight = 600;
  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;

  // Memoized ball colors for performance
  const ballColors = useMemo(() => [
    '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', 
    '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43'
  ], []);

  // Enhanced navigation functions
  const handleExitGame = () => {
    setShowExitDialog(true);
    gameAnalytics.trackEvent('2d_exit_game_requested', {
      level: currentLevel,
      score,
      timeRemaining,
      sessionId
    });
  };

  const confirmExitGame = () => {
    gameAnalytics.trackEvent('2d_exit_game_confirmed', {
      level: currentLevel,
      score,
      sessionId
    });
    navigate('/Games-Quizzes');
  };

  const handleHomeButton = () => {
    setShowHomeDialog(true);
    gameAnalytics.trackEvent('2d_home_button_requested', {
      level: currentLevel,
      score,
      sessionId
    });
  };

  const confirmHomeNavigation = () => {
    gameAnalytics.trackEvent('2d_home_navigation_confirmed', {
      level: currentLevel,
      score,
      sessionId
    });
    navigate('/Games-Quizzes');
  };

  const cancelExitGame = () => {
    setShowExitDialog(false);
    gameAnalytics.trackEvent('2d_exit_game_cancelled', { sessionId });
  };

  const cancelHomeNavigation = () => {
    setShowHomeDialog(false);
    gameAnalytics.trackEvent('2d_home_navigation_cancelled', { sessionId });
  };

  // Enhanced grid drawing with medical theme
  const drawGrid = useCallback((ctx: CanvasRenderingContext2D) => {
    const gridSize = 20;
    const majorGridSize = 100;
    
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.1)'; // Subtle blue grid
    ctx.lineWidth = 0.5;
    
    // Draw minor grid lines
    for (let x = 0; x <= canvasWidth; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvasHeight);
      ctx.stroke();
    }
    
    for (let y = 0; y <= canvasHeight; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvasWidth, y);
      ctx.stroke();
    }
    
    // Draw major grid lines
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.2)';
    ctx.lineWidth = 1;
    
    for (let x = 0; x <= canvasWidth; x += majorGridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvasHeight);
      ctx.stroke();
    }
    
    for (let y = 0; y <= canvasHeight; y += majorGridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvasWidth, y);
      ctx.stroke();
    }
    
    // Draw center cross
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - 10, centerY);
    ctx.lineTo(centerX + 10, centerY);
    ctx.moveTo(centerX, centerY - 10);
    ctx.lineTo(centerX, centerY + 10);
    ctx.stroke();
  }, [canvasWidth, canvasHeight, centerX, centerY]);

  // Enhanced target drawing with animations
  const drawTarget = useCallback((ctx: CanvasRenderingContext2D, x: number, y: number, isOccupied: boolean, difficulty: string, pulse: number) => {
    const difficultyColors = {
      basic: '#4CAF50',
      intermediate: '#FF9800', 
      advanced: '#E91E63',
      expert: '#9C27B0'
    };
    
    const color = isOccupied ? '#4CAF50' : difficultyColors[difficulty as keyof typeof difficultyColors];
    const screenX = centerX + x;
    const screenY = centerY + y;
    
    // Outer ring with pulsing effect
    const outerRadius = 25 + pulse * 3;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.globalAlpha = isOccupied ? 0.9 : 0.6;
    ctx.beginPath();
    ctx.arc(screenX, screenY, outerRadius, 0, Math.PI * 2);
    ctx.stroke();
    
    // Inner ring
    const innerRadius = 15;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.arc(screenX, screenY, innerRadius, 0, Math.PI * 2);
    ctx.stroke();
    
    // Center dot
    ctx.fillStyle = color;
    ctx.globalAlpha = isOccupied ? 0.8 : 0.3;
    ctx.beginPath();
    ctx.arc(screenX, screenY, 5, 0, Math.PI * 2);
    ctx.fill();
    
    // Magnetic field effect for unoccupied targets
    if (!isOccupied) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(screenX, screenY, 35, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    ctx.globalAlpha = 1;
  }, [centerX, centerY]);

  // Enhanced ball drawing with physics effects
  const drawBall = useCallback((ctx: CanvasRenderingContext2D, ball: Ball2D, time: number) => {
    const screenX = centerX + ball.x;
    const screenY = centerY + ball.y;
    const radius = ball.isDragging ? 18 : 15;
    const color = ball.isPlaced ? '#4CAF50' : ballColors[ball.id % ballColors.length];
    
    // Shadow effect
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.arc(screenX + 2, screenY + 2, radius, 0, Math.PI * 2);
    ctx.fill();
    
    // Main ball with gradient
    const gradient = ctx.createRadialGradient(screenX - 5, screenY - 5, 0, screenX, screenY, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, ball.isPlaced ? '#2d7d32' : ballColors[ball.id % ballColors.length]);
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(screenX, screenY, radius, 0, Math.PI * 2);
    ctx.fill();
    
    // Highlight effect
    const highlightGradient = ctx.createRadialGradient(screenX - 3, screenY - 3, 0, screenX - 3, screenY - 3, 8);
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
    highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    ctx.fillStyle = highlightGradient;
    ctx.beginPath();
    ctx.arc(screenX - 3, screenY - 3, 8, 0, Math.PI * 2);
    ctx.fill();
    
    // Bouncing effect
    if (ball.isDropping && ball.bounceCount > 0) {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(screenX, screenY, radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    
    // Floating animation when not dragging
    if (!ball.isDragging && !ball.isDropping && !ball.isPlaced) {
      const floatOffset = Math.sin(time * 0.003 + ball.id) * 2;
      const floatY = screenY + floatOffset;
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.arc(screenX, floatY, radius + 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [centerX, centerY, ballColors]);
  const [targetShape, setTargetShape] = useState(SURGICAL_2D_LEVELS[0]);

  // Initialize balls for current level
  const initializeBalls = useCallback(() => {
    const currentShape = SURGICAL_2D_LEVELS[currentLevel];
    setTargetShape(currentShape);
    
    const newBalls: Ball2D[] = currentShape.positions.map((targetPos, index) => ({
      id: index,
      x: centerX + (Math.random() - 0.5) * 300,
      y: centerY + (Math.random() - 0.5) * 200,
      targetX: centerX + targetPos[0],
      targetY: centerY + targetPos[1],
      isPlaced: false,
      isDragging: false,
      dropVelocity: 0,
      bounceCount: 0,
      isDropping: false
    }));
    
    setBalls(newBalls);
  }, [currentLevel, centerX, centerY]);

  // Load level
  const loadLevel = useCallback(() => {
    const currentShape = SURGICAL_2D_LEVELS[currentLevel];
    const baseTime = currentShape.time;
    const totalTime = Math.max(baseTime, baseTime + timeBonus);
    
    setTimeRemaining(totalTime);
    setGameStatus('playing');
    setShowLevelComplete(false);
    initializeBalls();
    setTimeBonus(0);
  }, [currentLevel, timeBonus, initializeBalls]);

  // Timer effect
  useEffect(() => {
    if (gameStatus === 'playing' && timeRemaining > 0) {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0 && gameStatus === 'playing') {
      setGameStatus('failed');
    }
  }, [timeRemaining, gameStatus]);

  // Canvas drawing
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    
    // Background gradient
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 400);
    gradient.addColorStop(0, '#1e3a8a');
    gradient.addColorStop(1, '#0f172a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    if (gameStatus === 'playing') {
      // Draw target positions
      targetShape.positions.forEach((pos, index) => {
        const targetX = centerX + pos[0];
        const targetY = centerY + pos[1];
        const isOccupied = balls[index]?.isPlaced || false;
        
        // Target ring
        ctx.beginPath();
        ctx.arc(targetX, targetY, 25, 0, 2 * Math.PI);
        ctx.strokeStyle = isOccupied ? '#4CAF50' : '#FFC107';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        // Target center
        ctx.beginPath();
        ctx.arc(targetX, targetY, 8, 0, 2 * Math.PI);
        ctx.fillStyle = isOccupied ? '#4CAF50' : '#FFC107';
        ctx.fill();
      });

      // Draw balls
      balls.forEach((ball, index) => {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.isDragging ? 18 : 15, 0, 2 * Math.PI);
        ctx.fillStyle = ball.isPlaced ? '#4CAF50' : ballColors[index % ballColors.length];
        ctx.fill();
        
        // Ball highlight
        if (ball.isDragging) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        
        // Precision glow for placed balls
        if (ball.isPlaced) {
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, 25, 0, 2 * Math.PI);
          ctx.strokeStyle = '#4CAF50';
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.3;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      });
    }
  }, [balls, targetShape, gameStatus, centerX, centerY]);

  // Animation loop
  useEffect(() => {
    const animate = () => {
      draw();
      animationRef.current = requestAnimationFrame(animate);
    };
    animate();
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [draw]);

  // Mouse/Touch event handlers
  const getEventPos = (event: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in event ? event.touches[0]?.clientX : event.clientX;
    const clientY = 'touches' in event ? event.touches[0]?.clientY : event.clientY;
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const handlePointerDown = (event: React.MouseEvent | React.TouchEvent) => {
    if (gameStatus !== 'playing') return;
    
    const pos = getEventPos(event);
    
    // Find clicked ball
    for (let i = balls.length - 1; i >= 0; i--) {
      const ball = balls[i];
      const distance = Math.sqrt((pos.x - ball.x) ** 2 + (pos.y - ball.y) ** 2);
      
      if (distance < 15) {
        setDraggedBall(i);
        setBalls(prev => prev.map((b, idx) => 
          idx === i ? { ...b, isDragging: true } : b
        ));
        break;
      }
    }
  };

  const handlePointerMove = (event: React.MouseEvent | React.TouchEvent) => {
    if (draggedBall === null || gameStatus !== 'playing') return;
    
    const pos = getEventPos(event);
    recordMovement([pos.x, pos.y, 0]);
    
    setBalls(prev => prev.map((ball, index) => 
      index === draggedBall ? { ...ball, x: pos.x, y: pos.y } : ball
    ));
  };

  const handlePointerUp = () => {
    if (draggedBall === null) return;
    
    setBalls(prev => {
      const updatedBalls = prev.map((ball, index) => {
        if (index === draggedBall) {
          const distance = Math.sqrt(
            (ball.x - ball.targetX) ** 2 + (ball.y - ball.targetY) ** 2
          );
          
          const isPlaced = distance < 30; // Surgical precision threshold
          
          if (isPlaced && !ball.isPlaced) {
            playClickSound();
            const precisionScore = Math.max(50, 150 - Math.floor(distance * 2));
            const tremorPenalty = Math.floor(tremor * 50);
            const finalScore = Math.max(50, precisionScore - tremorPenalty);
            setScore(prev => prev + finalScore);
          }
          
          return { ...ball, isPlaced, isDragging: false };
        }
        return ball;
      });
      
      // Check level completion
      const allPlaced = updatedBalls.every(ball => ball.isPlaced);
      if (allPlaced && gameStatus === 'playing') {
        setTimeout(() => completeLevel(), 500);
      }
      
      return updatedBalls;
    });
    
    setDraggedBall(null);
  };

  // Game control functions
  const startGame = () => {
    setCurrentLevel(0);
    setScore(0);
    setTimeBonus(0);
    setGameStatus('playing');
    loadLevel();
  };

  const completeLevel = () => {
    setGameStatus('completed');
    const timeBonusEarned = Math.floor(timeRemaining / 2);
    setTimeBonus(timeBonusEarned);
    const levelBonus = 200 + (currentLevel * 50);
    setScore(prev => prev + levelBonus);
    setShowLevelComplete(true);
  };

  const nextLevel = () => {
    if (currentLevel < SURGICAL_2D_LEVELS.length - 1) {
      setCurrentLevel(prev => prev + 1);
      loadLevel();
    } else {
      setGameStatus('completed');
    }
  };

  const replayLevel = () => {
    setTimeBonus(0);
    loadLevel();
  };

  // Difficulty badge
  const getDifficultyBadge = (difficulty: string) => {
    const badges = {
      basic: '🟢 Basic',
      intermediate: '🟡 Intermediate',
      advanced: '🟠 Advanced',
      expert: '🔴 Expert'
    };
    return badges[difficulty as keyof typeof badges] || '🟢 Basic';
  };

  return (
    <div className="w-full h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center">
      {/* Starting Screen */}
      {gameStatus === 'starting' && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-blue-900 flex items-center justify-center z-30">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 text-center shadow-2xl max-w-lg mx-4 border border-white/20">
            <h1 className="text-4xl font-bold text-white mb-4">🏥 2D SURGICAL TRAINER</h1>
            <p className="text-white/80 mb-6 leading-relaxed">
              Optimized for older devices and mobile phones. Master surgical precision 
              through progressive 2D training exercises.
            </p>
            <button
              onClick={startGame}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all transform hover:scale-105 shadow-lg"
            >
              BEGIN 2D TRAINING
            </button>
          </div>
        </div>
      )}

      {/* Game Canvas */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          className="border-2 border-white/20 rounded-lg shadow-2xl cursor-pointer"
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          style={{ touchAction: 'none' }}
        />
        
        {/* Game UI Overlay */}
        {gameStatus === 'playing' && (
          <>
            <div className="absolute top-4 left-4 bg-white/10 backdrop-blur-lg rounded-lg p-4 text-white">
              <h2 className="font-bold mb-2">Level {currentLevel + 1}: {targetShape.name.toUpperCase()}</h2>
              <div className="text-sm">
                <div>Score: {score}</div>
                <div>Time: <span className={timeRemaining <= 5 ? 'text-red-400' : 'text-green-400'}>{timeRemaining}s</span></div>
                <div>{getDifficultyBadge(targetShape.difficulty)}</div>
              </div>
            </div>
            
            <div className="absolute top-4 right-4 bg-white/10 backdrop-blur-lg rounded-lg p-4 text-white">
              <h3 className="font-bold mb-2">Performance</h3>
              <div className="text-sm">
                <div>Precision: {precision.toFixed(3)}</div>
                <div>Tremor: {tremor.toFixed(3)}</div>
              </div>
            </div>
            
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/50 rounded-lg px-4 py-2">
              <p className="text-white text-sm">{targetShape.hint}</p>
            </div>
          </>
        )}
      </div>

      {/* Level Complete Popup */}
      {showLevelComplete && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-30">
          <div className="bg-gradient-to-br from-blue-600 to-purple-700 text-white rounded-xl p-8 text-center shadow-2xl max-w-md mx-4">
            <h2 className="text-3xl font-bold mb-4">🎯 PRECISION ACHIEVED!</h2>
            <p className="mb-4">Level {currentLevel + 1} completed!</p>
            <div className="bg-black/20 rounded-lg p-4 mb-4">
              <p className="text-xl font-bold text-green-300">Score: +{score}</p>
              {timeBonus > 0 && (
                <p className="text-lg text-yellow-300">Time Bonus: +{timeBonus}s</p>
              )}
            </div>
            <div className="flex gap-4 justify-center">
              <button
                onClick={replayLevel}
                className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-lg font-semibold transition-all"
              >
                REPLAY
              </button>
              {currentLevel < SURGICAL_2D_LEVELS.length - 1 && (
                <button
                  onClick={nextLevel}
                  className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg font-semibold transition-all"
                >
                  NEXT LEVEL
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Game Over Screen */}
      {gameStatus === 'failed' && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 text-center shadow-2xl border border-white/20">
            <h2 className="text-3xl font-bold text-white mb-4">⏰ Practice More</h2>
            <p className="text-white/80 mb-6">Additional training recommended</p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={replayLevel}
                className="bg-orange-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors"
              >
                Retry Level
              </button>
              <button
                onClick={startGame}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Restart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BallArrangementGame2D;
