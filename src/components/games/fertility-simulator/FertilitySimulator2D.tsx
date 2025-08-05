/**
 * 2D Fertility Simulator - Lightweight fallback for slow internet/old devices
 * Optimized for minimal resource usage and fast loading
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GAME_LEVELS } from './data/GameData';
import { convertToSimpleLevel, SimpleGameLevel } from './types/SimpleGameTypes';
import { analyticsTracker } from './utils/PerformanceMonitor';

interface FertilitySimulator2DProps {
  onComplete?: (score: number) => void;
  onProgress?: (level: number, progress: number) => void;
}

interface SimpleAnimation {
  opacity: number;
  scale: number;
  x: number;
  y: number;
}

const FertilitySimulator2D = ({
  onComplete,
  onProgress
}: FertilitySimulator2DProps) => {
  const [currentLevel, setCurrentLevel] = useState(1);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [gameState, setGameState] = useState<'playing' | 'completed' | 'menu'>('menu');
  const [animation, setAnimation] = useState<SimpleAnimation>({
    opacity: 1,
    scale: 1,
    x: 0,
    y: 0
  });

  const gameRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number>(0);
  // Get current level data
  const currentLevelData = useMemo(() => {
    const complexLevel = GAME_LEVELS.find(level => level.id === currentLevel);
    return complexLevel ? convertToSimpleLevel(complexLevel) : null;
  }, [currentLevel]);S.find(level => level.id === currentLevel);
  }, [currentLevel]);

  // Start level tracking
  useEffect(() => {
    if (gameState === 'playing' && currentLevelData) {
      startTimeRef.current = Date.now();
      analyticsTracker.startLevel(currentLevel);
    }
  }, [currentLevel, gameState, currentLevelData]);

  // Simple CSS-based animations for performance
  const animateElement = useCallback((element: HTMLElement, animation: Partial<SimpleAnimation>) => {
    if (!element) return;
    
    const duration = 300;
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      if (animation.opacity !== undefined) {
        element.style.opacity = animation.opacity.toString();
      }
      if (animation.scale !== undefined) {
        element.style.transform = `scale(${animation.scale})`;
      }
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }, []);

  const handleAnswerSelect = useCallback((answer: string) => {
    if (!currentLevelData) return;
    
    setSelectedAnswer(answer);
    
    // Simple visual feedback
    if (gameRef.current) {
      const button = gameRef.current.querySelector(`[data-answer="${answer}"]`) as HTMLElement;
      if (button) {
        button.style.backgroundColor = '#3b82f6';
        button.style.color = 'white';
      }
    }
  }, [currentLevelData]);

  const handleSubmitAnswer = useCallback(() => {
    if (!currentLevelData || !selectedAnswer) return;

    const isCorrect = selectedAnswer === currentLevelData.correctAnswer;
    setShowResult(true);

    if (isCorrect) {
      setScore(prev => prev + 1);
      analyticsTracker.trackCorrectAnswer(currentLevelData.id.toString());
    } else {
      analyticsTracker.trackIncorrectAnswer(currentLevelData.id.toString(), selectedAnswer);
    }

    // Progress tracking
    // Auto-advance after 2 seconds
    setTimeout(() => {
      if (currentLevel < 25) { // Use fixed number instead of GAME_LEVELS.length
        setCurrentLevel(prev => prev + 1);
        setSelectedAnswer('');
        setShowResult(false);
        setShowHint(false);
      } else {
        // Game completed
        setGameState('completed');
        analyticsTracker.endLevel(currentLevel, score);
        onComplete?.(score);
      }
    }, 2000);
  }, [currentLevelData, selectedAnswer, currentLevel, score, onComplete, onProgress]);
    }, 2000);
  }, [currentLevelData, selectedAnswer, currentLevel, score, onComplete, onProgress]);

  const handleShowHint = useCallback(() => {
    if (!currentLevelData) return;
    
    setShowHint(true);
    analyticsTracker.trackHintUsed(currentLevelData.id.toString());
    
    // Hide hint after 5 seconds
    setTimeout(() => setShowHint(false), 5000);
  }, [currentLevelData]);

  const handleStartGame = useCallback(() => {
    setGameState('playing');
    setCurrentLevel(1);
    setScore(0);
    setSelectedAnswer('');
    setShowResult(false);
    setShowHint(false);
  }, []);

  const handleRestartGame = useCallback(() => {
    setGameState('menu');
    setCurrentLevel(1);
    setScore(0);
    setSelectedAnswer('');
    setShowResult(false);
    setShowHint(false);
  }, []);

  // Render menu screen
  if (gameState === 'menu') {
    return (
      <div className="fertility-simulator-2d min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
        <div className="max-w-4xl mx-auto text-center py-16">
          <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-4">
              Fertility Simulator 2D
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              Learn reproductive medicine through interactive scenarios
            </p>
            
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <div className="bg-blue-50 p-6 rounded-xl">
                <div className="text-3xl font-bold text-blue-600 mb-2">25</div>
                <div className="text-gray-700">Clinical Levels</div>
              </div>
              <div className="bg-green-50 p-6 rounded-xl">
                <div className="text-3xl font-bold text-green-600 mb-2">📊</div>
                <div className="text-gray-700">Progress Tracking</div>
              </div>
              <div className="bg-purple-50 p-6 rounded-xl">
                <div className="text-3xl font-bold text-purple-600 mb-2">🎯</div>
                <div className="text-gray-700">Skill Assessment</div>
              </div>
            </div>

            <button
              onClick={handleStartGame}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-xl text-lg transition-colors duration-200 shadow-lg hover:shadow-xl"
            >
              Start Learning Journey
            </button>
          </div>

          <div className="text-sm text-gray-500">
            Optimized for slow connections and older devices
          </div>
        </div>
      </div>
    );
  }

  // Render completion screen
  if (gameState === 'completed') {
    const percentage = Math.round((score / GAME_LEVELS.length) * 100);
    
    return (
      <div className="fertility-simulator-2d min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-4">
        <div className="max-w-2xl mx-auto text-center py-16">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-3xl font-bold text-gray-800 mb-4">
            <p className="text-xl text-gray-600 mb-8">
              You've completed all 25 levels of the Fertility Simulator
            </p>
            
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6 rounded-xl mb-8">
              <div className="text-4xl font-bold mb-2">{score}/25</div>
              <div className="text-lg opacity-90">Final Score: {Math.round((score / 25) * 100)}%</div>
            </div> className="text-4xl font-bold mb-2">{score}/{GAME_LEVELS.length}</div>
              <div className="text-lg opacity-90">Final Score: {percentage}%</div>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-8">
              <div className="bg-blue-50 p-4 rounded-xl">
                <div className="text-2xl font-bold text-blue-600">{score}</div>
                <div className="text-gray-700">Correct Answers</div>
              </div>
              <div className="bg-green-50 p-4 rounded-xl">
                <div className="text-2xl font-bold text-green-600">{percentage}%</div>
                <div className="text-gray-700">Accuracy Rate</div>
              </div>
            </div>

            <button
              onClick={handleRestartGame}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-colors duration-200"
            >
              Play Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render game screen
  if (!currentLevelData) {
    return (
      <div className="fertility-simulator-2d min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading level...</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={gameRef} className="fertility-simulator-2d min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium text-gray-600">
                Level {currentLevel} of {GAME_LEVELS.length}
              </span>
              <div className="w-48 bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(currentLevel / GAME_LEVELS.length) * 100}%` }}
                ></div>
              </div>
            </div>
            <div className="text-lg font-semibold text-blue-600">
              Score: {score}/{currentLevel - 1}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Level Title */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
            <h2 className="text-2xl font-bold mb-2">{currentLevelData.title}</h2>
            <p className="opacity-90">{currentLevelData.description}</p>
          </div>

          {/* Clinical Case */}
          <div className="p-6">
            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
              <h3 className="font-semibold text-gray-800 mb-2">Clinical Case</h3>
              <p className="text-gray-700 leading-relaxed">
                {currentLevelData.clinicalCase}
              </p>
            </div>

            {/* Question */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                {currentLevelData.question}
              </h3>

              {/* Answer Options */}
              <div className="space-y-3">
                {currentLevelData.options.map((option, index) => (
                  <button
                    key={index}
                    data-answer={option}
                    onClick={() => handleAnswerSelect(option)}
                    disabled={showResult}
                    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                      selectedAnswer === option
                        ? 'bg-blue-100 border-blue-500 text-blue-800'
                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100 hover:border-gray-300'
                    } ${showResult ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                  >
                    <span className="font-medium mr-3">
                      {String.fromCharCode(65 + index)}.
                    </span>
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-4 mb-6">
              <button
                onClick={handleSubmitAnswer}
                disabled={!selectedAnswer || showResult}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-2 px-6 rounded-lg transition-colors duration-200"
              >
                Submit Answer
              </button>
              
              <button
                onClick={handleShowHint}
                disabled={showHint || showResult}
                className="bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-400 text-white font-medium py-2 px-6 rounded-lg transition-colors duration-200"
              >
                Show Hint
              </button>
            </div>

            {/* Hint Display */}
            {showHint && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
                <div className="flex items-start">
                  <span className="text-yellow-600 mr-2">💡</span>
                  <div>
                    <h4 className="font-semibold text-yellow-800 mb-1">Hint</h4>
                    <p className="text-yellow-700">{currentLevelData.hint}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Result Display */}
            {showResult && (
              <div className={`border rounded-xl p-4 mb-6 ${
                selectedAnswer === currentLevelData.correctAnswer
                  ? 'bg-green-50 border-green-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-start">
                  <span className="mr-2 text-2xl">
                    {selectedAnswer === currentLevelData.correctAnswer ? '✅' : '❌'}
                  </span>
                  <div>
                    <h4 className={`font-semibold mb-2 ${
                      selectedAnswer === currentLevelData.correctAnswer
                        ? 'text-green-800'
                        : 'text-red-800'
                    }`}>
                      {selectedAnswer === currentLevelData.correctAnswer ? 'Correct!' : 'Incorrect'}
                    </h4>
                    <p className={`mb-3 ${
                      selectedAnswer === currentLevelData.correctAnswer
                        ? 'text-green-700'
                        : 'text-red-700'
                    }`}>
                      {currentLevelData.explanation}
                    </p>
                    {selectedAnswer !== currentLevelData.correctAnswer && (
                      <p className="text-sm text-gray-600">
                        <strong>Correct answer:</strong> {currentLevelData.correctAnswer}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Info Panel */}
            {currentLevelData.infoPanel && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <h4 className="font-semibold text-gray-800 mb-2 flex items-center">
                  <span className="mr-2">📚</span>
                  Key Information
                </h4>
                <p className="text-gray-700 text-sm leading-relaxed">
                  {currentLevelData.infoPanel}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FertilitySimulator2D;
