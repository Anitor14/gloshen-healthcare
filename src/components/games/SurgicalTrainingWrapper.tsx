// @ts-nocheck - Temporary disable for React 19/Types 18 mismatch
import React, { useState, useEffect } from 'react';
import SurgicalTrainingPrecision from './SurgicalTrainingPrecision';

interface SurgicalTrainingWrapperProps {
  // Multiplayer support
  isMultiplayer?: boolean;
  playerId?: string;
  roomId?: string;
  onGameStateChange?: (gameState: any) => void;
  multiplayerData?: any;
  
  // Platform integration
  onComplete?: (score: number, level: number) => void;
  initialLevel?: number;
  gameMode?: '2d' | '3d' | 'auto';
}

function SurgicalTrainingWrapper({
  isMultiplayer = false,
  playerId,
  roomId,
  onGameStateChange,
  multiplayerData,
  onComplete,
  initialLevel = 0,
  gameMode = 'auto'
}: SurgicalTrainingWrapperProps) {
  const [gameState, setGameState] = useState({
    level: initialLevel,
    score: 0,
    isActive: false,
    players: isMultiplayer ? [] : undefined
  });

  // Sync game state for multiplayer
  useEffect(() => {
    if (isMultiplayer && onGameStateChange) {
      onGameStateChange(gameState);
    }
  }, [gameState, isMultiplayer, onGameStateChange]);

  // Handle multiplayer data updates
  useEffect(() => {
    if (isMultiplayer && multiplayerData) {
      setGameState(prev => ({
        ...prev,
        players: multiplayerData.players || []
      }));
    }
  }, [multiplayerData, isMultiplayer]);

  const handleGameComplete = (finalScore: number, finalLevel: number) => {
    setGameState(prev => ({
      ...prev,
      score: finalScore,
      level: finalLevel,
      isActive: false
    }));

    if (onComplete) {
      onComplete(finalScore, finalLevel);
    }
  };

  // Multiplayer UI overlay
  const MultiplayerOverlay = () => {
    if (!isMultiplayer) return null;

    return (
      <div className="absolute top-4 right-4 z-20">
        <div className="bg-black/50 backdrop-blur-sm rounded-lg p-4 text-white">
          <h3 className="font-semibold mb-2">🌐 Multiplayer Session</h3>
          <p className="text-sm">Room: {roomId}</p>
          <p className="text-sm">Player: {playerId}</p>
          {gameState.players && (
            <div className="mt-2">
              <p className="text-xs text-gray-300">Active Players:</p>
              {gameState.players.map((player: any, index: number) => (
                <div key={index} className="text-xs">
                  {player.name} - Level {player.level}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full h-screen">
      <SurgicalTrainingPrecision />
      <MultiplayerOverlay />
      
      {/* Accessibility indicator */}
      <div className="absolute bottom-4 right-4 z-10">
        <div className="bg-black/30 rounded-lg px-3 py-2 text-white text-sm">
          Mode: {gameMode === 'auto' ? 'Auto-Detect' : gameMode.toUpperCase()}
        </div>
      </div>
    </div>
  );
}

export default SurgicalTrainingWrapper;
