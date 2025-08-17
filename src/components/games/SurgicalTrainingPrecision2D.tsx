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
  phase: number;
  levelType: 'static' | 'oscillating' | 'cutting';
  oscillation?: {
    type: 'horizontal' | 'vertical' | 'circular' | 'wave' | 'figure8' | 'chaotic' | 'mixed';
    amplitude: number;
    frequency: number;
    count: number;
  };
  cutting?: {
    type: 'line' | 'circle' | 'x_pattern' | 'suture_pattern';
    direction?: 'horizontal' | 'vertical';
    length?: number;
    radius?: number;
    tremor_tolerance: number;
  };
}

// Enhanced 2D Surgical Training Levels with 3 Phases
const SURGICAL_2D_LEVELS: Shape2DConfig[] = [
  // ============ PHASE 1: STATIC POSITIONING (Levels 1-13) ============
  // Level 1 - Triangle
  { name: 'triangle', positions: [[0, -896], [776, 448], [-776, 448]], balls: 3, time: 5, hint: 'Form an equilateral triangle', surgicalContext: 'Essential for trocar placement fundamentals', difficulty: 'basic', phase: 1, levelType: 'static' },
  
  // Level 2 - Square  
  { name: 'square', positions: [[-788, -788], [788, -788], [788, 788], [-788, 788]], balls: 4, time: 5, hint: 'Form a perfect square', surgicalContext: 'Optimal suturing pattern spacing', difficulty: 'basic', phase: 1, levelType: 'static' },
  
  // Level 3 - Diamond
  { name: 'diamond', positions: [[0, -1004], [1004, 0], [0, 1004], [-1004, 0]], balls: 4, time: 5, hint: 'Form a diamond shape', surgicalContext: 'Microsurgical anastomosis techniques', difficulty: 'basic', phase: 1, levelType: 'static' },
  
  // Level 4 - Parallelogram (50% wider spacing for mobile)
  { name: 'parallelogram', positions: [[-686, -345], [686, -345], [1040, 345], [-345, 345]], balls: 4, time: 5, hint: 'Form a parallelogram', surgicalContext: 'Advanced geometric precision training', difficulty: 'basic', phase: 1, levelType: 'static' },
  
  // Level 5 - Pyramid (50% wider spacing for mobile)
  { name: 'pyramid', positions: [[-525, 525], [525, 525], [525, -525], [-525, -525], [0, -1040]], balls: 5, time: 5, hint: 'Form a pyramid with apex', surgicalContext: '3D spatial decision-making hierarchy', difficulty: 'intermediate', phase: 1, levelType: 'static' },
  
  // Level 6 - Cross (50% wider spacing for mobile)
  { name: 'cross', positions: [[0, 0], [0, -866], [0, 866], [-866, 0], [866, 0]], balls: 5, time: 5, hint: 'Form a precision cross', surgicalContext: 'Medical cross precision training', difficulty: 'intermediate', phase: 1, levelType: 'static' },
  
  // Level 7 - Pentagon (50% wider spacing for mobile)
  { name: 'pentagon', positions: [[0, -1350], [1277, -416], [791, 1077], [-791, 1077], [-1277, -416]], balls: 5, time: 5, hint: 'Form a regular pentagon', surgicalContext: 'OR team positioning coordination', difficulty: 'intermediate', phase: 1, levelType: 'static' },
  
  // Level 8 - Hexagon (50% wider spacing for mobile)
  { name: 'hexagon', positions: [[0, -1350], [1169, -675], [1169, 675], [0, 1350], [-1169, 675], [-1169, -675]], balls: 6, time: 5, hint: 'Form a regular hexagon', surgicalContext: 'Tissue engineering scaffold principles', difficulty: 'intermediate', phase: 1, levelType: 'static' },
  
  // Level 9 - Spiral (ENHANCED: Additional spacing to prevent ring overlap - 25% wider spacing)
  { name: 'spiral', positions: [[0, 0], [724, 378], [1103, 1103], [378, 1654], [-938, 1275], [-1440, 378], [-938, -724]], balls: 7, time: 5, hint: 'Form an expanding spiral', surgicalContext: 'Fluid motion control development', difficulty: 'advanced', phase: 1, levelType: 'static' },
  
  // Level 10 - Cube (ENHANCED: Additional spacing to prevent ring overlap - 25% more spacing from previous enhancement)
  { name: 'cube', positions: [[-1330, -1330], [1330, -1330], [1330, 1330], [-1330, 1330], [-755, -1894], [1894, -755], [755, 1894], [-1894, 755]], balls: 8, time: 5, hint: 'Form a cube projection', surgicalContext: 'Robotic surgery spatial reasoning', difficulty: 'advanced', phase: 1, levelType: 'static' },
  
  // Level 11 - Octagon (50% wider spacing for mobile)
  { name: 'octagon', positions: [[0, -1248], [882, -882], [1248, 0], [882, 882], [0, 1248], [-882, 882], [-1248, 0], [-882, -882]], balls: 8, time: 5, hint: 'Form a regular octagon', surgicalContext: 'Advanced spatial coordination mastery', difficulty: 'advanced', phase: 1, levelType: 'static' },
  
  // Level 12 - Nonagon (ENHANCED: 50% wider spacing for mobile ring separation)
  { name: 'nonagon', positions: [[0, -1560], [945, -1125], [1560, -476], [1560, 476], [945, 1125], [0, 1560], [-945, 1125], [-1560, 476], [-1560, -476]], balls: 9, time: 5, hint: 'Form a regular nonagon', surgicalContext: 'Enhanced spatial coordination mastery', difficulty: 'expert', phase: 1, levelType: 'static' },
  
  // Level 13 - Star (ENHANCED: 50% wider spacing for mobile ring separation)
  { name: 'star', positions: [[0, -1742], [530, -530], [1655, -530], [831, 221], [1020, 1322], [0, 750], [-1020, 1322], [-831, 221], [-1655, -530], [-530, -530]], balls: 10, time: 5, hint: 'Form a 5-pointed star', surgicalContext: 'Complex fracture fixation patterns - ultimate goal!', difficulty: 'expert', phase: 1, levelType: 'static' },

  // ============ PHASE 2: OSCILLATING RINGS (Levels 14-23) ============
  // Level 14 - Single Horizontal Pendulum (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'pendulum_single', positions: [[0, 0]], balls: 1, time: 15, hint: 'Hit the swinging target with precision timing', surgicalContext: 'Dynamic tissue targeting during movement', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'horizontal', amplitude: 180, frequency: 1.2, count: 1 } },
  
  // Level 15 - Double Horizontal Pendulums (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'pendulum_double', positions: [[-300, 0], [300, 0]], balls: 2, time: 15, hint: 'Hit both swinging targets simultaneously', surgicalContext: 'Bilateral surgical procedures under dynamic conditions', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'horizontal', amplitude: 150, frequency: 1.05, count: 2 } },
  
  // Level 16 - Triple Horizontal Pendulums (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'pendulum_triple', positions: [[-375, 0], [0, 0], [375, 0]], balls: 3, time: 15, hint: 'Master triple pendulum coordination', surgicalContext: 'Multi-port laparoscopic precision under motion', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'horizontal', amplitude: 120, frequency: 0.9, count: 3 } },
  
  // Level 17 - Single Vertical Oscillator (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'vertical_single', positions: [[0, 0]], balls: 1, time: 15, hint: 'Track the vertically moving target', surgicalContext: 'Respiratory motion compensation techniques', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'vertical', amplitude: 150, frequency: 0.75, count: 1 } },
  
  // Level 18 - Double Vertical Oscillators (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'vertical_double', positions: [[-225, 0], [225, 0]], balls: 2, time: 15, hint: 'Hit both vertically oscillating targets', surgicalContext: 'Synchronized motion tracking for dual-target procedures', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'vertical', amplitude: 135, frequency: 0.6, count: 2 } },

  // Level 19 - Complex Horizontal Wave (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'wave_horizontal', positions: [[-300, 0], [0, 0], [300, 0]], balls: 3, time: 15, hint: 'Follow the wave pattern motion', surgicalContext: 'Advanced cardiac surgery motion prediction', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'wave', amplitude: 105, frequency: 0.75, count: 3 } },
  
  // Level 20 - Circular Orbit (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'orbit_circular', positions: [[0, 0]], balls: 1, time: 15, hint: 'Intercept the circular orbital target', surgicalContext: 'Rotational instrument tracking mastery', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'circular', amplitude: 120, frequency: 0.6, count: 1 } },
  
  // Level 21 - Figure-8 Pattern (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'figure_eight', positions: [[0, 0]], balls: 1, time: 15, hint: 'Master the figure-8 tracking pattern', surgicalContext: 'Complex suturing pattern under motion', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'figure8', amplitude: 90, frequency: 0.45, count: 1 } },
  
  // Level 22 - Chaotic Multi-Pendulum (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'chaos_pendulum', positions: [[-225, -150], [225, 150], [0, 0]], balls: 3, time: 15, hint: 'Navigate chaotic motion patterns', surgicalContext: 'Emergency surgery under unpredictable conditions', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'chaotic', amplitude: 75, frequency: 1.2, count: 3 } },
  
  // Level 23 - Master Oscillation (ENHANCED: 50% faster oscillation + 50% wider spacing)
  { name: 'master_oscillation', positions: [[-300, -225], [300, -225], [-150, 225], [150, 225]], balls: 4, time: 20, hint: 'Ultimate dynamic precision test', surgicalContext: 'Master-level surgical precision under all motion types', difficulty: 'expert', phase: 2, levelType: 'oscillating', oscillation: { type: 'mixed', amplitude: 90, frequency: 0.9, count: 4 } },

  // ============ PHASE 3: SCALPEL CUTTING (Levels 24-28) ============
  // Level 24 - Vertical Cut
  { name: 'cut_vertical', positions: [[0, -400], [0, 400]], balls: 0, time: 5, hint: 'Cut a perfect vertical line with steady hand', surgicalContext: 'Basic incision technique mastery', difficulty: 'expert', phase: 3, levelType: 'cutting', cutting: { type: 'line', direction: 'vertical', length: 800, tremor_tolerance: 10 } },
  
  // Level 25 - Horizontal Cut  
  { name: 'cut_horizontal', positions: [[-400, 0], [400, 0]], balls: 0, time: 5, hint: 'Cut a perfect horizontal line with precision', surgicalContext: 'Lateral incision control techniques', difficulty: 'expert', phase: 3, levelType: 'cutting', cutting: { type: 'line', direction: 'horizontal', length: 800, tremor_tolerance: 10 } },
  
  // Level 26 - X-Pattern Cut
  { name: 'cut_x_pattern', positions: [[-300, -300], [300, 300], [300, -300], [-300, 300]], balls: 0, time: 8, hint: 'Create precise X pattern with two diagonal cuts', surgicalContext: 'Complex surgical access pattern creation', difficulty: 'expert', phase: 3, levelType: 'cutting', cutting: { type: 'x_pattern', tremor_tolerance: 8 } },
  
  // Level 27 - Circle Cut
  { name: 'cut_circle', positions: [[0, 0]], balls: 0, time: 10, hint: 'Cut a perfect circle with smooth motion', surgicalContext: 'Circular tissue excision mastery', difficulty: 'expert', phase: 3, levelType: 'cutting', cutting: { type: 'circle', radius: 200, tremor_tolerance: 12 } },
  
  // Level 28 - Suture Pattern
  { name: 'cut_suture', positions: [[-200, -100], [0, 100], [200, -100]], balls: 0, time: 12, hint: 'Execute complex suture preparation cuts', surgicalContext: 'Advanced wound closure preparation', difficulty: 'expert', phase: 3, levelType: 'cutting', cutting: { type: 'suture_pattern', tremor_tolerance: 6 } }
];

interface Ball2D {
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  isPlaced: boolean;
  isLockedIn: boolean; // NEW: Permanent lock-in state
  isDragging: boolean;
  dropVelocity: number;
  bounceCount: number;
  isDropping: boolean;
}

// Enhanced Error Boundary Component with better error handling
function GameErrorBoundary({ 
  children, 
  onError 
}: { 
  children: JSX.Element | JSX.Element[]; 
  onError?: (error: Error) => void;
}) {
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState<Error | undefined>(undefined);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      setHasError(true);
      setError(new Error(event.message));
      onError?.(new Error(event.message));
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, [onError]);

  if (hasError) {
    return (
      <div className="w-full h-screen bg-gradient-to-br from-red-900 to-red-700 flex items-center justify-center">
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 text-center text-white max-w-md">
          <h2 className="text-2xl font-bold mb-4">⚠️ 2D Game Error</h2>
          <p className="mb-4">
            An error occurred in 2D mode: {error?.message}
          </p>
          <p className="mb-6 text-sm opacity-80">
            Try switching to 3D mode or refresh the game.
          </p>
          <div className="flex gap-4 justify-center">
            <button 
              onClick={() => setHasError(false)} 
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

  return <>{children}</>;
}

// Exit Game Confirmation Dialog
function ExitGameDialog({ 
  isVisible, 
  onConfirm, 
  onCancel 
}: {
  isVisible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!isVisible) return null;

  return (
    <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-40">
      <div className="bg-gradient-to-br from-red-600 to-red-800 text-white rounded-xl p-8 text-center shadow-2xl max-w-md mx-4 border border-red-400/50">
        <h2 className="text-2xl font-bold mb-4">⚠️ Exit Training Session?</h2>
        <p className="text-white/90 mb-6 leading-relaxed">
          Are you sure you want to exit the surgical training? 
          <br />
          <span className="text-yellow-300 font-medium">Your current progress will be lost.</span>
        </p>
        <div className="flex gap-4 justify-center">
          <button
            onClick={onCancel}
            className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
          >
            CONTINUE TRAINING
          </button>
          <button
            onClick={onConfirm}
            className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
          >
            EXIT GAME
          </button>
        </div>
      </div>
    </div>
  );
}

// Level completion popup component
function LevelCompletePopup({ 
  isVisible, 
  level, 
  score, 
  timeBonus, 
  onReplay, 
  onNext, 
  onExit,
  isGameComplete,
  levelScore
}: {
  isVisible: boolean;
  level: number;
  score: number;
  timeBonus: number;
  onReplay: () => void;
  onNext: () => void;
  onExit: () => void;
  isGameComplete: boolean;
  levelScore: number;
}) {
  useEffect(() => {
    console.log('LevelCompletePopup visibility changed:', {
      isVisible,
      level,
      score,
      timeBonus,
      isGameComplete,
      levelScore
    });
    if (isVisible) {
      console.log('✅✅✅ LevelCompletePopup mounted and VISIBLE for level:', level + 1);
      console.log('🎉 POPUP SHOULD BE SHOWING NOW!');
    }
    return () => {
      if (isVisible) {
        console.log('❌ LevelCompletePopup unmounted for level:', level + 1);
      }
    };
  }, [isVisible, level, score, timeBonus, isGameComplete, levelScore]);

  console.log('🔍 LevelCompletePopup render check:', { isVisible, level: level + 1 });

  if (!isVisible) {
    console.log('🚫 LevelCompletePopup NOT VISIBLE - returning null');
    return null;
  }

  console.log('🎉🎉🎉 LevelCompletePopup RENDERING for level:', level + 1);

  // Enhanced surgeon title system matching 3D reference progression
  const getSurgeonTitle = (score: number) => {
    if (score >= 450) return { title: 'LEGENDARY SURGEON', emoji: '👨‍⚕️✨', description: 'Unprecedented surgical excellence' };
    if (score >= 400) return { title: 'MASTER SURGEON', emoji: '🏆', description: 'Elite surgical mastery achieved' };
    if (score >= 350) return { title: 'CHIEF SURGEON', emoji: '👨‍⚕️', description: 'Outstanding surgical leadership' };
    if (score >= 300) return { title: 'EXPERT SURGEON', emoji: '🎯', description: 'Expert-level precision demonstrated' };
    if (score >= 250) return { title: 'PRECISION SURGEON', emoji: '💎', description: 'Exceptional precision and skill' };
    if (score >= 200) return { title: 'PRECISION GURU', emoji: '🔥', description: 'Great precision and focus' };
    if (score >= 150) return { title: 'SKILLED SURGEON', emoji: '⭐', description: 'Solid surgical competency' };
    if (score >= 100) return { title: 'DEVELOPING SURGEON', emoji: '📈', description: 'Good progress in training' };
    return { title: 'SURGICAL TRAINEE', emoji: '🎯', description: 'Continue developing your skills' };
  };

  // Training progression system alignment with 3D reference
  const getTrainingPhase = () => {
    if (level <= 2) return { phase: 'BASIC TRAINING', color: 'from-green-500 to-green-700', description: 'Fundamental Skills' };
    if (level <= 5) return { phase: 'INTERMEDIATE TRAINING', color: 'from-blue-500 to-blue-700', description: 'Skill Building' };
    if (level <= 7) return { phase: 'ADVANCED TRAINING', color: 'from-purple-500 to-purple-700', description: 'Complex Patterns' };
    return { phase: 'EXPERT TRAINING', color: 'from-red-500 to-red-700', description: 'Master Level Skills' };
  };

  const achievement = getSurgeonTitle(levelScore);
  const trainingPhase = getTrainingPhase();
  const currentLevelInfo = SURGICAL_2D_LEVELS[level] || SURGICAL_2D_LEVELS[SURGICAL_2D_LEVELS.length - 1];

  return (
    <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className={`bg-gradient-to-br ${trainingPhase.color} text-white rounded-xl p-4 sm:p-8 text-center shadow-2xl max-w-sm sm:max-w-md mx-2 sm:mx-4 border border-white/20 max-h-[90vh] overflow-y-auto`}>
        <div className="mb-4 sm:mb-6">
          <h2 className="text-xl sm:text-3xl font-bold mb-1 sm:mb-2">{achievement.emoji} {achievement.title}</h2>
          <p className="text-xs sm:text-sm opacity-90 mb-1 sm:mb-2">{achievement.description}</p>
          <div className="bg-white/20 rounded-lg p-2 sm:p-3 mb-2 sm:mb-4">
            <p className="text-xs font-semibold opacity-80">{trainingPhase.phase}</p>
            <p className="text-xs sm:text-sm">{trainingPhase.description}</p>
          </div>
        </div>
        
        <div className="space-y-2 sm:space-y-3 mb-4 sm:mb-6 text-left">
          <div className="flex justify-between items-center bg-white/10 rounded-lg p-2 sm:p-3">
            <span className="font-semibold text-xs sm:text-sm">Level {level + 1}:</span>
            <span className="capitalize text-xs sm:text-sm">{currentLevelInfo.name}</span>
          </div>
          <div className="flex justify-between items-center bg-white/10 rounded-lg p-2 sm:p-3">
            <span className="font-semibold text-xs sm:text-sm">Level Score:</span>
            <span className="text-lg sm:text-xl font-bold">{levelScore}</span>
          </div>
          <div className="flex justify-between items-center bg-white/10 rounded-lg p-2 sm:p-3">
            <span className="font-semibold text-xs sm:text-sm">Total Score:</span>
            <span className="text-lg sm:text-xl font-bold">{score}</span>
          </div>
          {timeBonus > 0 && (
            <div className="flex justify-between items-center bg-white/10 rounded-lg p-2 sm:p-3">
              <span className="font-semibold text-xs sm:text-sm">Performance Bonus:</span>
              <span className="text-xs sm:text-sm">+{timeBonus}s ⭐</span>
            </div>
          )}
          <div className="bg-yellow-400/20 rounded-lg p-2 sm:p-3 border border-yellow-400/30">
            <p className="text-xs font-semibold mb-1 text-yellow-300">Next Level Bonus:</p>
            <p className="text-xs sm:text-sm text-yellow-100">Time carried forward for next level! 🎯</p>
          </div>
          <div className="bg-white/10 rounded-lg p-2 sm:p-3">
            <p className="text-xs font-semibold mb-1">Surgical Application:</p>
            <p className="text-xs sm:text-sm opacity-90">{currentLevelInfo.surgicalContext}</p>
          </div>
        </div>

        <div className="flex gap-2 sm:gap-3 justify-center flex-wrap">
          <button
            onClick={onReplay}
            className="bg-white/20 hover:bg-white/30 px-3 sm:px-4 py-2 sm:py-3 rounded-lg font-semibold transition-colors border border-white/30 text-xs sm:text-sm"
          >
            REPLAY
          </button>
          {!isGameComplete && (
            <button
              onClick={onNext}
              className="bg-green-500 hover:bg-green-600 text-white px-3 sm:px-4 py-2 sm:py-3 rounded-lg font-semibold transition-colors shadow-lg text-xs sm:text-sm border border-green-400"
            >
              PROCEED TO NEXT LEVEL
            </button>
          )}
          {isGameComplete && (
            <button 
              onClick={() => {
                console.log('🏆 Training Complete - Returning to surgical training menu');
                console.log('🔍 onExit function for completion:', onExit);
                try {
                  onExit(); // This will call the exit function to return to surgical training menu
                  console.log('✅ onExit function called successfully for completion');
                } catch (error) {
                  console.error('❌ Error calling onExit for completion:', error);
                }
              }}
              className="bg-yellow-400 hover:bg-yellow-500 text-gray-900 px-3 sm:px-4 py-2 sm:py-3 rounded-lg font-semibold transition-colors shadow-lg text-xs sm:text-sm"
            >
              TRAINING COMPLETE! 🎉
            </button>
          )}
          <button
            onClick={() => {
              console.log('🏠 Return to surgical training menu button clicked from popup');
              console.log('🔍 onExit function:', onExit);
              try {
                onExit(); // This will navigate to /surgical-training page
                console.log('✅ onExit function called successfully');
              } catch (error) {
                console.error('❌ Error calling onExit:', error);
              }
            }}
            className="bg-white/20 hover:bg-white/30 px-3 sm:px-4 py-2 sm:py-3 rounded-lg font-semibold transition-colors border border-white/30 text-xs sm:text-sm"
          >
            RETURN TO MENU
          </button>
        </div>
      </div>
    </div>
  );
}

function SurgicalTrainingPrecision2D() {
  const { precision, tremor, recordMovement } = useSurgicalMetrics();
  const { playClickSound } = useSound();
  const navigate = useNavigate();

  // Enhanced Audio System - Web Audio API for surgical precision training
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);

  // Initialize audio context on first user interaction
  const initAudioContext = useCallback(() => {
    if (!audioContext) {
      try {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioContextClass();
        setAudioContext(ctx);
        setAudioEnabled(true);
        console.log("🔊 2D Audio system initialized");
      } catch(e) {
        console.log("Audio context not available");
        setAudioEnabled(false);
      }
    }
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume().then(() => {
        setAudioEnabled(true);
        console.log("🔊 2D Audio context resumed");
      });
    }
  }, [audioContext]);

  // Enhanced Audio Functions
  const playAudioTone = useCallback((frequency: number, volume: number, duration: number, type: OscillatorType = 'sine') => {
    if (!audioContext || !audioEnabled) return;
    try {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      oscillator.type = type;
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(volume, audioContext.currentTime + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration/1000);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration/1000);
    } catch(e) { 
      console.log("Audio error:", e); 
    }
  }, [audioContext, audioEnabled]);

  const playSuccessSound = useCallback(() => {
    console.log("🎯 SURGICAL PRECISION ACHIEVED!");
    // C major chord for success
    [523.25, 659.25, 783.99].forEach(freq => {
      playAudioTone(freq, 0.3, 800);
    });
  }, [playAudioTone]);

  const playClickAudio = useCallback(() => {
    console.log("🔊 Interface interaction");
    playAudioTone(800, 0.2, 100, 'square');
  }, [playAudioTone]);

  const playWrongSound = useCallback(() => {
    console.log("⚠️ Precision adjustment needed");
    playAudioTone(150, 0.3, 300, 'sawtooth');
  }, [playAudioTone]);

  const playLevelUpSound = useCallback(() => {
    console.log("🏆 Surgical skill advancement!");
    // Ascending notes
    [261.63, 329.63, 392.00, 523.25].forEach((freq, index) => {
      setTimeout(() => {
        playAudioTone(freq, 0.4, 200);
      }, index * 100);
    });
  }, [playAudioTone]);

  const playGameOverSound = useCallback(() => {
    console.log("📋 Training session complete");
    // Descending notes
    [523.25, 392.00, 329.63, 261.63].forEach((freq, index) => {
      setTimeout(() => {
        playAudioTone(freq, 0.3, 400);
      }, index * 150);
    });
  }, [playAudioTone]);

  const playTickSound = useCallback(() => {
    console.log("⏱️ Surgical timer tick");
    playAudioTone(1000, 0.1, 50, 'square');
  }, [playAudioTone]);

  const playLockInSound = useCallback(() => {
    console.log("🔒 BALL LOCKED IN!");
    // Satisfying "click" sound - higher pitch success
    playAudioTone(800, 0.4, 150, 'sine');
    setTimeout(() => playAudioTone(1200, 0.3, 100, 'sine'), 50);
  }, [playAudioTone]);

  const playBackgroundAmbient = useCallback(() => {
    if (!audioEnabled) return;
    console.log("🏥 Surgical training ambient sound activated");
    playAudioTone(220, 0.1, 2000); // Low ambient tone
  }, [audioEnabled, playAudioTone]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const lastFrameTime = useRef<number>(0);
  const gridCanvasRef = useRef<HTMLCanvasElement>(null);
  const ballsRef = useRef<Ball2D[]>([]);
  
  // UNIFIED Game State - single source of truth
  const [currentLevel, setCurrentLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(5); // ✅ UPDATED: Start with 5 seconds instead of 15
  const [gameStatus, setGameStatus] = useState<'starting' | 'playing' | 'completed' | 'failed'>('starting');
  const [timeBonus, setTimeBonus] = useState(0);
  const [displayTimeBonus, setDisplayTimeBonus] = useState(0); // ✅ NEW: For popup display only
  const [showLevelComplete, setShowLevelComplete] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [showHomeDialog, setShowHomeDialog] = useState(false);
  const [balls, setBalls] = useState<Ball2D[]>([]);
  const [draggedBall, setDraggedBall] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [sessionId] = useState(() => `2d_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [levelScore, setLevelScore] = useState(0);
  const [isGameComplete, setIsGameComplete] = useState(false);

  // Development mode initialization
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const isDevMode = urlParams.get('dev') === 'true' || process.env.NODE_ENV === 'development';
    setDevMode(isDevMode);
    
    gameAnalytics.trackEvent('2d_dev_mode_status', {
      sessionId,
      devMode: isDevMode,
      timestamp: new Date().toISOString()
    });
  }, [sessionId]);
  const [physicsEnabled, setPhysicsEnabled] = useState(false);
  const [targetShape, setTargetShape] = useState(SURGICAL_2D_LEVELS[0]);
  const [devMode, setDevMode] = useState(false);
  const [devLevelSelect, setDevLevelSelect] = useState(false);
  
  // NEW: Phase completion tracking with localStorage persistence
  const [phase1Completed, setPhase1Completed] = useState(() => {
    try {
      return localStorage.getItem('surgical2d_phase1_completed') === 'true';
    } catch {
      return false;
    }
  });
  const [phase2Completed, setPhase2Completed] = useState(() => {
    try {
      return localStorage.getItem('surgical2d_phase2_completed') === 'true';
    } catch {
      return false;
    }
  });
  const [selectedPhase, setSelectedPhase] = useState(1);
  
  // NEW: Oscillation and Animation State for Phase 2
  const [oscillationStartTime, setOscillationStartTime] = useState(0);
  const [currentOscillatingPositions, setCurrentOscillatingPositions] = useState<{x: number, y: number}[]>([]);
  
  // NEW: Cutting State for Phase 3
  const [cuttingPath, setCuttingPath] = useState<{x: number, y: number}[]>([]);
  const [isCutting, setIsCutting] = useState(false);
  const [cuttingStarted, setCuttingStarted] = useState(false);
  const [cuttingComplete, setCuttingComplete] = useState(false);

  // Responsive canvas dimensions that adapt to screen size
  const [screenDimensions, setScreenDimensions] = useState({ width: 800, height: 600 });
  
  // Calculate responsive dimensions based on screen size
  const calculateResponsiveDimensions = useCallback(() => {
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    
    // Mobile phone optimization (portrait and landscape)
    if (screenWidth <= 480) {
      return {
        width: Math.min(screenWidth - 20, 360),
        height: Math.min(screenHeight - 200, 480)
      };
    }
    // Tablet optimization
    else if (screenWidth <= 768) {
      return {
        width: Math.min(screenWidth - 40, 600),
        height: Math.min(screenHeight - 180, 500)
      };
    }
    // Desktop optimization - 50% wider
    else {
      return {
        width: Math.min(screenWidth - 100, 1200), // Increased from 800 to 1200 (50% wider)
        height: Math.min(screenHeight - 200, 900)  // Increased proportionally from 600 to 900
      };
    }
  }, []);

  // Update canvas dimensions on resize
  useEffect(() => {
    const updateDimensions = () => {
      const newDimensions = calculateResponsiveDimensions();
      setScreenDimensions(newDimensions);
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    window.addEventListener('orientationchange', updateDimensions);
    
    return () => {
      window.removeEventListener('resize', updateDimensions);
      window.removeEventListener('orientationchange', updateDimensions);
    };
  }, [calculateResponsiveDimensions]);

  const canvasWidth = screenDimensions.width;
  const canvasHeight = screenDimensions.height;
  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;

  // Memoized ball colors for performance
  const ballColors = useMemo(() => [
    '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', 
    '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43'
  ], []);

  // Keep ballsRef in sync with balls state for timer access
  useEffect(() => {
    ballsRef.current = balls;
  }, [balls]);

  // NEW: Oscillation calculation for Phase 2 levels
  const calculateOscillatingPositions = useCallback((currentShape: Shape2DConfig, time: number): {x: number, y: number}[] => {
    if (currentShape.levelType !== 'oscillating' || !currentShape.oscillation) {
      return currentShape.positions.map(pos => ({ x: pos[0], y: pos[1] }));
    }

    const { type, amplitude, frequency, count } = currentShape.oscillation;
    const elapsedTime = (time - oscillationStartTime) / 1000; // Convert to seconds
    
    // Apply scaling factors to keep oscillations within game area
    const scaleX = canvasWidth / 800;
    const scaleY = canvasHeight / 600;
    const minScale = Math.min(scaleX, scaleY) * 0.15; // Match the same scale used for static positioning
    
    // Reduce amplitude based on screen size and add safety margin
    const scaledAmplitude = amplitude * minScale * 0.3; // 70% reduction for better containment
    
    // Slow down frequency for more manageable gameplay (50% reduction)
    const adjustedFrequency = frequency * 0.5;
    
    return currentShape.positions.map((basePos, index) => {
      // Apply the same scaling to base positions as static targets
      const scaledBaseX = centerX + basePos[0] * minScale;
      const scaledBaseY = centerY + basePos[1] * minScale;
      
      let offsetX = 0;
      let offsetY = 0;
      
      switch (type) {
        case 'horizontal': {
          offsetX = scaledAmplitude * Math.sin(elapsedTime * adjustedFrequency * Math.PI * 2 + (index * Math.PI / count));
          break;
        }
          
        case 'vertical': {
          offsetY = scaledAmplitude * Math.sin(elapsedTime * adjustedFrequency * Math.PI * 2 + (index * Math.PI / count));
          break;
        }
          
        case 'circular': {
          const angle = elapsedTime * adjustedFrequency * Math.PI * 2;
          offsetX = scaledAmplitude * Math.cos(angle + (index * Math.PI * 2 / count));
          offsetY = scaledAmplitude * Math.sin(angle + (index * Math.PI * 2 / count));
          break;
        }
          
        case 'wave': {
          const wavePhase = index * Math.PI / 2;
          offsetX = scaledAmplitude * Math.sin(elapsedTime * adjustedFrequency * Math.PI * 2 + wavePhase);
          offsetY = scaledAmplitude * 0.3 * Math.cos(elapsedTime * adjustedFrequency * Math.PI * 4 + wavePhase);
          break;
        }
          
        case 'figure8': {
          const t = elapsedTime * adjustedFrequency * Math.PI;
          offsetX = scaledAmplitude * Math.sin(t);
          offsetY = scaledAmplitude * Math.sin(t) * Math.cos(t);
          break;
        }
          
        case 'chaotic': {
          offsetX = scaledAmplitude * Math.sin(elapsedTime * adjustedFrequency * Math.PI * 2.3 + index) * Math.cos(elapsedTime * adjustedFrequency * Math.PI * 1.7);
          offsetY = scaledAmplitude * Math.cos(elapsedTime * adjustedFrequency * Math.PI * 1.9 + index) * Math.sin(elapsedTime * adjustedFrequency * Math.PI * 2.1);
          break;
        }
          
        case 'mixed': {
          // Combine horizontal and vertical oscillations with different frequencies
          offsetX = scaledAmplitude * Math.sin(elapsedTime * adjustedFrequency * Math.PI * 2 + (index * Math.PI / count));
          offsetY = scaledAmplitude * 0.6 * Math.cos(elapsedTime * adjustedFrequency * Math.PI * 1.5 + (index * Math.PI / count));
          break;
        }
      }
      
      // Calculate final position
      const finalX = scaledBaseX + offsetX;
      const finalY = scaledBaseY + offsetY;
      
      // Apply boundary constraints to keep targets within game area (with margin for target size)
      const margin = 50; // Safety margin from edges
      const constrainedX = Math.max(margin, Math.min(canvasWidth - margin, finalX));
      const constrainedY = Math.max(margin, Math.min(canvasHeight - margin, finalY));
      
      return { x: constrainedX, y: constrainedY };
    });
  }, [oscillationStartTime, canvasWidth, canvasHeight, centerX, centerY]);

  // NEW: Cutting validation for Phase 3 levels
  const validateCuttingPath = useCallback((currentShape: Shape2DConfig, path: {x: number, y: number}[]): { isValid: boolean, completion: number, tremor: number } => {
    if (currentShape.levelType !== 'cutting' || !currentShape.cutting || path.length < 2) {
      return { isValid: false, completion: 0, tremor: 0 };
    }

    const { type, tremor_tolerance } = currentShape.cutting;
    let tremor = 0;
    let completion = 0;
    let isValid = false;

    // Calculate tremor by measuring deviation from ideal path
    for (let i = 1; i < path.length - 1; i++) {
      const prev = path[i - 1];
      const curr = path[i];
      const next = path[i + 1];
      
      // Calculate angle deviation (tremor indicator)
      const angle1 = Math.atan2(curr.y - prev.y, curr.x - prev.x);
      const angle2 = Math.atan2(next.y - curr.y, next.x - curr.x);
      const angleDiff = Math.abs(angle1 - angle2);
      tremor += Math.min(angleDiff, Math.PI * 2 - angleDiff);
    }
    
    tremor = tremor / Math.max(1, path.length - 2);

    switch (type) {
      case 'line': {
        const direction = currentShape.cutting!.direction!;
        const startPoint = path[0];
        const endPoint = path[path.length - 1];
        
        if (direction === 'vertical') {
          const expectedLength = currentShape.cutting!.length || 800;
          const actualLength = Math.abs(endPoint.y - startPoint.y);
          completion = Math.min(1, actualLength / expectedLength);
          
          // Check if line is reasonably straight vertically
          const horizontalDeviation = Math.abs(endPoint.x - startPoint.x);
          isValid = completion > 0.8 && horizontalDeviation < tremor_tolerance * 5 && tremor < tremor_tolerance;
        } else if (direction === 'horizontal') {
          const expectedLength = currentShape.cutting!.length || 800;
          const actualLength = Math.abs(endPoint.x - startPoint.x);
          completion = Math.min(1, actualLength / expectedLength);
          
          // Check if line is reasonably straight horizontally
          const verticalDeviation = Math.abs(endPoint.y - startPoint.y);
          isValid = completion > 0.8 && verticalDeviation < tremor_tolerance * 5 && tremor < tremor_tolerance;
        }
        break;
      }
        
      case 'circle': {
        const radius = currentShape.cutting!.radius || 200;
        const center = [0, 0]; // Assume center at origin
        
        // Calculate how close path points are to perfect circle
        let circleDeviation = 0;
        path.forEach(point => {
          const distance = Math.sqrt((point.x - center[0]) ** 2 + (point.y - center[1]) ** 2);
          circleDeviation += Math.abs(distance - radius);
        });
        circleDeviation /= path.length;
        
        completion = Math.min(1, path.length / 50); // Assume 50 points for full circle
        isValid = completion > 0.7 && circleDeviation < tremor_tolerance * 3 && tremor < tremor_tolerance;
        break;
      }
        
      case 'x_pattern': {
        // Check for two crossing diagonal lines
        completion = Math.min(1, path.length / 60); // Assume 60 points for full X
        isValid = completion > 0.7 && tremor < tremor_tolerance;
        break;
      }
        
      case 'suture_pattern': {
        // Check for zigzag pattern
        completion = Math.min(1, path.length / 40); // Assume 40 points for full pattern
        isValid = completion > 0.7 && tremor < tremor_tolerance;
        break;
      }
    }

    return { isValid, completion, tremor };
  }, []);

  // Enhanced navigation functions
  const handleExitGame = () => {
    setShowExitDialog(true); // Fixed: use direct state setter
    playClickAudio();
    initAudioContext();
    gameAnalytics.trackEvent('2d_exit_game_requested', {
      level: currentLevel,
      score,
      timeRemaining,
      sessionId
    });
  };

  const confirmExitGame = () => {
    playClickAudio();
    gameAnalytics.trackEvent('2d_exit_game_confirmed', {
      level: currentLevel,
      score,
      sessionId
    });
    navigate('/games-quizzes');
  };

  const handleHomeButton = () => {
    setShowHomeDialog(true); // Fixed: use direct state setter
    playClickAudio();
    initAudioContext();
    gameAnalytics.trackEvent('2d_home_button_requested', {
      level: currentLevel,
      score,
      sessionId
    });
  };

  const confirmHomeNavigation = () => {
    playClickAudio();
    gameAnalytics.trackEvent('2d_home_navigation_confirmed', {
      level: currentLevel,
      score,
      sessionId
    });
    // Reset game to starting screen (RETURN TO MENU inside 2D Surgical Training game)
    setGameStatus('starting');
    setCurrentLevel(0);
    setScore(0);
    setLevelScore(0);
    setTimeBonus(0);
    setDisplayTimeBonus(0); // ✅ Reset display bonus too
    setIsGameComplete(false);
    setShowLevelComplete(false);
    setShowHomeDialog(false);
    setBalls([]);
    setPhysicsEnabled(false);
    setSelectedPhase(1); // Reset to Phase 1 selection
    console.log('🏠 Returned to 2D Surgical Training game starting screen');
  };

  const cancelExitGame = () => {
    setShowExitDialog(false); // Fixed: use direct state setter
    playClickAudio();
    gameAnalytics.trackEvent('2d_exit_game_cancelled', { sessionId });
  };

  const cancelHomeNavigation = () => {
    setShowHomeDialog(false); // Fixed: use direct state setter
    playClickAudio();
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

  // Initialize balls for current level with drop-in animation like 3D mode
  const initializeBalls = useCallback((levelIndex?: number) => {
    const levelToLoad = levelIndex !== undefined ? levelIndex : currentLevel;
    const currentShape = SURGICAL_2D_LEVELS[levelToLoad];
    setTargetShape(currentShape);
    
    // Phase 3 (Cutting) levels don't have balls
    if (currentShape.levelType === 'cutting') {
      setBalls([]);
      setPhysicsEnabled(false);
      setCuttingPath([]);
      setIsCutting(false);
      setCuttingStarted(false);
      setCuttingComplete(false);
      return;
    }
    
    // Phase 2 (Oscillating) levels need to start oscillation timer
    if (currentShape.levelType === 'oscillating') {
      setOscillationStartTime(Date.now());
      setCurrentOscillatingPositions(currentShape.positions.map(pos => ({ x: pos[0], y: pos[1] })));
    }
    
    // Scale positions based on canvas size with progressive sizing based on difficulty
    const scaleX = canvasWidth / 800; // Original canvas width
    const scaleY = canvasHeight / 600; // Original canvas height
    const minScale = Math.min(scaleX, scaleY) * 0.15; // Increased by 200% (0.05 * 3 = 0.15) for much wider spacing
    
    // MOBILE POSITIONING FIX: Move targets lower by 40% for mobile devices
    const isMobile = window.innerWidth <= 768;
    const mobileVerticalOffset = isMobile ? canvasHeight * 0.2 : 0; // Move down 20% of canvas height for mobile
    
    const newBalls: Ball2D[] = currentShape.positions.map((targetPos, index) => {
      // Calculate target position first with mobile adjustment
      const targetX = centerX + targetPos[0] * minScale;
      const targetY = centerY + targetPos[1] * minScale + mobileVerticalOffset;
      
      // Balls start above their target positions and drop in
      const dropStartX = targetX + (Math.random() - 0.5) * 100; // Random offset around target area
      const dropStartY = -50 - (index * 20); // Staggered vertical start positions
      
      // Ensure drop position is within canvas bounds
      const clampedDropX = Math.max(50, Math.min(canvasWidth - 50, dropStartX));
      
      return {
        id: index,
        x: clampedDropX,
        y: dropStartY,
        targetX: targetX,
        targetY: targetY,
        isPlaced: false,
        isLockedIn: false, // NEW: Start unlocked
        isDragging: false,
        dropVelocity: 1 + Math.random() * 2, // Initial drop velocity
        bounceCount: 1, // Reduced to single bounce only
        isDropping: true // Start in dropping state
      };
    });
    
    setBalls(newBalls);
    setPhysicsEnabled(true); // Enable physics for initial drop animation
  }, [currentLevel, centerX, centerY, canvasWidth, canvasHeight]);

  // Load level with ball drop-in delay like 3D mode
  const loadLevel = useCallback((levelIndex?: number) => {
    const levelToLoad = levelIndex !== undefined ? levelIndex : currentLevel;
    const currentShape = SURGICAL_2D_LEVELS[levelToLoad];
    const baseTime = currentShape.time;
    const totalTime = Math.max(baseTime, baseTime + timeBonus);
    
    // Track dev mode level loading
    gameAnalytics.trackEvent('2d_level_loaded', {
      sessionId,
      level: levelToLoad,
      levelName: currentShape.name,
      difficulty: currentShape.difficulty,
      levelType: currentShape.levelType,
      phase: currentShape.phase,
      timestamp: new Date().toISOString(),
      devMode
    });
    
    console.log(`🏁 Loading level ${levelToLoad + 1}: ${currentShape.name}`);
    console.log(`⏰ Time calculation: Base ${baseTime}s + Bonus ${timeBonus}s = Total ${totalTime}s`);
    
    // LEVEL SKIP FIX: Clear balls immediately to prevent stale completion checks
    setBalls([]);
    setPhysicsEnabled(false);
    
    setTimeRemaining(totalTime);
    setGameStatus('playing');
    // ✅ FIXED: Don't reset timeBonus - preserve it for next level carryover
    // setTimeBonus(0); // REMOVED - this was preventing time bonus carryover
    
    // Add a small delay before starting the drop-in animation
    setTimeout(() => {
      console.log('🎾 Initializing balls for level:', levelToLoad + 1);
      initializeBalls(levelToLoad);
    }, 300);
  }, [currentLevel, timeBonus, initializeBalls]);

  // NEW: Oscillation animation effect for Phase 2
  useEffect(() => {
    if (targetShape.levelType !== 'oscillating' || gameStatus !== 'playing') return;

    const animateOscillation = () => {
      const currentTime = Date.now();
      const newPositions = calculateOscillatingPositions(targetShape, currentTime);
      setCurrentOscillatingPositions(newPositions);
    };

    const oscillationInterval = setInterval(animateOscillation, 16); // ~60fps
    return () => clearInterval(oscillationInterval);
  }, [targetShape, gameStatus, calculateOscillatingPositions]);

  // Timer effect with audio feedback - Check completion before failing
  useEffect(() => {
    if (gameStatus === 'playing' && timeRemaining > 0) {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => prev - 1);
        // Play tick sound for last 5 seconds
        if (timeRemaining <= 5) {
          playTickSound();
        }
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0 && gameStatus === 'playing') {
      // CRITICAL FIX: Check if all balls are locked in before marking as failed
      const currentBalls = ballsRef.current;
      const allLockedIn = currentBalls.length > 0 && currentBalls.every(b => b.isLockedIn);
      const lockedCount = currentBalls.filter(b => b.isLockedIn).length;
      const totalRequired = targetShape.balls;
      
      console.log('⏰ TIME UP - Checking lock-in completion before failing:', {
        allLockedIn,
        lockedCount,
        totalRequired,
        ballsLength: currentBalls.length
      });
      
      if (allLockedIn && lockedCount === totalRequired) {
        console.log('🎉 LAST SECOND LOCK-IN COMPLETION! All balls locked just as time ran out!');
        // Don't set to failed - let the completion check handle this
        // The completion useEffect will trigger and handle the success
      } else {
        console.log('❌ Time up and not all balls locked in - game failed');
        setGameStatus('failed');
        playWrongSound();
      }
    }
  }, [timeRemaining, gameStatus, playTickSound, playWrongSound, targetShape.balls]);

  // Physics engine effect - separate from rendering
  useEffect(() => {
    if (!physicsEnabled) return;

    const physicsInterval = setInterval(() => {
      setBalls(prevBalls => prevBalls.map(ball => {
        // COMPLETELY SKIP physics for locked-in balls - they are permanently fixed!
        if (ball.isLockedIn) {
          return {
            ...ball,
            isDropping: false,
            dropVelocity: 0,
            bounceCount: 0,
            isDragging: false // Locked balls cannot be dragged
          };
        }
        
        // Skip physics for balls that are not dropping
        if (!ball.isDropping) return ball;
        
        // Physics calculations for unplaced, dropping balls only
        const scaleX = canvasWidth / 800;
        const scaleY = canvasHeight / 600;
        const minScale = Math.min(scaleX, scaleY);
        const radius = Math.max(6, 11 * minScale);

        let newY = ball.y + ball.dropVelocity;
        let newVelocity = ball.dropVelocity + 0.8; // Gravity
        let newBounceCount = ball.bounceCount;
        let newIsDropping: boolean = ball.isDropping;
        
        // For initial drop animation, balls should settle near their target positions
        const targetAreaY = ball.targetY + 50; // Allow some offset from exact target
        
        // MOBILE PHYSICS FIX: Lower bounce floor by 40% for mobile devices to match ring positioning
        const isMobile = window.innerWidth <= 768;
        const mobileFloorAdjustment = isMobile ? canvasHeight * 0.2 : 0; // Match the 20% offset used for rings
        const adjustedCanvasHeight = canvasHeight - mobileFloorAdjustment;
        
        // Collision with bottom or target area (using adjusted floor for mobile)
        const collisionY = Math.min(adjustedCanvasHeight - radius - 10, targetAreaY);
        
        if (newY >= collisionY) {
          newY = collisionY;
          if (newBounceCount > 0) {
            newVelocity = -newVelocity * 0.54; // Reduced from 0.6 to 0.54 (10% reduction in bounce height)
            newBounceCount--;
            // Only play wrong sound for misplaced balls, not initial drops
            if (newBounceCount === 0 && ball.y > ball.targetY + 100) {
              playWrongSound();
            }
          } else {
            newVelocity = 0;
            newIsDropping = false;
          }
        }

        // Stop bouncing after reaching low velocity
        if (newBounceCount <= 0 && Math.abs(newVelocity) < 2) {
          newIsDropping = false;
          newVelocity = 0;
        }
        
        return {
          ...ball,
          y: newY,
          dropVelocity: newVelocity,
          bounceCount: newBounceCount,
          isDropping: newIsDropping
        };
      }));
    }, 16); // ~60fps physics tick

    return () => clearInterval(physicsInterval);
  }, [physicsEnabled, canvasHeight, canvasWidth, playWrongSound]);

  // Disable physics only when all balls are either locked-in OR have finished dropping
  useEffect(() => {
    const unlockedBalls = balls.filter(b => !b.isLockedIn);
    const activePhysics = unlockedBalls.some(b => b.isDropping);
    
    // Only disable physics if:
    // 1. No unlocked balls are currently dropping, AND
    // 2. We have some unlocked balls that have settled (not all balls are locked yet)
    if (physicsEnabled && !activePhysics && unlockedBalls.length > 0) {
      // Give a small delay to ensure all physics settle
      setTimeout(() => {
        setBalls(prevBalls => {
          const stillHasActivePhysics = prevBalls.some(b => b.isDropping && !b.isLockedIn);
          if (!stillHasActivePhysics) {
            setPhysicsEnabled(false);
          }
          return prevBalls;
        });
      }, 100);
    }
    
    // If all balls are locked in, definitely disable physics
    if (physicsEnabled && balls.length > 0 && balls.every(b => b.isLockedIn)) {
      setPhysicsEnabled(false);
    }
  }, [balls, physicsEnabled]);

  // ENHANCED completion check with immediate response and better congratulatory system
  useEffect(() => {
    console.log('🔍 COMPLETION CHECK TRIGGERED:', {
      gameStatus,
      ballsLength: balls.length,
      targetBalls: targetShape.balls,
      showLevelComplete,
      timeRemaining,
      currentLevel,
      levelType: targetShape.levelType,
      phase: targetShape.phase
    });

    // Phase 3 (Cutting) completion check
    if (gameStatus === 'playing' && targetShape.levelType === 'cutting' && cuttingComplete) {
      const validation = validateCuttingPath(targetShape, cuttingPath);
      
      if (validation.isValid && !showLevelComplete) {
        console.log('🎉 CUTTING LEVEL COMPLETED! Perfect scalpel precision achieved!');
        
        // Calculate cutting performance metrics
        const timeRemainingSecs = Math.max(0, timeRemaining);
        const timeBonusEarned = Math.floor(timeRemainingSecs / 2);
        const levelBonus = 300 + (currentLevel * 50); // Higher bonus for cutting levels
        const precisionBonus = Math.floor((1 - validation.tremor) * 100);
        const completionBonus = Math.floor(validation.completion * 50);
        
        // Set completion state immediately
        setShowLevelComplete(true);
        setGameStatus('completed');
        setTimeBonus(timeRemainingSecs); // Carry forward remaining time
        setDisplayTimeBonus(timeBonusEarned);
        setLevelScore(prev => prev + levelBonus + precisionBonus + completionBonus);
        setScore(prev => prev + levelBonus + precisionBonus + completionBonus);
        
        playSuccessSound();
        setTimeout(() => playLevelUpSound(), 300);
        
        if (currentLevel >= SURGICAL_2D_LEVELS.length - 1) {
          setIsGameComplete(true);
          setPhase2Completed(true); // Phase 3 complete
          try {
            localStorage.setItem('surgical2d_phase2_completed', 'true');
          } catch (e) {
            console.log('Failed to save final phase completion');
          }
          setTimeout(() => playGameOverSound(), 600);
        } else {
          // Check for phase completions in cutting levels too
          const nextLevel = currentLevel + 1;
          const currentPhase = targetShape.phase;
          const nextShape = SURGICAL_2D_LEVELS[nextLevel];
          
          if (nextShape && nextShape.phase !== currentPhase && currentPhase === 2) {
            console.log('🎉 Phase 2 Complete! Unlocking Phase 3...');
            setPhase2Completed(true);
            try {
              localStorage.setItem('surgical2d_phase2_completed', 'true');
            } catch (e) {
              console.log('Failed to save phase 2 completion');
            }
          }
        }
        
        return;
      }
    }

    // LEVEL SKIP FIX: Prevent completion check during level transitions
    // Only run completion check if we have the correct number of balls for current level
    if (gameStatus === 'playing' && balls.length > 0 && balls.length === targetShape.balls) {
      const allLockedIn = balls.every(b => b.isLockedIn);
      const lockedCount = balls.filter(b => b.isLockedIn).length;
      const totalRequired = targetShape.balls;
      
      console.log(`� LOCK-IN CHECK - Locked: ${lockedCount}/${totalRequired}, All Locked: ${allLockedIn}`);
      console.log('� BALL LOCK STATES:', balls.map((b, i) => ({ 
        id: i, 
        isLockedIn: b.isLockedIn,
        isPlaced: b.isPlaced,
        x: b.x.toFixed(1), 
        y: b.y.toFixed(1),
        targetX: b.targetX.toFixed(1),
        targetY: b.targetY.toFixed(1)
      })));
      
      if (allLockedIn && lockedCount === totalRequired && !showLevelComplete) {
        console.log('🎉🎉🎉 LEVEL COMPLETED! All balls LOCKED IN - Triggering congratulatory sequence');
        
        // Calculate surgical performance metrics like the HTML version
        const timeRemainingSecs = Math.max(0, timeRemaining); // Handle 0 time gracefully
        const timeBonusEarned = Math.floor(timeRemainingSecs / 2);
        const levelBonus = 200 + (currentLevel * 50);
        const perfectPlacementBonus = balls.length > 5 ? 100 : 50; // Extra bonus for complex shapes
        const lastSecondBonus = timeRemaining === 0 ? 50 : 0; // Bonus for last-second completion
        const lockInBonus = 25; // Extra bonus for successful lock-in mechanism
        
        // Phase 2 oscillation bonus - extra points for moving targets
        const oscillationBonus = targetShape.levelType === 'oscillating' ? 150 : 0;
        
        // ✅ FIXED: Carry forward remaining time to next level + any bonus time earned
        const timeCarryover = timeRemainingSecs; // Carry forward the actual remaining time
        const popupBonusDisplay = timeBonusEarned + lastSecondBonus + lockInBonus + oscillationBonus; // For display only
        
        // Set completion state immediately
        console.log('🚀 SETTING COMPLETION STATES...');
        console.log(`⏰ Time carryover for next level: ${timeCarryover}s (remaining time)`);
        console.log(`🏆 Popup bonus display: ${popupBonusDisplay}s (includes performance bonuses)`);
        setShowLevelComplete(true);
        setGameStatus('completed'); // Override any 'failed' status
        
        // ✅ FIXED: Separate time bonus (for next level) from display bonus (for popup)
        setTimeBonus(timeCarryover); // Actual time to carry to next level
        setDisplayTimeBonus(popupBonusDisplay); // Performance bonus for popup display
        setLevelScore(prev => prev + levelBonus + perfectPlacementBonus + lastSecondBonus + lockInBonus + oscillationBonus);
        setScore(prev => prev + levelBonus + perfectPlacementBonus + lastSecondBonus + lockInBonus + oscillationBonus);
        
        // Check if game is complete or phase is complete
        if (currentLevel >= SURGICAL_2D_LEVELS.length - 1) {
          console.log('🏆 GAME COMPLETE! Setting final completion state...');
          setIsGameComplete(true);
          setPhase2Completed(true); // Phase 3 complete means all phases done
          try {
            localStorage.setItem('surgical2d_phase2_completed', 'true');
          } catch (e) {
            console.log('Failed to save final phase completion');
          }
          setTimeout(() => {
            console.log('🔊 Playing game over sound...');
            playGameOverSound();
          }, 600);
        } else {
          const nextLevel = currentLevel + 1;
          const currentPhase = targetShape.phase;
          const nextShape = SURGICAL_2D_LEVELS[nextLevel];
          
          // If we're moving from one phase to another, mark the current phase as complete
          if (nextShape && nextShape.phase !== currentPhase) {
            if (currentPhase === 1) {
              console.log('🎉 Phase 1 Complete! Unlocking Phase 2...');
              setPhase1Completed(true);
              try {
                localStorage.setItem('surgical2d_phase1_completed', 'true');
              } catch (e) {
                console.log('Failed to save phase 1 completion');
              }
            } else if (currentPhase === 2) {
              console.log('🎉 Phase 2 Complete! Unlocking Phase 3...');
              setPhase2Completed(true);
              try {
                localStorage.setItem('surgical2d_phase2_completed', 'true');
              } catch (e) {
                console.log('Failed to save phase 2 completion');
              }
            }
          }
          
          setTimeout(() => {
            console.log('🔊 Playing level up sound...');
            playLevelUpSound();
          }, 300);
        }
        
        // Track completion analytics
        gameAnalytics.trackEvent('2d_level_completed_lockin', {
          level: currentLevel,
          phase: targetShape.phase,
          levelType: targetShape.levelType,
          score: levelScore + levelBonus + perfectPlacementBonus + lastSecondBonus + lockInBonus + oscillationBonus,
          timeRemaining: timeRemainingSecs,
          timeBonusEarned: timeBonusEarned + lastSecondBonus + lockInBonus + oscillationBonus,
          perfectPlacementBonus,
          lastSecondBonus,
          lockInBonus,
          oscillationBonus,
          totalBalls: totalRequired,
          sessionId
        });
        
        console.log('✅✅✅ CONGRATULATORY SEQUENCE COMPLETE - Popup should be visible');
      } else {
        console.log('❌ COMPLETION CONDITIONS NOT MET:', {
          allLockedIn,
          lockedCount,
          totalRequired,
          showLevelComplete,
          reasonFailed: !allLockedIn ? 'Not all balls locked in' : 
                       lockedCount !== totalRequired ? 'Lock count mismatch' : 
                       showLevelComplete ? 'Already showing popup' : 'Unknown'
        });
      }
    } else {
      console.log('❌ COMPLETION CHECK SKIPPED:', {
        reason: gameStatus !== 'playing' ? 'Game not playing' : 
                balls.length === 0 ? 'No balls present' :
                balls.length !== targetShape.balls ? `Ball count mismatch: ${balls.length} !== ${targetShape.balls}` : 'Unknown',
        gameStatus,
        ballsLength: balls.length,
        targetBalls: targetShape.balls,
        timeRemaining
      });
    }
  }, [balls, gameStatus, targetShape, showLevelComplete, timeRemaining, currentLevel, playLevelUpSound, playGameOverSound, playSuccessSound, initAudioContext, levelScore, sessionId, cuttingComplete, cuttingPath, validateCuttingPath]);

  // Clean draw function (no state updates) - only for rendering
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    
    // Background gradient
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.max(canvasWidth, canvasHeight) * 0.6);
    gradient.addColorStop(0, '#1e3a8a');
    gradient.addColorStop(1, '#0f172a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    if (gameStatus === 'playing') {
      // Scale factors for responsive targets with progressive difficulty-based sizing
      const scaleX = canvasWidth / 800;
      const scaleY = canvasHeight / 600;
      const minScale = Math.min(scaleX, scaleY) * 0.15; // Increased by 200% for much wider spacing between rings
      
      // MOBILE POSITIONING FIX: Move targets lower by 40% for mobile devices
      const isMobile = window.innerWidth <= 768;
      const mobileVerticalOffset = isMobile ? canvasHeight * 0.2 : 0; // Move down 20% of canvas height for mobile
      
      // Progressive ring sizing based on difficulty (40% larger base, then reduced for higher difficulty)
      const difficultyMultipliers = {
        basic: 1.4,      // 40% larger for basic training
        intermediate: 1.2, // 20% larger for intermediate
        advanced: 1.0,    // Standard size for advanced
        expert: 0.8      // 20% smaller for expert challenge
      };
      
      const baseDiameter = 21; // Increased from 15 (40% larger)
      const difficultyMultiplier = difficultyMultipliers[targetShape.difficulty as keyof typeof difficultyMultipliers] || 1.0;
      const targetRadius = Math.max(10, baseDiameter * minScale * difficultyMultiplier);
      const centerDotRadius = Math.max(4, 7 * minScale * difficultyMultiplier); // Proportionally larger center dot
      
      // Draw target positions with Phase 2 oscillation support
      if (targetShape.levelType === 'oscillating' && currentOscillatingPositions.length > 0) {
        // Phase 2: Draw oscillating targets
        currentOscillatingPositions.forEach((pos, index) => {
          const targetX = pos.x;
          const targetY = pos.y;
          
          // Check if any locked ball is close to this target
          const isOccupied = balls.some(ball => 
            ball.isLockedIn && 
            Math.sqrt((ball.x - targetX) ** 2 + (ball.y - targetY) ** 2) < 40
          );
          
          // Oscillating target visual effects
          const color = isOccupied ? '#4CAF50' : '#FF6B6B'; // Red for moving targets
          
          // Motion trail effect
          ctx.beginPath();
          ctx.arc(targetX, targetY, targetRadius * 1.3, 0, 2 * Math.PI);
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1, 2 * minScale);
          ctx.globalAlpha = 0.3;
          ctx.stroke();
          ctx.globalAlpha = 1;
          
          // Main oscillating ring
          ctx.beginPath();
          ctx.arc(targetX, targetY, targetRadius, 0, 2 * Math.PI);
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(2, 3 * minScale);
          ctx.stroke();
          
          // Moving center dot
          ctx.beginPath();
          ctx.arc(targetX, targetY, centerDotRadius, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
          
          // Oscillation indicator
          if (!isOccupied) {
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.6;
            ctx.beginPath();
            ctx.arc(targetX, targetY, targetRadius * 0.5, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          
          // Lock indicator for occupied targets
          if (isOccupied) {
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 3;
            ctx.globalAlpha = 0.8;
            ctx.beginPath();
            ctx.arc(targetX, targetY, targetRadius * 1.2, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.globalAlpha = 1;
            
            ctx.fillStyle = '#FFD700';
            ctx.font = `${Math.max(12, 16 * minScale)}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillText('🔒', targetX, targetY + 4);
          }
        });
      } else if (targetShape.levelType === 'cutting') {
        // Phase 3: Draw cutting interface
        if (targetShape.cutting) {
          const cutting = targetShape.cutting;
          
          // Draw cutting guide
          ctx.strokeStyle = '#FFD700';
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.6;
          ctx.setLineDash([10, 5]);
          
          ctx.beginPath();
          if (cutting.type === 'line') {
            if (cutting.direction === 'vertical') {
              ctx.moveTo(centerX, centerY - cutting.length / 2);
              ctx.lineTo(centerX, centerY + cutting.length / 2);
            } else if (cutting.direction === 'horizontal') {
              ctx.moveTo(centerX - cutting.length / 2, centerY);
              ctx.lineTo(centerX + cutting.length / 2, centerY);
            }
          } else if (cutting.type === 'x_pattern') {
            // Draw X pattern
            const halfLength = cutting.length / 2;
            ctx.moveTo(centerX - halfLength, centerY - halfLength);
            ctx.lineTo(centerX + halfLength, centerY + halfLength);
            ctx.moveTo(centerX + halfLength, centerY - halfLength);
            ctx.lineTo(centerX - halfLength, centerY + halfLength);
          } else if (cutting.type === 'circle') {
            ctx.arc(centerX, centerY, cutting.radius || 50, 0, 2 * Math.PI);
          } else if (cutting.type === 'suture_pattern') {
            // Draw suture pattern
            const points = 6;
            for (let i = 0; i < points; i++) {
              const y = centerY - cutting.length / 2 + (i * cutting.length) / (points - 1);
              const offset = (i % 2) * 20 - 10;
              if (i === 0) {
                ctx.moveTo(centerX + offset, y);
              } else {
                ctx.lineTo(centerX + offset, y);
              }
            }
          }
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
          
          // Draw cutting path
          if (cuttingPath.length > 1) {
            ctx.strokeStyle = isCutting ? '#4CAF50' : '#FFD700';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(cuttingPath[0].x, cuttingPath[0].y);
            for (let i = 1; i < cuttingPath.length; i++) {
              ctx.lineTo(cuttingPath[i].x, cuttingPath[i].y);
            }
            ctx.stroke();
          }
          
          // Draw cutting instructions
          ctx.fillStyle = '#ffffff';
          ctx.font = `${Math.max(16, 20 * minScale)}px Arial`;
          ctx.textAlign = 'center';
          const instructions = `Cut ${cutting.type.replace('_', ' ')} ${cutting.direction || ''} with scalpel`.trim();
          ctx.fillText(instructions, centerX, centerY - 150);
        }
      } else {
        // Phase 1: Draw static targets
        targetShape.positions.forEach((pos, index) => {
        const targetX = centerX + pos[0] * minScale;
        const targetY = centerY + pos[1] * minScale + mobileVerticalOffset; // Apply mobile offset
        
        // Check if any locked ball is close to this target (proximity-based occupation check)
        const isOccupied = balls.some(ball => 
          ball.isLockedIn && 
          Math.sqrt((ball.x - targetX) ** 2 + (ball.y - targetY) ** 2) < 40 // Slightly larger than lock-in threshold
        );
        
        // Target ring with difficulty-based colors
        const difficultyColors = {
          basic: '#4CAF50',
          intermediate: '#FF9800', 
          advanced: '#E91E63',
          expert: '#9C27B0'
        };
        
        const color = isOccupied ? '#4CAF50' : difficultyColors[targetShape.difficulty as keyof typeof difficultyColors];
        
        // Outer ring with enhanced spacing
        ctx.beginPath();
        ctx.arc(targetX, targetY, targetRadius, 0, 2 * Math.PI);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, 3 * minScale); // Responsive line width
        ctx.stroke();
        
        // Middle ring for better precision guidance
        ctx.beginPath();
        ctx.arc(targetX, targetY, targetRadius * 0.7, 0, 2 * Math.PI);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, 2 * minScale);
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
        
        // Inner ring for precision
        ctx.beginPath();
        ctx.arc(targetX, targetY, targetRadius * 0.4, 0, 2 * Math.PI);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, 2 * minScale);
        ctx.globalAlpha = 0.3;
        ctx.stroke();
        ctx.globalAlpha = 1;
        
        // Target center with responsive sizing
        ctx.beginPath();
        ctx.arc(targetX, targetY, centerDotRadius, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
        
        // Lock-in indicator for occupied targets
        if (isOccupied) {
          ctx.strokeStyle = '#FFD700';
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.arc(targetX, targetY, targetRadius * 1.2, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.globalAlpha = 1;
          
          // Lock icon in center
          ctx.fillStyle = '#FFD700';
          ctx.font = `${Math.max(12, 16 * minScale)}px Arial`;
          ctx.textAlign = 'center';
          ctx.fillText('🔒', targetX, targetY + 4);
        }
        
        // Magnetic field effect for expert levels
        if (targetShape.difficulty === 'expert' && !isOccupied) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.2;
          ctx.beginPath();
          ctx.arc(targetX, targetY, targetRadius * 1.4, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        
        // Level number for complex shapes
        if (targetShape.balls > 5) {
          ctx.fillStyle = '#FFD700';
          ctx.font = `${Math.max(10, 12 * minScale)}px Arial`;
          ctx.textAlign = 'center';
          ctx.fillText(`${index + 1}`, targetX, targetY - targetRadius - 10);
        }
      });
      }

      // Draw balls with responsive scaling and physics (40% larger than before)
      const ballRadius = Math.max(6, 11 * minScale); // Increased from 8 to 11 (37.5% larger)
      const dragRadius = Math.max(8, 14 * minScale); // Increased from 10 to 14 (40% larger)
      
      balls.forEach((ball, index) => {
        const radius = ball.isDragging ? dragRadius : ballRadius;
        
        // Shadow effect
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.arc(ball.x + 3, ball.y + 3, radius, 0, 2 * Math.PI);
        ctx.fill();
        
        // Main ball with gradient
        const ballColor = ball.isLockedIn ? '#4CAF50' : ball.isPlaced ? '#81C784' : ballColors[index % ballColors.length];
        const gradient = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 0, ball.x, ball.y, radius);
        gradient.addColorStop(0, ballColor);
        gradient.addColorStop(1, ball.isLockedIn ? '#2d7d32' : ball.isPlaced ? '#4CAF50' : ballColors[index % ballColors.length]);
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, radius, 0, 2 * Math.PI);
        ctx.fill();
        
        // Ball highlight
        if (ball.isDragging) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(2, 3 * minScale);
          ctx.stroke();
        }
        
        // Lock-in visual effects
        if (ball.isLockedIn) {
          // Golden locked-in glow
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, radius * 1.8, 0, 2 * Math.PI);
          ctx.strokeStyle = '#FFD700';
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.6;
          ctx.stroke();
          ctx.globalAlpha = 1;
          
          // Lock icon on ball
          ctx.fillStyle = '#FFD700';
          ctx.font = `${Math.max(8, 10 * minScale)}px Arial`;
          ctx.textAlign = 'center';
          ctx.fillText('🔒', ball.x, ball.y + 3);
        }
        // Precision glow for placed but not locked balls
        else if (ball.isPlaced) {
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, radius * 1.5, 0, 2 * Math.PI);
          ctx.strokeStyle = '#81C784';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.4;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        
        // Bouncing visual effect
        if (ball.isDropping && ball.bounceCount > 0) {
          ctx.strokeStyle = '#FFD700';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.6;
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, radius + 8, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        
        // Ball number for identification in complex levels
        if (targetShape.balls > 5) {
          ctx.fillStyle = '#ffffff';
          ctx.font = `${Math.max(8, 10 * minScale)}px Arial`;
          ctx.textAlign = 'center';
          ctx.fillText(`${index + 1}`, ball.x, ball.y + 3);
        }
      });
    }
  }, [balls, targetShape, gameStatus, centerX, centerY, canvasWidth, canvasHeight, ballColors, currentOscillatingPositions, cuttingPath, isCutting]);

  // Animation loop (only for rendering) - no state updates
  useEffect(() => {
    const animate = () => {
      draw();
      animationRef.current = requestAnimationFrame(animate);
    };
    animationRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [draw]);

  // Mouse/Touch event handlers with improved responsive support
  const getEventPos = (event: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in event ? event.touches[0]?.clientX : event.clientX;
    const clientY = 'touches' in event ? event.touches[0]?.clientY : event.clientY;
    
    if (!clientX || !clientY) return { x: 0, y: 0 };
    
    // Account for canvas scaling in responsive mode - simplified calculation for better performance
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const handlePointerDown = (event: React.MouseEvent | React.TouchEvent) => {
    if (gameStatus !== 'playing') return;
    
    // Initialize audio context on first interaction
    initAudioContext();
    
    // Prevent all default behaviors and stop propagation for maximum responsiveness
    event.preventDefault();
    event.stopPropagation();
    
    const pos = getEventPos(event);
    
    // Phase 3: Handle cutting interactions
    if (targetShape.levelType === 'cutting') {
      setCuttingPath([pos]);
      setIsCutting(true);
      setCuttingStarted(true);
      return;
    }
    
    // Calculate responsive ball radius for hit detection (40% larger)
    const scaleX = canvasWidth / 800;
    const scaleY = canvasHeight / 600;
    const minScale = Math.min(scaleX, scaleY);
    const ballRadius = Math.max(6, 11 * minScale); // 40% larger balls
    
    // ENHANCED MOBILE RESPONSIVENESS: Even larger hit area for mobile devices
    const isMobile = 'touches' in event || window.innerWidth <= 768;
    const baseHitRadius = ballRadius + (isMobile ? 30 : 16); // Even larger hit area for mobile
    const hitRadius = isMobile ? Math.max(baseHitRadius, 40) : baseHitRadius; // Minimum 40px for mobile
    
    console.log(`🔍 Touch detection - Mobile: ${isMobile}, Hit radius: ${hitRadius}, Ball radius: ${ballRadius}`);
    
    // Find clicked ball (check from top to bottom for better UX)
    for (let i = balls.length - 1; i >= 0; i--) {
      const ball = balls[i];
      const distance = Math.sqrt((pos.x - ball.x) ** 2 + (pos.y - ball.y) ** 2);
      
      console.log(`🎯 Ball ${i} check - Distance: ${distance.toFixed(1)}, Hit radius: ${hitRadius.toFixed(1)}, Locked: ${ball.isLockedIn}`);
      
      if (distance < hitRadius && !ball.isLockedIn) { // Locked-in balls cannot be dragged
        console.log(`✅ Ball ${i} selected for dragging`);
        setDraggedBall(i);
        setDragOffset({
          x: pos.x - ball.x,
          y: pos.y - ball.y
        });
        setBalls(prev => prev.map((b, idx) => 
          idx === i ? { 
            ...b, 
            isDragging: true, 
            isDropping: false, 
            dropVelocity: 0, 
            bounceCount: 0 
          } : b
        ));
        
        // Play audio feedback for successful grab
        playClickAudio();
        break;
      }
    }
  };

  const handlePointerMove = (event: React.MouseEvent | React.TouchEvent) => {
    if (gameStatus !== 'playing') return;
    
    // Prevent all default behaviors for maximum responsiveness
    event.preventDefault();
    event.stopPropagation();
    
    const pos = getEventPos(event);
    
    // Phase 3: Handle cutting movement
    if (targetShape.levelType === 'cutting' && isCutting) {
      setCuttingPath(prev => [...prev, pos]);
      return;
    }
    
    if (draggedBall === null) return;
    
    recordMovement([pos.x, pos.y, 0]);
    
    // ENHANCED MOBILE RESPONSIVENESS: Instant positioning for mobile, no smoothing delays
    const isMobile = 'touches' in event || window.innerWidth <= 768;
    
    setBalls(prev => prev.map((ball, index) => {
      if (index === draggedBall) {
        const newX = pos.x - dragOffset.x;
        const newY = pos.y - dragOffset.y;
        
        // For mobile: completely direct positioning with no interpolation or smoothing
        // For desktop: minimal smoothing for stability
        const finalX = isMobile ? newX : ball.x + (newX - ball.x) * 0.95;
        const finalY = isMobile ? newY : ball.y + (newY - ball.y) * 0.95;
        
        return {
          ...ball,
          x: finalX,
          y: finalY,
          isDropping: false
        };
      }
      return ball;
    }));
  };

  const handlePointerUp = () => {
    // Phase 3: Handle cutting completion
    if (targetShape.levelType === 'cutting' && isCutting) {
      setIsCutting(false);
      
      // Validate cutting path
      const validation = validateCuttingPath(targetShape, cuttingPath);
      
      if (validation.isValid) {
        setCuttingComplete(true);
        console.log('🎉 Cutting completed successfully!');
        playSuccessSound();
      } else {
        console.log('❌ Cutting validation failed:', validation);
        // Allow retry - don't reset path immediately
        setTimeout(() => {
          setCuttingPath([]);
          setCuttingStarted(false);
        }, 1000);
      }
      return;
    }
    
    if (draggedBall === null) return;
    
    let shouldEnablePhysics = false;
    
    setBalls(prev => {
      const updatedBalls = prev.map((ball, index) => {
        if (index === draggedBall) {
          // IMPROVED MOBILE LOCK-IN: More forgiving threshold for mobile devices
          const isMobile = window.innerWidth <= 768 || 'ontouchstart' in window;
          const baseLockInThreshold = 35;
          const lockInThreshold = isMobile ? Math.max(baseLockInThreshold, 45) : baseLockInThreshold;
          
          console.log(`🎯 Lock-in check - Mobile: ${isMobile}, Threshold: ${lockInThreshold}`);
          
          let nearestTarget = null;
          let nearestDistance = Infinity;
          let nearestTargetIndex = -1;
          
          // Calculate scale factor for target positions
          const scaleX = canvasWidth / 800;
          const scaleY = canvasHeight / 600;
          const minScale = Math.min(scaleX, scaleY) * 0.15; // Updated to match the new spacing
          
          // MOBILE POSITIONING FIX: Apply same mobile vertical offset for lock-in detection
          const isMobileLockIn = window.innerWidth <= 768;
          const mobileVerticalOffsetLockIn = isMobileLockIn ? canvasHeight * 0.2 : 0;
          
          // Check all target positions to find the closest one
          targetShape.positions.forEach((targetPos, targetIndex) => {
            const targetX = centerX + targetPos[0] * minScale;
            const targetY = centerY + targetPos[1] * minScale + mobileVerticalOffsetLockIn; // Apply mobile offset
            
            const distance = Math.sqrt(
              (ball.x - targetX) ** 2 + (ball.y - targetY) ** 2
            );
            
            // Check if this target is closer and not already occupied by another locked ball
            const isTargetOccupied = prev.some((otherBall, otherIndex) => 
              otherIndex !== index && otherBall.isLockedIn && 
              Math.sqrt((otherBall.x - targetX) ** 2 + (otherBall.y - targetY) ** 2) < lockInThreshold
            );
            
            if (distance < nearestDistance && distance < lockInThreshold && !isTargetOccupied) {
              nearestDistance = distance;
              nearestTarget = { x: targetX, y: targetY };
              nearestTargetIndex = targetIndex;
            }
          });
          
          console.log(`🎯 Ball ${index} nearest target check:`, {
            nearestDistance: nearestDistance === Infinity ? 'No target found' : nearestDistance.toFixed(2),
            threshold: lockInThreshold,
            nearestTargetIndex,
            hasNearestTarget: nearestTarget !== null,
            ballPosition: { x: ball.x.toFixed(1), y: ball.y.toFixed(1) },
            nearestTargetPosition: nearestTarget ? { x: nearestTarget.x.toFixed(1), y: nearestTarget.y.toFixed(1) } : null
          });
          
          if (nearestTarget && !ball.isLockedIn) {
            console.log(`🔒 Ball ${index} LOCKED IN to target ${nearestTargetIndex}! Permanent placement achieved!`);
            
            // Play satisfying lock-in sound
            playLockInSound();
            initAudioContext();
            
            const precisionScore = Math.max(75, 200 - Math.floor(nearestDistance * 3));
            const tremorPenalty = Math.floor(tremor * 50);
            const perfectLockBonus = nearestDistance < lockInThreshold * 0.5 ? 50 : 25;
            const difficultyBonus = {
              basic: 10,
              intermediate: 20,
              advanced: 35,
              expert: 50
            }[targetShape.difficulty] || 0;
            
            const finalScore = Math.max(75, precisionScore - tremorPenalty + perfectLockBonus + difficultyBonus);
            
            setScore(prev => prev + finalScore);
            setLevelScore(prev => prev + finalScore);
            
            gameAnalytics.trackEvent('2d_ball_locked_in_proximity', {
              ballId: index,
              targetIndex: nearestTargetIndex,
              precision: nearestDistance,
              score: finalScore,
              level: currentLevel,
              timeRemaining,
              difficulty: targetShape.difficulty,
              perfectLockBonus,
              canvasSize: `${canvasWidth}x${canvasHeight}`,
              sessionId
            });
            
            return { 
              ...ball, 
              isPlaced: true,
              isLockedIn: true,
              isDragging: false, 
              isDropping: false, 
              dropVelocity: 0,
              bounceCount: 0,
              x: nearestTarget.x, // Snap to nearest target
              y: nearestTarget.y,
              targetX: nearestTarget.x, // Update target to nearest
              targetY: nearestTarget.y
            };
          } else {
            console.log(`❌ Ball ${index} lock-in failed - nearest distance: ${nearestDistance === Infinity ? 'No target found' : nearestDistance.toFixed(2)}`);
            // Ball not close enough to any target - mark for physics enable
            shouldEnablePhysics = true;
            return { 
              ...ball, 
              isDragging: false, 
              isDropping: true,
              dropVelocity: 1,
              bounceCount: 1,
              isPlaced: false,
              isLockedIn: false
            };
          }
        }
        return ball;
      });
      
      // DIRECT COMPLETION CHECK - Using lock-in mechanism
      // REMOVED: Duplicate completion check that was causing level skipping
      console.log(`� Locked balls: ${balls.filter(b => b.isLockedIn).length}/${targetShape.balls}`);
      
      return updatedBalls;
    });
    
    // Enable physics after state update if needed
    if (shouldEnablePhysics) {
      console.log('🎾 Enabling physics for incorrectly placed ball');
      setPhysicsEnabled(true);
    }
    
    setDraggedBall(null);
    setDragOffset({ x: 0, y: 0 });
  };

  // Typed event handlers for proper TypeScript compliance
  const handleMouseDown = (event: React.MouseEvent<HTMLCanvasElement>) => {
    handlePointerDown(event);
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    handlePointerMove(event);
  };

  const startGame = () => {
    playClickAudio();
    initAudioContext();
    playBackgroundAmbient();
    console.log('🎮 Starting new game session');
    
    // Determine starting level based on selected phase
    let startingLevel = 0;
    if (selectedPhase === 2 && phase1Completed) {
      startingLevel = SURGICAL_2D_LEVELS.findIndex(level => level.phase === 2);
    } else if (selectedPhase === 3 && phase2Completed) {
      startingLevel = SURGICAL_2D_LEVELS.findIndex(level => level.phase === 3);
    }
    
    setCurrentLevel(startingLevel);
    setScore(0);
    setTimeBonus(0);
    setDisplayTimeBonus(0); // ✅ Reset display bonus for new game
    setLevelScore(0);
    setIsGameComplete(false);
    setShowLevelComplete(false); // Ensure completion popup is hidden
    setGameStatus('playing');
    loadLevel(startingLevel); // ✅ FIXED: Explicitly load starting level
  };

  const startPhase = (phaseNumber: number) => {
    if (phaseNumber === 1 || (phaseNumber === 2 && phase1Completed) || (phaseNumber === 3 && phase2Completed)) {
      setSelectedPhase(phaseNumber);
      startGame();
    }
  };

  const nextLevel = () => {
    if (currentLevel < SURGICAL_2D_LEVELS.length - 1) {
      playClickAudio();
      const nextLevelIndex = currentLevel + 1;
      console.log(`🚀 Advancing from level ${currentLevel + 1} to level ${nextLevelIndex + 1}`);
      
      // LEVEL SKIP FIX: Clear balls immediately to prevent completion check from seeing old balls
      setBalls([]);
      setPhysicsEnabled(false);
      
      // Hide popup and update level immediately
      setShowLevelComplete(false);
      setCurrentLevel(nextLevelIndex);
      setLevelScore(0); // Reset level score for new level
      
      // Add delay to ensure state updates are processed, then manually load level
      setTimeout(() => {
        console.log(`🏁 Loading level ${nextLevelIndex + 1}: ${SURGICAL_2D_LEVELS[nextLevelIndex].name}`);
        loadLevel(nextLevelIndex); // ✅ FIXED: Pass the correct level index to avoid race condition
      }, 100);
    } else {
      console.log('🏆 Game completed - all levels finished!');
      setGameStatus('completed');
      setIsGameComplete(true);
      playGameOverSound();
      // Don't navigate away - stay in game and show completion popup
    }
  };

  const replayLevel = () => {
    playClickAudio();
    console.log(`🔄 Replaying level ${currentLevel + 1}`);
    
    // LEVEL SKIP FIX: Clear balls immediately to prevent completion check from seeing old balls
    setBalls([]);
    setPhysicsEnabled(false);
    
    // Add delay to ensure popup is seen before transitioning
    setTimeout(() => {
      setShowLevelComplete(false); // Hide popup after delay
      // ✅ FIXED: Don't reset timeBonus for replay - keep carryover time
      // setTimeBonus(0); // REMOVED - preserve time bonus for replay
      setDisplayTimeBonus(0); // Reset display bonus for replay
      setLevelScore(0); // Reset level score for replay
      // Manually reload the level
      loadLevel(currentLevel); // ✅ FIXED: Explicitly pass current level to avoid race condition
    }, 100);
  };

  // Difficulty badge
  const getDifficultyBadge = (difficulty: string) => {
    const badges = {
      basic: '🟢 Basic',
      intermediate: '🟡 Intermediate',
      advanced: '🟠 Advanced',
      expert: '🔴 Expert'
    };
    return badges[difficulty as keyof typeof badges] || difficulty;
  };

  return (
    <div className="relative w-full h-screen bg-gradient-to-br from-slate-900 to-blue-900">
      {gameStatus === 'starting' && (
        <div className="absolute inset-0 flex items-center justify-center z-30 p-4">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-4 sm:p-8 text-center shadow-2xl max-w-xs sm:max-w-2xl mx-4 border border-white/20">
            <h1 className="text-2xl sm:text-4xl font-bold text-white mb-4">🏥 2D SURGICAL TRAINER</h1>
            <p className="text-white/80 mb-6 leading-relaxed text-sm sm:text-base">
              Master surgical precision through progressive 3-phase training system. 
              Complete {SURGICAL_2D_LEVELS.length} levels across all phases to achieve surgical mastery!
            </p>
            
            {/* Phase Selection Interface */}
            <div className="mb-6 space-y-4">
              <h3 className="text-white font-semibold mb-4 text-lg sm:text-xl">🎯 Training Phases:</h3>
              
              {/* Phase 1 - Static Positioning */}
              <div className={`bg-white/5 rounded-lg p-3 sm:p-4 border-2 transition-all cursor-pointer ${
                selectedPhase === 1 ? 'border-green-400 bg-green-400/10' : 'border-white/20 hover:border-green-400/50'
              }`}
              onClick={() => setSelectedPhase(1)}>
                <div className="flex items-center justify-between">
                  <div className="text-left">
                    <h4 className="text-white font-semibold text-sm sm:text-base flex items-center gap-2">
                      🟢 Phase 1: Static Positioning
                      {selectedPhase === 1 && <span className="text-green-400">●</span>}
                    </h4>
                    <p className="text-white/70 text-xs sm:text-sm">Levels 1-13: Master basic surgical precision with static targets</p>
                    <div className="text-xs text-white/60 mt-1">Triangle → Square → Pentagon → Hexagon → Heptagon → Octagon → Nonagon → Decagon → Hendecagon → Dodecagon → Spiral → Cube → Star</div>
                  </div>
                  <div className="text-green-400 text-xl">✓</div>
                </div>
              </div>

              {/* Phase 2 - Oscillating Targets */}
              <div className={`bg-white/5 rounded-lg p-3 sm:p-4 border-2 transition-all ${
                phase1Completed 
                  ? `cursor-pointer ${selectedPhase === 2 ? 'border-orange-400 bg-orange-400/10' : 'border-white/20 hover:border-orange-400/50'}`
                  : 'opacity-50 cursor-not-allowed border-gray-500'
              }`}
              onClick={() => phase1Completed && setSelectedPhase(2)}>
                <div className="flex items-center justify-between">
                  <div className="text-left">
                    <h4 className="text-white font-semibold text-sm sm:text-base flex items-center gap-2">
                      🟠 Phase 2: Oscillating Targets
                      {selectedPhase === 2 && <span className="text-orange-400">●</span>}
                      {!phase1Completed && <span className="text-gray-400 text-sm">🔒</span>}
                    </h4>
                    <p className="text-white/70 text-xs sm:text-sm">Levels 14-23: Advanced precision with moving targets</p>
                    <div className="text-xs text-white/60 mt-1">Horizontal Pendulum → Vertical Motion → Circular Orbits → Wave Patterns → Figure-8 → Chaotic Motion</div>
                  </div>
                  <div className={`text-xl ${phase1Completed ? 'text-orange-400' : 'text-gray-500'}`}>
                    {phase1Completed ? (phase2Completed ? '✓' : '○') : '🔒'}
                  </div>
                </div>
              </div>

              {/* Phase 3 - Scalpel Cutting */}
              <div className={`bg-white/5 rounded-lg p-3 sm:p-4 border-2 transition-all ${
                phase2Completed 
                  ? `cursor-pointer ${selectedPhase === 3 ? 'border-red-400 bg-red-400/10' : 'border-white/20 hover:border-red-400/50'}`
                  : 'opacity-50 cursor-not-allowed border-gray-500'
              }`}
              onClick={() => phase2Completed && setSelectedPhase(3)}>
                <div className="flex items-center justify-between">
                  <div className="text-left">
                    <h4 className="text-white font-semibold text-sm sm:text-base flex items-center gap-2">
                      🔴 Phase 3: Scalpel Cutting
                      {selectedPhase === 3 && <span className="text-red-400">●</span>}
                      {!phase2Completed && <span className="text-gray-400 text-sm">🔒</span>}
                    </h4>
                    <p className="text-white/70 text-xs sm:text-sm">Levels 24-28: Master surgical cutting techniques</p>
                    <div className="text-xs text-white/60 mt-1">Vertical Lines → Horizontal Lines → X-Patterns → Circles → Suture Patterns</div>
                  </div>
                  <div className={`text-xl ${phase2Completed ? 'text-red-400' : 'text-gray-500'}`}>
                    {phase2Completed ? '○' : '🔒'}
                  </div>
                </div>
              </div>
            </div>
            
            <button
              onClick={startGame}
              disabled={selectedPhase === 2 && !phase1Completed || selectedPhase === 3 && !phase2Completed}
              className={`px-6 sm:px-8 py-3 rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg text-sm sm:text-base ${
                selectedPhase === 2 && !phase1Completed || selectedPhase === 3 && !phase2Completed
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700'
              }`}
            >
              {selectedPhase === 1 ? 'BEGIN PHASE 1' : 
               selectedPhase === 2 ? (phase1Completed ? 'BEGIN PHASE 2' : 'COMPLETE PHASE 1 FIRST') :
               selectedPhase === 3 ? (phase2Completed ? 'BEGIN PHASE 3' : 'COMPLETE PHASE 2 FIRST') : 'BEGIN TRAINING'}
            </button>
            
            {/* Training Progression Information */}
            <div className="mt-4">
              <h3 className="text-white font-semibold mb-2 text-sm sm:text-base">🎯 Training Progression:</h3>
              <div className="text-xs sm:text-sm text-white/70 space-y-1">
                <div>🟢 Basic (1-3): Fundamental Skills</div>
                <div>🟡 Intermediate (4-6): Skill Building</div>
                <div>🟠 Advanced (7-8): Complex Patterns</div>
                <div>🔴 Expert (9-13): Master Level Skills</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Game Canvas - Responsive Container */}
      {gameStatus !== 'starting' && (
        <div className="relative w-full h-full flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="border-2 border-white/20 rounded-lg shadow-2xl cursor-pointer"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handlePointerUp}
            onPointerDown={handleMouseDown}
            onPointerMove={handleMouseMove}
            onPointerUp={handlePointerUp}
            style={{ 
              touchAction: 'none',
              cursor: draggedBall !== null ? 'grabbing' : 'grab',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              WebkitTouchCallout: 'none',
              WebkitTapHighlightColor: 'transparent'
            }}
          />
        </div>
      )}
        
      {/* Game UI Overlay - Responsive */}
      {gameStatus === 'playing' && (
        <>
          {/* Navigation Buttons - Mobile Optimized */}
          <div className="absolute top-2 sm:top-4 left-1/2 transform -translate-x-1/2 z-10 flex gap-2 sm:gap-3">
            <button
              onClick={handleHomeButton}
              className="bg-blue-600/80 hover:bg-blue-700/80 backdrop-blur-sm text-white px-2 sm:px-4 py-1 sm:py-2 rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg border border-blue-400/50 text-xs sm:text-sm"
            >
              🏠 HOME
            </button>
            {devMode && (
              <button
                onClick={() => setDevLevelSelect(!devLevelSelect)}
                className="bg-purple-600/80 hover:bg-purple-700/80 backdrop-blur-sm text-white px-2 sm:px-4 py-1 sm:py-2 rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg border border-purple-400/50 text-xs sm:text-sm"
              >
                DEV
              </button>
            )}
            <button
              onClick={handleExitGame}
              className="bg-red-600/80 hover:bg-red-700/80 backdrop-blur-sm text-white px-2 sm:px-4 py-1 sm:py-2 rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg border border-red-400/50 text-xs sm:text-sm"
            >
              🚪 EXIT
            </button>
          </div>

          {/* Development Mode Level Selector */}
          {devMode && devLevelSelect && (
            <div className="absolute top-16 left-1/2 transform -translate-x-1/2 z-20 bg-black/80 backdrop-blur-lg rounded-lg p-4 border border-purple-400/50 max-h-96 overflow-y-auto">
              <div className="text-white text-sm font-bold mb-2">🎯 Dev Level Selector</div>
              
              {/* Phase 1: Static Positioning (Levels 1-11) */}
              <div className="mb-4">
                <div className="text-green-400 font-semibold text-xs mb-2">📍 Phase 1: Static Positioning (11 levels)</div>
                <div className="grid grid-cols-3 gap-1 max-w-md">
                  {SURGICAL_2D_LEVELS.filter(level => level.phase === 1).map((level, index) => {
                    const actualIndex = SURGICAL_2D_LEVELS.findIndex(l => l.name === level.name);
                    return (
                      <button
                        key={actualIndex}
                        onClick={() => {
                          setCurrentLevel(actualIndex);
                          loadLevel(actualIndex);
                          setDevLevelSelect(false);
                          setScore(0);
                          setLevelScore(0);
                          setTimeBonus(0);
                          setDisplayTimeBonus(0);
                          setIsGameComplete(false);
                          setShowLevelComplete(false);
                          setGameStatus('playing');
                          setBalls([]);
                        }}
                        className={`px-2 py-1 rounded text-xs ${
                          actualIndex === currentLevel
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                        }`}
                      >
                        {actualIndex + 1}: {level.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Phase 2: Oscillating Rings (Levels 12-22) */}
              <div className="mb-4">
                <div className="text-orange-400 font-semibold text-xs mb-2">🔄 Phase 2: Oscillating Rings (11 levels)</div>
                <div className="grid grid-cols-3 gap-1 max-w-md">
                  {SURGICAL_2D_LEVELS.filter(level => level.phase === 2).map((level, index) => {
                    const actualIndex = SURGICAL_2D_LEVELS.findIndex(l => l.name === level.name);
                    return (
                      <button
                        key={actualIndex}
                        onClick={() => {
                          setCurrentLevel(actualIndex);
                          loadLevel(actualIndex);
                          setDevLevelSelect(false);
                          setScore(0);
                          setLevelScore(0);
                          setTimeBonus(0);
                          setDisplayTimeBonus(0);
                          setIsGameComplete(false);
                          setShowLevelComplete(false);
                          setGameStatus('playing');
                          setBalls([]);
                        }}
                        className={`px-2 py-1 rounded text-xs ${
                          actualIndex === currentLevel
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                        }`}
                      >
                        {actualIndex + 1}: {level.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Phase 3: Scalpel Cutting (Levels 23-28) */}
              <div className="mb-2">
                <div className="text-red-400 font-semibold text-xs mb-2">✂️ Phase 3: Scalpel Cutting (6 levels)</div>
                <div className="grid grid-cols-3 gap-1 max-w-md">
                  {SURGICAL_2D_LEVELS.filter(level => level.phase === 3).map((level, index) => {
                    const actualIndex = SURGICAL_2D_LEVELS.findIndex(l => l.name === level.name);
                    return (
                      <button
                        key={actualIndex}
                        onClick={() => {
                          setCurrentLevel(actualIndex);
                          loadLevel(actualIndex);
                          setDevLevelSelect(false);
                          setScore(0);
                          setLevelScore(0);
                          setTimeBonus(0);
                          setDisplayTimeBonus(0);
                          setIsGameComplete(false);
                          setShowLevelComplete(false);
                          setGameStatus('playing');
                          setBalls([]);
                        }}
                        className={`px-2 py-1 rounded text-xs ${
                          actualIndex === currentLevel
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                        }`}
                      >
                        {actualIndex + 1}: {level.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              
              <div className="text-white/70 text-xs mt-2">
                All 28 levels unlocked in dev mode - Grouped by phase
              </div>
            </div>
          )}

          {/* Left Panel - Level Info - Responsive */}
          <div className="absolute top-12 sm:top-20 left-2 sm:left-4 bg-white/10 backdrop-blur-lg rounded-lg p-2 sm:p-4 text-white max-w-[45%] sm:max-w-none">
            <h2 className="font-bold mb-2 text-xs sm:text-sm">
              Phase {targetShape.phase} - Level {currentLevel + 1}: {targetShape.name.toUpperCase()}
            </h2>
            <div className="text-xs sm:text-sm space-y-1">
              <div className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${
                  targetShape.phase === 1 ? 'bg-green-400' : 
                  targetShape.phase === 2 ? 'bg-orange-400' : 'bg-red-400'
                }`}></span>
                <span className="text-xs">{
                  targetShape.phase === 1 ? 'Static Positioning' : 
                  targetShape.phase === 2 ? 'Oscillating Targets' : 'Scalpel Cutting'
                }</span>
              </div>
              <div>Score: {score}</div>
              <div>Level: {levelScore}</div>
              <div>Time: <span className={timeRemaining <= 5 ? 'text-red-400' : 'text-green-400'}>{timeRemaining}s</span></div>
              <div className="text-xs">{getDifficultyBadge(targetShape.difficulty)}</div>
            </div>
            <div className="text-white/70 text-xs sm:text-sm">
              Progress: Phase {phase2Completed ? '3' : phase1Completed ? '2' : '1'}/3 Unlocked
            </div>
            <div className="flex justify-center gap-2 mt-2">
              <div className="w-3 h-3 rounded-full bg-green-400"></div>
              <div className={`w-3 h-3 rounded-full ${phase1Completed ? 'bg-orange-400' : 'bg-gray-500'}`}></div>
              <div className={`w-3 h-3 rounded-full ${phase2Completed ? 'bg-red-400' : 'bg-gray-500'}`}></div>
            </div>
          </div>
          
          {/* Right Panel - Performance - Responsive */}
          <div className="absolute top-12 sm:top-20 right-2 sm:right-4 bg-white/10 backdrop-blur-lg rounded-lg p-2 sm:p-4 text-white max-w-[45%] sm:max-w-none">
            <h3 className="font-bold mb-2 text-xs sm:text-sm">📊 Performance</h3>
            <div className="text-xs sm:text-sm space-y-1">
              <div>
                <span className="font-medium">Precision:</span> 
                <span className={`ml-1 ${precision > 0.8 ? 'text-green-400' : precision > 0.6 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {precision.toFixed(2)}
                </span>
              </div>
              <div>
                <span className="font-medium">Tremor:</span> 
                <span className={`ml-1 ${tremor < 0.1 ? 'text-green-400' : tremor < 0.3 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {tremor.toFixed(2)}
                </span>
              </div>
              <div className="text-xs text-white/70 mt-2 hidden sm:block">
                {targetShape.surgicalContext}
              </div>
            </div>
          </div>
          
          {/* Bottom Hint - Mobile Optimized - Hidden on mobile to prevent obstruction */}
          <div className="absolute bottom-2 sm:bottom-4 left-1/2 transform -translate-x-1/2 bg-black/50 rounded-lg px-3 sm:px-6 py-2 sm:py-3 max-w-[90%] sm:max-w-none hidden sm:block">
            <p className="text-white text-center font-medium text-xs sm:text-sm">
              🎯 {targetShape.hint}
            </p>
          </div>
        </>
      )}

      {/* Exit Game Confirmation Dialog */}
      <ExitGameDialog
        isVisible={showExitDialog}
        onConfirm={confirmExitGame}
        onCancel={cancelExitGame}
      />

      {/* Home Navigation Confirmation Dialog */}
      {showHomeDialog && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-40">
          <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white rounded-xl p-8 text-center shadow-2xl max-w-md mx-4 border border-blue-400/50">
            <h2 className="text-2xl font-bold mb-4">🏠 Return to Game Start Menu?</h2>
            <p className="text-white/90 mb-6 leading-relaxed">
              Are you sure you want to return to the 2D Surgical Training start screen? 
              <br />
              <span className="text-yellow-300 font-medium">Your current progress will be lost.</span>
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={cancelHomeNavigation}
                className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
              >
                CONTINUE TRAINING
              </button>
              <button
                onClick={confirmHomeNavigation}
                className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
              >
                RETURN TO MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Complete Popup */}
      <LevelCompletePopup
        isVisible={showLevelComplete}
        level={currentLevel}
        score={score}
        timeBonus={displayTimeBonus}
        onReplay={replayLevel}
        onNext={nextLevel}
        onExit={() => {
          console.log('🏠 Returning to games and quizzes menu from level complete popup');
          navigate('/games-quizzes');
        }}
        isGameComplete={isGameComplete}
        levelScore={levelScore}
      />

      {/* Game Over Screen - Responsive */}
      {gameStatus === 'failed' && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20 p-4">
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 sm:p-8 text-center shadow-2xl border border-white/20 max-w-sm sm:max-w-lg mx-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">⏰ Training Session Incomplete</h2>
            <p className="text-white/80 mb-4 text-sm sm:text-base">
              Level {currentLevel + 1} - Additional practice recommended
            </p>
            <div className="mb-6">
              <div className="text-sm text-white/60 mb-2">Current Performance:</div>
              <div className="grid grid-cols-2 gap-4 mt-2 text-white text-xs sm:text-sm">
                <div>Total Score: {score}</div>
                <div>Level Score: {levelScore}</div>
                <div>Precision: {precision.toFixed(2)}</div>
                <div>Tremor: {tremor.toFixed(2)}</div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => {
                  console.log('🏠 Returning to surgical training mode selection menu from failed screen');
                  setGameStatus('starting');
                  setCurrentLevel(0);
                  setScore(0);
                  setLevelScore(0);
                  setTimeBonus(0);
                  setDisplayTimeBonus(0); // ✅ Reset display bonus too
                  setIsGameComplete(false);
                  setBalls([]);
                }}
                className="bg-blue-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all transform hover:scale-105 text-sm sm:text-base"
              >
                🏠 Return to Menu
              </button>
              <button
                onClick={replayLevel}
                className="bg-orange-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors text-sm sm:text-base"
              >
                Retry Level
              </button>
              {currentLevel < SURGICAL_2D_LEVELS.length - 1 && (
                <button
                  onClick={nextLevel}
                  className="bg-green-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors text-sm sm:text-base"
                >
                  Next Level
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SurgicalTrainingPrecision2D;
