
import { createContext, useContext, useState, useCallback, useMemo, ReactNode } from 'react';
import type { CandidateData, ScoreBreakdown, ScoreHistory } from '@/types/score';
import { calculateGlohsenScore } from '@/services/scoreCalculator';

// Define types for state and dispatch contexts
interface GlohsenScoreState {
  score: ScoreBreakdown | null;
  candidateData: CandidateData | null;
  history: ScoreHistory[];
}

interface GlohsenScoreDispatch {
  updateScore: (data: CandidateData) => void;
  resetScore: () => void;
}

// Create two separate contexts: one for state, one for dispatch
const GlohsenScoreStateContext = createContext<GlohsenScoreState | undefined>(undefined);
const GlohsenScoreDispatchContext = createContext<GlohsenScoreDispatch | undefined>(undefined);

// Custom hook for accessing the state
export const useGlohsenScoreState = () => {
  const context = useContext(GlohsenScoreStateContext);
  if (!context) {
    throw new Error('useGlohsenScoreState must be used within a GlohsenScoreProvider');
  }
  return context;
};

// Custom hook for accessing the dispatch functions
export const useGlohsenScoreDispatch = () => {
  const context = useContext(GlohsenScoreDispatchContext);
  if (!context) {
    throw new Error('useGlohsenScoreDispatch must be used within a GlohsenScoreProvider');
  }
  return context;
};

interface GlohsenScoreProviderProps {
  children: ReactNode;
}

export const GlohsenScoreProvider = ({ children }: GlohsenScoreProviderProps) => {
  const [score, setScore] = useState<ScoreBreakdown | null>(null);
  const [candidateData, setCandidateData] = useState<CandidateData | null>(null);
  const [history, setHistory] = useState<ScoreHistory[]>([]);

  const updateScore = useCallback((data: CandidateData) => {
    const calculatedScore = calculateGlohsenScore(data);
    setScore(calculatedScore);
    setCandidateData(data);
    setHistory(prev => [
      ...prev,
      { date: new Date().toISOString(), score: calculatedScore.total }
    ]);
  }, []);

  const resetScore = useCallback(() => {
    setScore(null);
    setCandidateData(null);
    setHistory([]);
  }, []);

  // Memoize the dispatch functions object to prevent re-renders in consumers of the dispatch context
  const dispatchValue = useMemo(() => ({
    updateScore,
    resetScore
  }), [updateScore, resetScore]);

  // The state value will change on updates, causing consumers of the state context to re-render
  const stateValue = useMemo(() => ({
    score,
    candidateData,
    history
  }), [score, candidateData, history]);

  return (
    <GlohsenScoreStateContext.Provider value={stateValue}>
      <GlohsenScoreDispatchContext.Provider value={dispatchValue}>
        {children}
      </GlohsenScoreDispatchContext.Provider>
    </GlohsenScoreStateContext.Provider>
  );
};

export default GlohsenScoreProvider;
