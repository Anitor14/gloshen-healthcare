// Comprehensive utility functions for the Fertility Expert & Reproduction Simulator
import { GameLevel, PlayerProgress, ScoreCalculation, GameState } from '../types/GameTypes';
import { GAME_LEVELS } from '../data/GameData';

/**
 * Calculates comprehensive score based on multiple factors
 */
export function calculateScore(params: ScoreCalculation): number {
  const {
    basePoints,
    timeBonus,
    accuracyBonus,
    penaltyPoints,
    difficultyMultiplier = 1,
    perfectBonus = 0
  } = params;

  // Base score calculation
  let totalScore = basePoints + timeBonus + accuracyBonus - penaltyPoints;
  
  // Apply difficulty multiplier
  totalScore *= difficultyMultiplier;
  
  // Add perfect completion bonus
  if (perfectBonus > 0) {
    totalScore += perfectBonus;
  }
  
  // Ensure minimum score of 0
  return Math.max(0, Math.round(totalScore));
}

/**
 * Determines if a level is unlocked based on player progress
 */
export function isLevelUnlocked(levelId: number, progress: PlayerProgress): boolean {
  // Find the level in game data
  const gameLevel = GAME_LEVELS.find(level => level.id === levelId);
  
  // If level not found, consider it locked
  if (!gameLevel) return false;
  
  // If unlock criteria is 0, level is unlocked for development
  if (gameLevel.unlockCriteria === 0) return true;
  
  // Level 1 is always unlocked
  if (levelId === 1) return true;
  
  // Check if prerequisite level is completed
  const prerequisiteLevelId = gameLevel.unlockCriteria || (levelId - 1);
  const prerequisiteLevel = progress.completedLevels.find(
    level => level.levelId === prerequisiteLevelId
  );
  
  return prerequisiteLevel ? prerequisiteLevel.completed : false;
}

/**
 * Calculates overall progress percentage
 */
export function calculateOverallProgress(progress: PlayerProgress, totalLevels: number): number {
  const completedCount = progress.completedLevels.filter(level => level.completed).length;
  return Math.round((completedCount / totalLevels) * 100);
}

/**
 * Determines star rating based on score and level parameters
 */
export function calculateStarRating(score: number, level: GameLevel): number {
  const { minScore, maxScore } = level;
  const scoreRange = maxScore - minScore;
  
  if (score < minScore) return 0;
  if (score >= maxScore) return 3;
  
  const normalizedScore = (score - minScore) / scoreRange;
  
  if (normalizedScore >= 0.85) return 3;
  if (normalizedScore >= 0.65) return 2;
  return 1;
}

/**
 * Formats time in MM:SS format
 */
export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
}

/**
 * Generates achievement notifications
 */
export function checkAchievements(
  gameState: GameState, 
  progress: PlayerProgress
): string[] {
  const achievements: string[] = [];
  
  // Perfect score achievement
  if (gameState.currentLevel && gameState.currentScore >= gameState.currentLevel.maxScore) {
    achievements.push('🏆 Perfect Score! Maximum points achieved!');
  }
  
  // Speed achievement
  if (gameState.currentLevel && gameState.timeRemaining >= (gameState.currentLevel.timeLimit * 0.75)) {
    achievements.push('⚡ Speed Demon! Completed with time to spare!');
  }
  
  // First completion achievement
  const isFirstCompletion = !progress.completedLevels.find(
    level => level.levelId === gameState.currentLevel?.id && level.completed
  );
  if (isFirstCompletion) {
    achievements.push('🎯 Level Conquered! First time completion!');
  }
  
  // Milestone achievements
  const completedCount = progress.completedLevels.filter(level => level.completed).length;
  if (completedCount === 5) {
    achievements.push('📚 Foundation Master! Completed all foundation levels!');
  }
  if (completedCount === 15) {
    achievements.push('👩‍⚕️ Clinical Expert! Mastered clinical scenarios!');
  }
  if (completedCount === 25) {
    achievements.push('🌟 Fertility Expert! Completed all challenges!');
  }
  
  return achievements;
}

/**
 * Validates player input for interactive elements
 */
export function validateInput(
  inputType: string,
  userInput: any,
  correctAnswer: any
): { isCorrect: boolean; feedback: string } {
  switch (inputType) {
    case 'click-identify':
      return {
        isCorrect: userInput === correctAnswer,
        feedback: userInput === correctAnswer 
          ? 'Correct identification!' 
          : 'Incorrect. Try again!'
      };
      
    case 'drag-drop':
      return {
        isCorrect: userInput === correctAnswer,
        feedback: userInput === correctAnswer
          ? 'Perfect placement!'
          : 'Not quite right. Check the target location.'
      };
      
    case 'timeline':
      const isSequenceCorrect = Array.isArray(userInput) && 
        Array.isArray(correctAnswer) &&
        userInput.length === correctAnswer.length &&
        userInput.every((item, index) => item === correctAnswer[index]);
      
      return {
        isCorrect: isSequenceCorrect,
        feedback: isSequenceCorrect
          ? 'Excellent timeline understanding!'
          : 'Review the correct sequence of events.'
      };
      
    case 'multiple-choice':
      return {
        isCorrect: userInput === correctAnswer,
        feedback: userInput === correctAnswer
          ? 'Great choice!'
          : 'Consider the clinical presentation again.'
      };
      
    default:
      return {
        isCorrect: false,
        feedback: 'Unknown input type.'
      };
  }
}

/**
 * Generates personalized feedback based on performance
 */
export function generatePersonalizedFeedback(
  score: number,
  timeUsed: number,
  level: GameLevel,
  mistakes: number
): string {
  const starRating = calculateStarRating(score, level);
  const timeEfficiency = ((level.timeLimit - timeUsed) / level.timeLimit) * 100;
  
  let feedback = '';
  
  // Score-based feedback
  if (starRating === 3) {
    feedback += '🌟 Outstanding performance! You demonstrate mastery of this topic. ';
  } else if (starRating === 2) {
    feedback += '👍 Good work! You show solid understanding with room for improvement. ';
  } else if (starRating === 1) {
    feedback += '📖 Keep studying! Review the material and try again. ';
  } else {
    feedback += '💪 Don\'t give up! Consider reviewing the information panels before retrying. ';
  }
  
  // Time-based feedback
  if (timeEfficiency > 50) {
    feedback += 'Your time management was excellent! ';
  } else if (timeEfficiency > 20) {
    feedback += 'Good time management. ';
  } else {
    feedback += 'Take your time to carefully consider each question. ';
  }
  
  // Mistake-based feedback
  if (mistakes === 0) {
    feedback += 'Perfect accuracy! No mistakes made. 🎯';
  } else if (mistakes <= 2) {
    feedback += 'Very few mistakes - great attention to detail! ';
  } else {
    feedback += 'Review the key concepts to improve accuracy. ';
  }
  
  return feedback;
}

/**
 * Handles level progression logic
 */
export function handleLevelProgression(
  currentLevelId: number,
  score: number,
  level: GameLevel,
  progress: PlayerProgress
): PlayerProgress {
  // Update or add level completion
  const existingLevelIndex = progress.completedLevels.findIndex(
    l => l.levelId === currentLevelId
  );
  
  const levelCompletion = {
    levelId: currentLevelId,
    score,
    stars: calculateStarRating(score, level),
    completed: score >= level.minScore,
    completedAt: new Date(),
    attempts: existingLevelIndex >= 0 
      ? progress.completedLevels[existingLevelIndex].attempts + 1 
      : 1
  };
  
  if (existingLevelIndex >= 0) {
    // Update existing record with best score
    if (score > progress.completedLevels[existingLevelIndex].score) {
      progress.completedLevels[existingLevelIndex] = {
        ...progress.completedLevels[existingLevelIndex],
        score,
        stars: levelCompletion.stars,
        completedAt: levelCompletion.completedAt
      };
    }
    progress.completedLevels[existingLevelIndex].attempts = levelCompletion.attempts;
  } else {
    progress.completedLevels.push(levelCompletion);
  }
  
  // Update total score
  progress.totalScore = progress.completedLevels.reduce(
    (total, level) => total + level.score, 0
  );
  
  // Update statistics
  progress.statistics.totalPlayTime += level.timeLimit;
  if (score >= level.minScore) {
    progress.statistics.levelsCompleted += existingLevelIndex >= 0 ? 0 : 1;
  }
  progress.statistics.averageScore = progress.totalScore / progress.completedLevels.length;
  
  return { ...progress };
}

/**
 * Saves game progress to localStorage
 */
export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem('fertilitySimulatorProgress', JSON.stringify(progress));
  } catch (error) {
    console.error('Failed to save progress:', error);
  }
}

/**
 * Loads game progress from localStorage
 */
export function loadProgress(): PlayerProgress {
  try {
    const saved = localStorage.getItem('fertilitySimulatorProgress');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.error('Failed to load progress:', error);
  }
  
  // Return default progress
  return {
    currentLevel: 1,
    completedLevels: [],
    totalScore: 0,
    unlockedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
    statistics: {
      totalPlayTime: 0,
      levelsCompleted: 0,
      averageScore: 0,
      bestStreak: 0,
      currentStreak: 0
    },
    achievements: [],
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      difficulty: 'normal'
    }
  };
}

/**
 * Resets all game progress
 */
export function resetProgress(): PlayerProgress {
  const defaultProgress = loadProgress();
  saveProgress(defaultProgress);
  return defaultProgress;
}

/**
 * Generates study recommendations based on performance
 */
export function generateStudyRecommendations(
  level: GameLevel,
  mistakes: Array<{ topic: string; count: number }>
): string[] {
  const recommendations: string[] = [];
  
  // Sort mistakes by frequency
  const sortedMistakes = mistakes.sort((a, b) => b.count - a.count);
  
  // Generate specific recommendations
  sortedMistakes.slice(0, 3).forEach(mistake => {
    switch (mistake.topic) {
      case 'anatomy':
        recommendations.push('📚 Review reproductive anatomy diagrams and cross-sections');
        break;
      case 'physiology':
        recommendations.push('🔬 Study hormonal cycles and physiological processes');
        break;
      case 'pathology':
        recommendations.push('🏥 Focus on disease mechanisms and clinical presentations');
        break;
      case 'treatment':
        recommendations.push('💊 Review treatment options and contraindications');
        break;
      default:
        recommendations.push(`📖 Review concepts related to ${mistake.topic}`);
    }
  });
  
  // Add general recommendations
  if (level.category === 'foundation') {
    recommendations.push('🎯 Master the basics before advancing to clinical scenarios');
  } else if (level.category === 'clinical') {
    recommendations.push('👩‍⚕️ Practice clinical decision-making with similar cases');
  }
  
  return recommendations;
}

/**
 * Calculates learning curve analytics
 */
export function calculateLearningAnalytics(progress: PlayerProgress): {
  improvementRate: number;
  strengthAreas: string[];
  weaknessAreas: string[];
  recommendedNextLevel: number;
} {
  const completedLevels = progress.completedLevels
    .sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime());
  
  // Calculate improvement rate
  let improvementRate = 0;
  if (completedLevels.length >= 3) {
    const recent = completedLevels.slice(-3).map(l => l.score);
    const earlier = completedLevels.slice(-6, -3).map(l => l.score);
    if (earlier.length > 0) {
      const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
      const earlierAvg = earlier.reduce((a, b) => a + b, 0) / earlier.length;
      improvementRate = ((recentAvg - earlierAvg) / earlierAvg) * 100;
    }
  }
  
  // Identify strength and weakness areas
  const categoryPerformance = new Map<string, number[]>();
  completedLevels.forEach(level => {
    // This would need to be enhanced with actual level category data
    const category = level.levelId <= 5 ? 'foundation' : 'clinical';
    if (!categoryPerformance.has(category)) {
      categoryPerformance.set(category, []);
    }
    categoryPerformance.get(category)!.push(level.score);
  });
  
  const strengthAreas: string[] = [];
  const weaknessAreas: string[] = [];
  
  categoryPerformance.forEach((scores, category) => {
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    if (avgScore >= 1500) {
      strengthAreas.push(category);
    } else if (avgScore < 1000) {
      weaknessAreas.push(category);
    }
  });
  
  // Recommend next level
  const lastCompleted = Math.max(...progress.completedLevels.map(l => l.levelId));
  const recommendedNextLevel = lastCompleted + 1;
  
  return {
    improvementRate: Math.round(improvementRate),
    strengthAreas,
    weaknessAreas,
    recommendedNextLevel
  };
}
