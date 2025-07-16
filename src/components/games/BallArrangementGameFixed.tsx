import React, { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import { useSound } from '../../contexts/SoundContext';

// Surgical training imports
import { Scalpel, Forceps, Microscope } from './SurgicalTools';
import { useSurgicalMetrics } from './SurgicalMetrics';

interface ShapeConfig {
  name: string;
  positions: [number, number, number][];
}

const shapes: ShapeConfig[] = [
  { name: 'triangle', positions: [[0, 0, 0], [1, 0, 0], [0.5, Math.sqrt(3)/2, 0]] },
  { name: 'square', positions: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] },
  { name: 'pentagon', positions: [
    [0, 0, 0], [1, 0, 0], [1.5, 0.8, 0], [0.5, 1.3, 0], [-0.5, 0.8, 0]
  ]},
  { name: 'hexagon', positions: [
    [0, 0, 0], [1, 0, 0], [1.5, 0.8, 0], [1, 1.6, 0], [0, 1.6, 0], [-0.5, 0.8, 0]
  ]},
];

interface DraggableBallProps {
  position: [number, number, number];
  onDrag: (id: number, position: [number, number, number]) => void;
  isPlaced: boolean;
  targetPosition: [number, number, number];
  id: number;
}

function DraggableBall({ position, onDrag, isPlaced, targetPosition, id }: DraggableBallProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(position);

  useFrame(() => {
    if (meshRef.current && !isDragging) {
      // Smooth movement to target position when placed
      if (isPlaced && targetPosition) {
        meshRef.current.position.lerp(
          new THREE.Vector3(...targetPosition), 
          0.1
        );
      }
    }
  });

  const handlePointerDown = (event: any) => {
    event.stopPropagation();
    setIsDragging(true);
  };

  const handlePointerUp = (event: any) => {
    setIsDragging(false);
    if (onDrag && meshRef.current) {
      onDrag(id, meshRef.current.position.toArray() as [number, number, number]);
    }
  };

  const handlePointerMove = (event: any) => {
    if (isDragging && meshRef.current) {
      const newPosition: [number, number, number] = [
        event.point.x,
        event.point.y,
        event.point.z
      ];
      meshRef.current.position.set(...newPosition);
      setCurrentPosition(newPosition);
    }
  };

  return (
    <mesh
      ref={meshRef}
      position={currentPosition}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerMove={handlePointerMove}
    >
      <sphereGeometry args={[0.15, 32, 32]} />
      <meshStandardMaterial 
        color={isPlaced ? '#4CAF50' : '#2196F3'}
        emissive={isDragging ? '#333333' : '#000000'}
        roughness={0.3}
        metalness={0.1}
      />
    </mesh>
  );
}

interface TargetPositionProps {
  position: [number, number, number];
  isOccupied: boolean;
}

function TargetPosition({ position, isOccupied }: TargetPositionProps) {
  return (
    <mesh position={position}>
      <ringGeometry args={[0.2, 0.25, 32]} />
      <meshBasicMaterial 
        color={isOccupied ? '#4CAF50' : '#FFC107'} 
        transparent 
        opacity={0.6}
      />
    </mesh>
  );
}

interface Ball {
  id: number;
  position: [number, number, number];
  targetPosition: [number, number, number];
  isPlaced: boolean;
}

function BallArrangementGame() {
  const { precision, tremor, recordMovement } = useSurgicalMetrics();
  const { playClickSound } = useSound();
  
  // Game State
  const [currentLevel, setCurrentLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [gameStatus, setGameStatus] = useState<'playing' | 'completed' | 'failed'>('playing');
  const [selectedTool, setSelectedTool] = useState('scalpel');
  
  // Ball positions
  const [balls, setBalls] = useState<Ball[]>([]);
  const [targetShape, setTargetShape] = useState(shapes[0]);
  
  // Initialize balls for current level
  useEffect(() => {
    const currentShape = shapes[currentLevel] || shapes[0];
    setTargetShape(currentShape);
    
    const newBalls: Ball[] = currentShape.positions.map((_, index) => ({
      id: index,
      position: [
        (Math.random() - 0.5) * 6,
        Math.random() * 2,
        (Math.random() - 0.5) * 6
      ] as [number, number, number],
      targetPosition: currentShape.positions[index],
      isPlaced: false
    }));
    
    setBalls(newBalls);
  }, [currentLevel]);

  // Timer
  useEffect(() => {
    if (gameStatus === 'playing' && timeRemaining > 0) {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0) {
      setGameStatus('failed');
    }
  }, [timeRemaining, gameStatus]);

  const distance = (a: [number, number, number], b: [number, number, number]) => {
    return Math.sqrt(
      Math.pow(a[0] - b[0], 2) +
      Math.pow(a[1] - b[1], 2) +
      Math.pow(a[2] - b[2], 2)
    );
  };

  const handleBallDrag = (ballId: number, newPosition: [number, number, number]) => {
    recordMovement(newPosition);
    
    setBalls(prevBalls => {
      const updatedBalls = prevBalls.map(ball => {
        if (ball.id === ballId) {
          const distanceToTarget = distance(newPosition, ball.targetPosition);
          const isPlaced = distanceToTarget < 0.5;
          
          if (isPlaced && !ball.isPlaced) {
            playClickSound();
            const accuracyBonus = Math.max(0, 100 - Math.floor(distanceToTarget * 50));
            const precisionBonus = Math.max(0, 50 - Math.floor(tremor * 10));
            setScore(prev => prev + 100 + accuracyBonus + precisionBonus);
          }
          
          return {
            ...ball,
            position: newPosition,
            isPlaced
          };
        }
        return ball;
      });
      
      // Check if all balls are placed
      const allPlaced = updatedBalls.every(ball => ball.isPlaced);
      if (allPlaced && gameStatus === 'playing') {
        if (currentLevel < shapes.length - 1) {
          setTimeout(() => {
            setCurrentLevel(prev => prev + 1);
            setTimeRemaining(60);
          }, 1000);
        } else {
          setGameStatus('completed');
        }
      }
      
      return updatedBalls;
    });
  };

  const resetGame = () => {
    setCurrentLevel(0);
    setScore(0);
    setTimeRemaining(60);
    setGameStatus('playing');
  };

  return (
    <div className="w-full h-screen bg-gradient-to-b from-blue-50 to-blue-100">
      {/* UI Header */}
      <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-center">
        <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 shadow-lg">
          <h2 className="text-xl font-bold text-blue-800 mb-2">Surgical Precision Training</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-semibold">Level:</span> {currentLevel + 1}/{shapes.length}
            </div>
            <div>
              <span className="font-semibold">Score:</span> {score}
            </div>
            <div>
              <span className="font-semibold">Time:</span> {timeRemaining}s
            </div>
            <div>
              <span className="font-semibold">Shape:</span> {targetShape.name}
            </div>
          </div>
        </div>
        
        <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 shadow-lg">
          <h3 className="font-semibold text-gray-700 mb-2">Performance Metrics</h3>
          <div className="grid grid-cols-1 gap-2 text-sm">
            <div>
              <span className="font-medium">Precision:</span> 
              <span className={`ml-2 ${precision < 0.5 ? 'text-green-600' : precision < 1.0 ? 'text-yellow-600' : 'text-red-600'}`}>
                {precision.toFixed(3)}
              </span>
            </div>
            <div>
              <span className="font-medium">Tremor:</span> 
              <span className={`ml-2 ${tremor < 0.1 ? 'text-green-600' : tremor < 0.3 ? 'text-yellow-600' : 'text-red-600'}`}>
                {tremor.toFixed(3)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tool Selection */}
      <div className="absolute bottom-4 left-4 z-10">
        <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 shadow-lg">
          <h3 className="font-semibold mb-2">Surgical Tools</h3>
          <div className="flex space-x-2">
            {['scalpel', 'forceps', 'microscope'].map(tool => (
              <button
                key={tool}
                onClick={() => setSelectedTool(tool)}
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  selectedTool === tool 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {tool.charAt(0).toUpperCase() + tool.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Game Status Overlay */}
      {gameStatus !== 'playing' && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
          <div className="bg-white rounded-xl p-8 text-center shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">
              {gameStatus === 'completed' ? '🎉 Excellent Work!' : '⏰ Time Up!'}
            </h2>
            <p className="text-gray-600 mb-4">
              {gameStatus === 'completed' 
                ? `You completed all ${shapes.length} levels with a score of ${score}!`
                : `You reached level ${currentLevel + 1} with a score of ${score}.`
              }
            </p>
            <div className="mb-6">
              <div className="text-sm text-gray-500">Final Performance:</div>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div>Precision: {precision.toFixed(3)}</div>
                <div>Tremor: {tremor.toFixed(3)}</div>
              </div>
            </div>
            <button
              onClick={resetGame}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Play Again
            </button>
          </div>
        </div>
      )}

      {/* 3D Canvas */}
      <Canvas camera={{ position: [5, 5, 5], fov: 60 }}>
        <ambientLight intensity={0.6} />
        <directionalLight 
          position={[10, 10, 5]} 
          intensity={1}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        
        {/* Target Position Indicators */}
        {targetShape.positions.map((pos, index) => (
          <TargetPosition 
            key={index}
            position={pos}
            isOccupied={balls[index]?.isPlaced || false}
          />
        ))}
        
        {/* Draggable Balls */}
        {balls.map(ball => (
          <DraggableBall
            key={ball.id}
            id={ball.id}
            position={ball.position}
            targetPosition={ball.targetPosition}
            isPlaced={ball.isPlaced}
            onDrag={handleBallDrag}
          />
        ))}
        
        {/* Selected Surgical Tool Indicator */}
        {selectedTool === 'scalpel' && <Scalpel position={[3, 2, 3]} />}
        {selectedTool === 'forceps' && <Forceps position={[3, 2, 3]} />}
        {selectedTool === 'microscope' && <Microscope position={[3, 2, 3]} />}
        
        {/* Level Text */}
        <Text
          position={[0, 3, 0]}
          fontSize={0.5}
          color="#2563EB"
          anchorX="center"
          anchorY="middle"
        >
          Arrange balls to form: {targetShape.name}
        </Text>
        
        <OrbitControls 
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          maxDistance={10}
          minDistance={3}
        />
      </Canvas>
    </div>
  );
}

export default BallArrangementGame;
