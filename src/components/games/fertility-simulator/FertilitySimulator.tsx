import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle, XCircle, Zap, Target, Dna, HelpCircle, X, Volume2, VolumeX, Play, Pause, RotateCcw, Trophy, Clock, Star } from 'lucide-react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Text, Box, Sphere } from '@react-three/drei';
import { gsap } from 'gsap';

// Import game types and data
import { GameLevel, PlayerProgress, GameState, LevelInteraction, InfoPanel } from './types/GameTypes';
import { GAME_LEVELS, AUDIO_CLIPS, ANATOMY_INFO_PANELS } from './data/GameData';
import { 
  calculateScore, 
  isLevelUnlocked, 
  calculateStarRating, 
  formatTime,
  checkAchievements,
  validateInput,
  generatePersonalizedFeedback,
  handleLevelProgression,
  saveProgress,
  loadProgress
} from './utils/GameUtils';

// 3D Anatomical Model Component
const AnatomicalModel3D = ({ 
  structure, 
  onInteraction, 
  highlightedParts 
}: {
  structure: string;
  onInteraction: (interaction: LevelInteraction) => void;
  highlightedParts: string[];
}) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    if (meshRef.current) {
      gsap.to(meshRef.current.rotation, {
        y: Math.PI * 2,
        duration: 20,
        repeat: -1,
        ease: "none"
      });
    }
  }, []);

  const handleClick = (part: string) => {
    const interaction: LevelInteraction = {
      id: `${structure}_${part}`,
      type: 'click-identify',
      target: part,
      correctResponse: part,
      points: 100,
      penaltyPoints: 25,
      feedback: {
        correct: `Correct! You identified the ${part}.`,
        incorrect: `Incorrect. This is not the ${part}.`
      }
    };
    onInteraction(interaction);
  };

  if (structure === 'female_anatomy') {
    return (
      <group>
        {/* Ovary */}
        <Sphere 
          ref={meshRef}
          args={[0.3, 16, 16]} 
          position={[-1.5, 0, 0]}
          onClick={() => handleClick('ovary')}
        >
          <meshStandardMaterial 
            color={highlightedParts.includes('ovary') ? '#ff6b6b' : '#ffb3ba'} 
            transparent
            opacity={0.8}
          />
        </Sphere>
        
        {/* Uterus */}
        <Box 
          args={[1, 1.2, 0.8]} 
          position={[0, 0, 0]}
          onClick={() => handleClick('uterus')}
        >
          <meshStandardMaterial 
            color={highlightedParts.includes('uterus') ? '#ff6b6b' : '#ffb3d1'} 
            transparent
            opacity={0.8}
          />
        </Box>

        {/* Fallopian Tubes */}
        <Box 
          args={[0.2, 0.2, 2]} 
          position={[-0.8, 0.4, 0]}
          rotation={[0, 0, Math.PI / 6]}
          onClick={() => handleClick('fallopian_tube')}
        >
          <meshStandardMaterial 
            color={highlightedParts.includes('fallopian_tube') ? '#ff6b6b' : '#ffc9c9'} 
            transparent
            opacity={0.8}
          />
        </Box>

        {/* Labels */}
        <Text
          position={[-1.5, -0.8, 0]}
          fontSize={0.2}
          color="#333"
          anchorX="center"
          anchorY="middle"
        >
          Ovary
        </Text>
        
        <Text
          position={[0, -1, 0]}
          fontSize={0.2}
          color="#333"
          anchorX="center"
          anchorY="middle"
        >
          Uterus
        </Text>
      </group>
    );
  }

  return null;
};

// Game State Management
const FertilitySimulator = () => {
  // Core game state
  const [gameState, setGameState] = useState<GameState>({
    currentLevel: GAME_LEVELS[0],
    score: 0,
    totalScore: 0,
    currentScore: 0,
    timeRemaining: GAME_LEVELS[0].timeLimit * 60,
    isPlaying: false,
    isPaused: false,
    visualMode: '2d',
    soundEnabled: true,
    completedLevels: [],
    unlockedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
    achievements: [],
    progress: {
      foundationPhase: 0,
      clinicalPhase: 0,
      overallProgress: 0
    },
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      difficulty: 'adaptive' as const,
      visualMode: '2d' as const,
      hints: true
    },
    statistics: {
      totalPlayTime: 0,
      averageScore: 0,
      perfectLevels: 0,
      hintsUsed: 0,
      fastCompletions: 0,
      clinicalCasesCompleted: 0,
      favoriteCategory: 'foundation',
      streakRecord: 0
    }
  });

  const [playerProgress, setPlayerProgress] = useState<PlayerProgress>(loadProgress());
  const [showInfoPanel, setShowInfoPanel] = useState<InfoPanel | null>(null);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [achievements, setAchievements] = useState<string[]>([]);
  const [highlightedParts, setHighlightedParts] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState<Array<{ topic: string; count: number }>>([]);

  // Refs for audio and animations
  const audioRef = useRef<HTMLAudioElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize game
  useEffect(() => {
    // Clear saved progress in development to ensure all levels are unlocked
    if (process.env.NODE_ENV === 'development') {
      localStorage.removeItem('fertilitySimulatorProgress');
    }
    
    const progress = loadProgress();
    setPlayerProgress(progress);
    
    // Play ambient audio if enabled
    if (gameState.soundEnabled && audioRef.current) {
      audioRef.current.src = AUDIO_CLIPS.ambient;
      audioRef.current.loop = true;
      audioRef.current.volume = 0.3;
      audioRef.current.play().catch(console.warn);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      const currentAudio = audioRef.current;
      if (currentAudio) {
        currentAudio.pause();
      }
    };
  }, [gameState.soundEnabled]);

  // Handle level completion
  const handleLevelComplete = useCallback(() => {
    setGameState(prev => ({ ...prev, isPlaying: false }));
    
    // Calculate final score
    const timeBonus = Math.floor(gameState.timeRemaining * 10);
    const accuracyBonus = Math.floor((1 - (mistakes.length / 10)) * 500);
    const penaltyPoints = mistakes.reduce((sum, m) => sum + (m.count * 25), 0);
    
    const finalScore = calculateScore({
      basePoints: gameState.currentScore,
      timeBonus,
      accuracyBonus,
      penaltyPoints,
      difficultyMultiplier: gameState.currentLevel?.difficulty === 'advanced' ? 1.5 : 1,
      perfectBonus: mistakes.length === 0 ? 500 : 0
    });

    // Update progress
    const updatedProgress = handleLevelProgression(
      gameState.currentLevel!.id,
      finalScore,
      gameState.currentLevel!,
      playerProgress
    );
    
    setPlayerProgress(updatedProgress);
    saveProgress(updatedProgress);

    // Check achievements
    const newAchievements = checkAchievements(
      { ...gameState, currentScore: finalScore },
      updatedProgress
    );
    setAchievements(newAchievements);

    // Play completion sound
    if (gameState.soundEnabled) {
      const audio = new Audio(AUDIO_CLIPS.completion);
      audio.volume = 0.7;
      audio.play().catch(console.warn);
    }

    // Show completion modal after brief delay
    setTimeout(() => {
      setShowLevelComplete(true);
    }, 1000);
  }, [gameState, mistakes, playerProgress]);

  // Timer logic
  useEffect(() => {
    if (gameState.isPlaying && !gameState.isPaused && gameState.timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setGameState(prev => ({
          ...prev,
          timeRemaining: prev.timeRemaining - 1
        }));
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    // Check if time is up
    if (gameState.timeRemaining <= 0 && gameState.isPlaying) {
      handleLevelComplete();
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [gameState.isPlaying, gameState.isPaused, gameState.timeRemaining, handleLevelComplete]);

  // Game interaction handler
  const handleInteraction = (interaction: LevelInteraction, userInput?: unknown) => {
    const validation = validateInput(interaction.type, userInput, interaction.correctResponse);
    
    if (validation.isCorrect) {
      // Play success sound
      if (gameState.soundEnabled) {
        const audio = new Audio(AUDIO_CLIPS.success);
        audio.volume = 0.5;
        audio.play().catch(console.warn);
      }

      // Update score
      setGameState(prev => ({
        ...prev,
        currentScore: prev.currentScore + interaction.points
      }));

      // Highlight correct part
      if (interaction.type === 'click-identify') {
        setHighlightedParts(prev => [...prev, interaction.target]);
        
        // Show success animation
        gsap.to('.success-indicator', {
          scale: 1.2,
          duration: 0.3,
          yoyo: true,
          repeat: 1,
          ease: 'power2.inOut'
        });
      }
    } else {
      // Play error sound
      if (gameState.soundEnabled) {
        const audio = new Audio(AUDIO_CLIPS.failure);
        audio.volume = 0.3;
        audio.play().catch(console.warn);
      }

      // Apply penalty
      setGameState(prev => ({
        ...prev,
        currentScore: Math.max(0, prev.currentScore - interaction.penaltyPoints)
      }));

      // Track mistake
      const topic = interaction.target.split('_')[0];
      setMistakes(prev => {
        const existing = prev.find(m => m.topic === topic);
        if (existing) {
          existing.count++;
          return [...prev];
        } else {
          return [...prev, { topic, count: 1 }];
        }
      });
    }

    // Show feedback
    showFeedback(validation.feedback, validation.isCorrect);
  };

  // Show feedback to user
  const showFeedback = (message: string, isCorrect: boolean) => {
    const feedbackElement = document.getElementById('feedback-display');
    if (feedbackElement) {
      feedbackElement.textContent = message;
      feedbackElement.className = `feedback ${isCorrect ? 'success' : 'error'}`;
      
      // Hide after 3 seconds
      setTimeout(() => {
        feedbackElement.textContent = '';
        feedbackElement.className = 'feedback';
      }, 3000);
    }
  };

  const [showLevelComplete, setShowLevelComplete] = useState(false);

  // Start game
  const startGame = () => {
    setGameState(prev => ({
      ...prev,
      isPlaying: true,
      currentScore: 0,
      timeRemaining: prev.currentLevel!.timeLimit * 60
    }));
    setHighlightedParts([]);
    setMistakes([]);
  };

  // Pause/Resume game
  const togglePause = () => {
    setGameState(prev => ({
      ...prev,
      isPaused: !prev.isPaused
    }));
  };

  // Exit game
  const exitGame = () => {
    setShowExitConfirm(false);
    window.location.href = '/games';
  };

  // Level selection
  const selectLevel = (level: GameLevel) => {
    if (isLevelUnlocked(level.id, playerProgress)) {
      setGameState(prev => ({
        ...prev,
        currentLevel: level,
        timeRemaining: level.timeLimit * 60,
        isPlaying: false,
        currentScore: 0
      }));
      setHighlightedParts([]);
      setMistakes([]);
    }
  };

  // Toggle visual mode
  const toggleVisualMode = () => {
    setGameState(prev => ({
      ...prev,
      visualMode: prev.visualMode === '2d' ? '3d' : '2d'
    }));
  };

  // Toggle sound
  const toggleSound = () => {
    setGameState(prev => ({
      ...prev,
      soundEnabled: !prev.soundEnabled
    }));
    
    if (audioRef.current) {
      if (gameState.soundEnabled) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(console.warn);
      }
    }
  };

  // Render the main game interface
  return (
    <div className="flex flex-col h-screen font-sans bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 text-gray-900 dark:text-white">
      {/* Audio element for sound effects */}
      <audio ref={audioRef} preload="auto" />
      
      {/* Header with game controls */}
      <header className="flex items-center justify-between p-4 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Fertility Expert & Reproduction Simulator
          </h1>
          <div className="flex items-center gap-2 text-sm">
            <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 rounded-full text-blue-700 dark:text-blue-300">
              Level {gameState.currentLevel?.id}
            </span>
            <span className="px-2 py-1 bg-green-100 dark:bg-green-900 rounded-full text-green-700 dark:text-green-300">
              {gameState.currentLevel?.category}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Timer */}
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <Clock size={16} />
            <span className="font-mono text-sm">
              {formatTime(gameState.timeRemaining)}
            </span>
          </div>
          
          {/* Score */}
          <div className="flex items-center gap-2 px-3 py-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
            <Trophy size={16} />
            <span className="font-bold text-sm">
              {gameState.currentScore.toLocaleString()}
            </span>
          </div>
          
          {/* Controls */}
          <button
            onClick={toggleSound}
            className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title={gameState.soundEnabled ? 'Mute Sound' : 'Enable Sound'}
          >
            {gameState.soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          
          <button
            onClick={toggleVisualMode}
            className="px-3 py-2 rounded-lg bg-blue-100 dark:bg-blue-900 hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors text-sm font-medium"
          >
            {gameState.visualMode === '2d' ? '2D' : '3D'}
          </button>
          
          <button
            onClick={() => setShowHowToPlay(true)}
            className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="How to Play"
          >
            <HelpCircle size={20} />
          </button>
          
          <button
            onClick={() => setShowExitConfirm(true)}
            className="p-2 rounded-lg text-red-500 hover:bg-red-100 dark:hover:bg-red-900 transition-colors"
            title="Exit Game"
          >
            <X size={20} />
          </button>
        </div>
      </header>

      {/* Game Status Bar */}
      <div className="px-4 py-2 bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{gameState.currentLevel?.title}</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {gameState.currentLevel?.description}
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Game control buttons */}
            {!gameState.isPlaying ? (
              <button
                onClick={startGame}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
              >
                <Play size={16} />
                Start Game
              </button>
            ) : (
              <button
                onClick={togglePause}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                {gameState.isPaused ? <Play size={16} /> : <Pause size={16} />}
                {gameState.isPaused ? 'Resume' : 'Pause'}
              </button>
            )}
            
            <button
              onClick={startGame}
              className="flex items-center gap-2 px-3 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title="Restart Level"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="mt-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div 
            className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
            style={{ 
              width: `${gameState.currentLevel && gameState.currentLevel.timeLimit 
                ? ((gameState.currentLevel.timeLimit * 60 - gameState.timeRemaining) / (gameState.currentLevel.timeLimit * 60)) * 100 
                : 0}%` 
            }}
          />
        </div>
      </div>

      {/* Main Game Area */}
      <main className="flex-1 flex overflow-hidden">
        {/* Game Canvas */}
        <div className="flex-1 relative">
          {gameState.visualMode === '3d' ? (
            <div className="w-full h-full">
              <Canvas camera={{ position: [0, 0, 5], fov: 75 }}>
                <ambientLight intensity={0.5} />
                <pointLight position={[10, 10, 10]} />
                <OrbitControls enableZoom={true} enablePan={true} />
                <AnatomicalModel3D
                  structure={gameState.currentLevel?.id === 1 ? 'female_anatomy' : 'male_anatomy'}
                  onInteraction={handleInteraction}
                  highlightedParts={highlightedParts}
                />
              </Canvas>
            </div>
          ) : (
            <div className="w-full h-full p-6 overflow-auto">
              {/* 2D Interactive Diagram */}
              <div className="relative mx-auto max-w-4xl">
                <svg 
                  viewBox="0 0 800 600" 
                  className="w-full h-auto border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                >
                  {gameState.currentLevel?.id === 1 && (
                    <>
                      {/* Female Reproductive System */}
                      <g id="female-anatomy">
                        {/* Ovaries */}
                        <ellipse
                          cx="300"
                          cy="250"
                          rx="25"
                          ry="20"
                          fill={highlightedParts.includes('ovary') ? '#ef4444' : '#fecaca'}
                          stroke="#dc2626"
                          strokeWidth="2"
                          className="cursor-pointer hover:fill-red-300 transition-colors"
                          onClick={() => handleInteraction(
                            gameState.currentLevel!.interactions[0],
                            'ovary'
                          )}
                        />
                        <ellipse
                          cx="500"
                          cy="250"
                          rx="25"
                          ry="20"
                          fill={highlightedParts.includes('ovary') ? '#ef4444' : '#fecaca'}
                          stroke="#dc2626"
                          strokeWidth="2"
                          className="cursor-pointer hover:fill-red-300 transition-colors"
                          onClick={() => handleInteraction(
                            gameState.currentLevel!.interactions[0],
                            'ovary'
                          )}
                        />
                        
                        {/* Uterus */}
                        <rect
                          x="350"
                          y="300"
                          width="100"
                          height="80"
                          rx="10"
                          fill={highlightedParts.includes('uterus') ? '#ef4444' : '#fed7d7'}
                          stroke="#dc2626"
                          strokeWidth="2"
                          className="cursor-pointer hover:fill-red-300 transition-colors"
                          onClick={() => handleInteraction(
                            gameState.currentLevel!.interactions[2],
                            'uterus'
                          )}
                        />
                        
                        {/* Labels */}
                        <text x="300" y="290" textAnchor="middle" className="text-sm font-medium fill-gray-700 dark:fill-gray-300">
                          Ovary
                        </text>
                        <text x="500" y="290" textAnchor="middle" className="text-sm font-medium fill-gray-700 dark:fill-gray-300">
                          Ovary
                        </text>
                        <text x="400" y="400" textAnchor="middle" className="text-sm font-medium fill-gray-700 dark:fill-gray-300">
                          Uterus
                        </text>
                      </g>
                    </>
                  )}
                </svg>
                
                {/* Feedback Display */}
                <div
                  id="feedback-display"
                  className="absolute top-4 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-300"
                />
              </div>
            </div>
          )}
          
          {/* Objectives Panel */}
          <div className="absolute top-4 left-4 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-4 shadow-lg border border-gray-200 dark:border-gray-700 max-w-sm">
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <Target size={16} />
              Objectives
            </h3>
            <ul className="space-y-1 text-sm">
              {gameState.currentLevel?.objectives.map((objective, index) => (
                <li key={index} className="flex items-start gap-2">
                  <CheckCircle size={14} className="text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{objective}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Sidebar with Info Panels */}
        <aside className="w-80 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-l border-gray-200 dark:border-gray-700 overflow-y-auto">
          <div className="p-4">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Dna size={16} />
              Information Panels
            </h3>
            
            <div className="space-y-3">
              {ANATOMY_INFO_PANELS.slice(0, 3).map((panel) => (
                <button
                  key={panel.id}
                  onClick={() => setShowInfoPanel(panel)}
                  className="w-full p-3 text-left bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
                >
                  <h4 className="font-medium">{panel.title}</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                    {panel.content.definition}
                  </p>
                </button>
              ))}
            </div>
            
            {/* Level Selection */}
            <div className="mt-6">
              <h3 className="font-semibold mb-4">Available Levels</h3>
              <div className="grid grid-cols-5 gap-2">
                {GAME_LEVELS.slice(0, 25).map((level) => {
                  const isUnlocked = isLevelUnlocked(level.id, playerProgress);
                  const isCompleted = playerProgress.completedLevels.find(l => l.levelId === level.id && l.completed);
                  
                  return (
                    <button
                      key={level.id}
                      onClick={() => selectLevel(level)}
                      disabled={!isUnlocked}
                      className={`
                        p-2 rounded-lg text-sm font-medium transition-colors relative
                        ${gameState.currentLevel?.id === level.id 
                          ? 'bg-blue-600 text-white' 
                          : isUnlocked 
                            ? 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'
                            : 'bg-gray-50 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
                        }
                      `}
                    >
                      {level.id}
                      {isCompleted && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                          <Star size={10} className="text-white" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {/* Info Panel Modal */}
        {showInfoPanel && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowInfoPanel(null)}
          >
            <motion.div
              className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">{showInfoPanel.title}</h3>
                <button
                  onClick={() => setShowInfoPanel(null)}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="prose dark:prose-invert max-w-none">
                <p className="mb-4">{showInfoPanel.content.definition}</p>
                
                {showInfoPanel.content.pathophysiology && (
                  <div className="mb-4">
                    <h4 className="font-semibold mb-2">Pathophysiology</h4>
                    <p>{showInfoPanel.content.pathophysiology}</p>
                  </div>
                )}
                
                {showInfoPanel.content.clinicalPresentation && (
                  <div className="mb-4">
                    <h4 className="font-semibold mb-2">Clinical Presentation</h4>
                    <p>{showInfoPanel.content.clinicalPresentation}</p>
                  </div>
                )}
                
                {showInfoPanel.content.diagnosticWorkup && (
                  <div className="mb-4">
                    <h4 className="font-semibold mb-2">Diagnostic Workup</h4>
                    <ul className="list-disc list-inside">
                      {showInfoPanel.content.diagnosticWorkup.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* How to Play Modal */}
        {showHowToPlay && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowHowToPlay(false)}
          >
            <motion.div
              className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">How to Play</h3>
                <button
                  onClick={() => setShowHowToPlay(false)}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="space-y-4">
                <p>Welcome to the Fertility Expert & Reproduction Simulator!</p>
                <div>
                  <h4 className="font-semibold mb-2">Objectives:</h4>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    <li>Complete each level by achieving the minimum score</li>
                    <li>Identify anatomical structures accurately</li>
                    <li>Make correct clinical decisions</li>
                    <li>Manage time effectively</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Scoring:</h4>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    <li>Points awarded for correct answers</li>
                    <li>Time bonus for efficient completion</li>
                    <li>Accuracy bonus for perfect performance</li>
                    <li>Penalties for incorrect answers</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Features:</h4>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    <li>Toggle between 2D and 3D visualization modes</li>
                    <li>Access comprehensive medical information panels</li>
                    <li>Track your progress across all levels</li>
                    <li>Unlock advanced clinical scenarios</li>
                  </ul>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Exit Confirmation Modal */}
        {showExitConfirm && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowExitConfirm(false)}
          >
            <motion.div
              className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Exit Game?</h3>
                <button
                  onClick={() => setShowExitConfirm(false)}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>
              
              <p className="mb-4">Are you sure you want to exit? Your progress will be saved automatically.</p>
              
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowExitConfirm(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={exitGame}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                  Exit Game
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Level Complete Modal */}
        {showLevelComplete && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowLevelComplete(false)}
          >
            <motion.div
              className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="mb-4">
                  <Trophy size={48} className="mx-auto text-yellow-500" />
                </div>
                <h3 className="text-xl font-bold mb-2">Level Complete!</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  {generatePersonalizedFeedback(
                    gameState.currentScore,
                    (gameState.currentLevel!.timeLimit * 60) - gameState.timeRemaining,
                    gameState.currentLevel!,
                    mistakes.length
                  )}
                </p>
                
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {gameState.currentScore.toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-500">Score</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {calculateStarRating(gameState.currentScore, gameState.currentLevel!)}
                    </div>
                    <div className="text-sm text-gray-500">Stars</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {formatTime(gameState.timeRemaining)}
                    </div>
                    <div className="text-sm text-gray-500">Time Left</div>
                  </div>
                </div>
                
                {achievements.length > 0 && (
                  <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                    <h4 className="font-semibold mb-2">🎉 Achievements Unlocked!</h4>
                    {achievements.map((achievement, index) => (
                      <p key={index} className="text-sm">{achievement}</p>
                    ))}
                  </div>
                )}
                
                <div className="flex justify-center gap-3">
                  <button
                    onClick={() => {
                      setShowLevelComplete(false);
                      startGame();
                    }}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    Retry Level
                  </button>
                  <button
                    onClick={() => {
                      setShowLevelComplete(false);
                      const nextLevel = GAME_LEVELS.find(l => l.id === gameState.currentLevel!.id + 1);
                      if (nextLevel && isLevelUnlocked(nextLevel.id, playerProgress)) {
                        selectLevel(nextLevel);
                      }
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    Next Level
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Export the component
export default FertilitySimulator;
