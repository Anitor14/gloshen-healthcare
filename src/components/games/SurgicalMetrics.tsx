import { useState, useEffect } from 'react';

interface Movement {
  position: [number, number, number];
  timestamp: number;
}

export const trackPrecision = (movements: Movement[]): number => {
  if (movements.length < 2) return 0;
  
  // Calculate standard deviation of movement positions in 3D space
  const distances: number[] = [];
  
  for (let i = 1; i < movements.length; i++) {
    const prev = movements[i - 1].position;
    const curr = movements[i].position;
    const distance = Math.sqrt(
      Math.pow(curr[0] - prev[0], 2) +
      Math.pow(curr[1] - prev[1], 2) +
      Math.pow(curr[2] - prev[2], 2)
    );
    distances.push(distance);
  }
  
  const mean = distances.reduce((a, b) => a + b, 0) / distances.length;
  const variance = distances.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / distances.length;
  return Math.sqrt(variance); // Lower is better
};

export const calculateTremor = (movements: Movement[], timeWindow: number = 1000): number => {
  // Analyze high-frequency movements within time window
  const recentMovements = movements
    .filter(m => Date.now() - m.timestamp < timeWindow);
    
  if (recentMovements.length < 2) return 0;
  
  const deltas: number[] = [];
  for (let i = 1; i < recentMovements.length; i++) {
    const prev = recentMovements[i - 1].position;
    const curr = recentMovements[i].position;
    const delta = Math.sqrt(
      Math.pow(curr[0] - prev[0], 2) +
      Math.pow(curr[1] - prev[1], 2) +
      Math.pow(curr[2] - prev[2], 2)
    );
    deltas.push(delta);
  }
  
  return deltas.reduce((a, b) => a + b, 0) / deltas.length;
};

export const useSurgicalMetrics = () => {
  const [movements, setMovements] = useState<Movement[]>([]);
  
  const recordMovement = (position: [number, number, number]) => {
    setMovements(prev => [...prev, {
      position,
      timestamp: Date.now()
    }]);
  };
  
  const precision = trackPrecision(movements);
  const tremor = calculateTremor(movements);
  
  return { precision, tremor, recordMovement, movements };
};