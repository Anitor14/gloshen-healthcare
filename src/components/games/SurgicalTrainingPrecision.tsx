// @ts-nocheck - Temporary disable for React 19/Types 18 mismatch
import React, { useState, useEffect, useRef, useCallback, Suspense, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import { useSound } from '../../contexts/SoundContext';
import { useNavigate } from 'react-router-dom';

// Enhanced imports for performance and analytics
import { Scalpel, Forceps, Microscope } from './SurgicalTools';
import { useSurgicalMetrics } from './SurgicalMetrics';
import { webglDetector, WEBGL } from '../../utils/WebGLDetector';
import { performanceMonitor } from '../../utils/PerformanceMonitor';
import { gameAnalytics } from '../../utils/GameAnalytics';
import { multiplayerManager } from '../../utils/MultiplayerManager';
import { curriculumGenerator } from '../../utils/CurriculumGenerator';

// Lazy load 2D version for performance with error handling
const SurgicalTrainingPrecision2D = React.lazy(() => 
  import('./SurgicalTrainingPrecision2D').catch(error => {
    console.error('Failed to load 2D game component:', error);
    gameAnalytics.trackError(error, 'Component Loading');
    // Return a fallback component
    return Promise.resolve({
      default: () => (
        <div className="w-full h-screen bg-gradient-to-br from-red-900 to-red-700 flex items-center justify-center">
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 text-center text-white">
            <h2 className="text-2xl font-bold mb-4">⚠️ Loading Error</h2>
            <p className="mb-4">Failed to load 2D game mode. Please refresh the page.</p>
            <button onClick={() => window.location.reload()} className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-lg">
              Refresh
            </button>
          </div>
        </div>
      )
    });
  })
);

// Enhanced device capability detection with caching and error handling
const detectDeviceCapabilities = () => {
  try {
    return webglDetector.detectDeviceCapabilities();
  } catch (error) {
    console.error('Device detection failed:', error);
    gameAnalytics.trackError(error as Error, 'Device Detection');
    
    // Fallback detection
    return {
      isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
      isLowEnd: true,
      hasWebGL: false,
      hasWebGL2: false,
      recommendedMode: '2d' as const,
      maxTextureSize: 512,
      maxVertexAttributes: 8,
      performanceScore: 20,
      memoryLimit: 256
    };
  }
};

// WebGL availability check with user-friendly error handling
const checkWebGLSupport = () => {
  if (!WEBGL.isWebGLAvailable()) {
    webglDetector.showWebGLError();
    gameAnalytics.trackEvent('webgl_unavailable', {
      userAgent: navigator.userAgent,
      platform: navigator.platform
    });
    return false;
  }
  return true;
};

// Game Error Boundary Component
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
    console.error('Game Error Boundary:', error, errorInfo);
    gameAnalytics.trackError(error, 'Game Error Boundary');
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-screen bg-gradient-to-br from-red-900 to-red-700 flex items-center justify-center">
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 text-center text-white max-w-md">
            <h2 className="text-2xl font-bold mb-4">⚠️ Game Error</h2>
            <p className="mb-4">
              An unexpected error occurred: {this.state.error?.message}
            </p>
            <p className="mb-6 text-sm opacity-80">
              The game will restart automatically to ensure the best experience.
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
                Restart Game
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

interface ShapeConfig {
  name: string;
  positions: [number, number, number][];
  balls: number;
  time: number;
  hint: string;
  surgicalContext: string;
  difficulty: 'basic' | 'intermediate' | 'advanced' | 'expert';
  requires3D: boolean;
}

// Progressive surgical training levels
const SURGICAL_LEVELS: ShapeConfig[] = [
  // Basic Coordination Training
  { name: 'triangle', positions: [[0, 0, 0], [1, 0, 0], [0.5, Math.sqrt(3)/2, 0]], balls: 3, time: 15, hint: 'Form an equilateral triangle', surgicalContext: 'Essential for trocar placement in laparoscopic surgery', difficulty: 'basic', requires3D: false },
  { name: 'square', positions: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], balls: 4, time: 15, hint: 'Form a perfect square', surgicalContext: 'Mimics optimal suturing spacing patterns', difficulty: 'basic', requires3D: false },
  { name: 'diamond', positions: [[0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0]], balls: 4, time: 12, hint: 'Form a diamond shape', surgicalContext: 'Used in microsurgical anastomosis techniques', difficulty: 'basic', requires3D: false },
  
  // Intermediate Precision Training
  { name: 'pentagon', positions: [
    [0, 1, 0], [0.95, 0.31, 0], [0.59, -0.81, 0], [-0.59, -0.81, 0], [-0.95, 0.31, 0]
  ], balls: 5, time: 12, hint: 'Form a regular pentagon', surgicalContext: 'Reflects surgical team positioning around OR table', difficulty: 'intermediate', requires3D: false },
  { name: 'hexagon', positions: [
    [0, 1, 0], [0.87, 0.5, 0], [0.87, -0.5, 0], [0, -1, 0], [-0.87, -0.5, 0], [-0.87, 0.5, 0]
  ], balls: 6, time: 12, hint: 'Form a regular hexagon', surgicalContext: 'Fundamental in tissue engineering scaffolds', difficulty: 'intermediate', requires3D: false },
  { name: 'octagon', positions: [
    [0, 1, 0], [0.71, 0.71, 0], [1, 0, 0], [0.71, -0.71, 0], [0, -1, 0], [-0.71, -0.71, 0], [-1, 0, 0], [-0.71, 0.71, 0]
  ], balls: 8, time: 10, hint: 'Form a regular octagon', surgicalContext: 'Advanced spatial coordination for complex procedures', difficulty: 'intermediate', requires3D: false },
  
  // Advanced Pattern Recognition
  { name: 'star', positions: [
    [0, 1, 0], [0.2, 0.2, 0], [0.95, 0.31, 0], [0.4, -0.1, 0], [0.59, -0.81, 0], 
    [0, -0.4, 0], [-0.59, -0.81, 0], [-0.4, -0.1, 0], [-0.95, 0.31, 0], [-0.2, 0.2, 0]
  ], balls: 10, time: 10, hint: 'Form a 5-pointed star', surgicalContext: 'Used in complex fracture fixation patterns', difficulty: 'advanced', requires3D: false },
  { name: 'spiral', positions: [
    [0, 0, 0], [0.3, 0.1, 0], [0.4, 0.4, 0], [0, 0.6, 0], [-0.5, 0.3, 0], [-0.6, -0.2, 0], [-0.2, -0.7, 0]
  ], balls: 7, time: 8, hint: 'Form an expanding spiral', surgicalContext: 'Develops fluid motion control for delicate procedures', difficulty: 'advanced', requires3D: false },
  
  // Expert 3D Manipulation
  { name: 'pyramid', positions: [
    [-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], [0, 0, 0.8]
  ], balls: 5, time: 8, hint: 'Form a pyramid base with apex', surgicalContext: 'Models surgical decision-making hierarchy', difficulty: 'expert', requires3D: true },
  { name: 'cube', positions: [
    [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5],
    [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]
  ], balls: 8, time: 8, hint: 'Form a cube with 8 vertices', surgicalContext: 'Represents 3D spatial reasoning in robotic surgery', difficulty: 'expert', requires3D: true },
  
  // Master Level: Surgical Tool Precision
  { name: 'surgical_cut', positions: [[0, 0, 0]], balls: 0, time: 10, hint: 'Perform precise incision without tremor', surgicalContext: 'Master surgical precision with scalpel control', difficulty: 'expert', requires3D: true }
];

interface DraggableBallProps {
  position: [number, number, number];
  onDrag: (id: number, position: [number, number, number]) => void;
  onDragStart: (id: number) => void;
  onDragEnd: (id: number) => void;
  isPlaced: boolean;
  targetPosition: [number, number, number];
  id: number;
  isDropping?: boolean;
  use2D?: boolean;
  isDraggingAnyBall: boolean;
  draggedBallId: number | null;
}

function DraggableBall({ 
  position, 
  onDrag, 
  onDragStart, 
  onDragEnd, 
  isPlaced, 
  targetPosition, 
  id, 
  isDropping, 
  use2D, 
  isDraggingAnyBall,
  draggedBallId
}: DraggableBallProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(position);
  const [hasDropped, setHasDropped] = useState(false);
  const [velocity, setVelocity] = useState({ x: 0, y: 0, z: 0 });
  const [isBouncing, setIsBouncing] = useState(false);
  const [bounceCount, setBounceCount] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // Ball colors for better visual distinction
  const ballColors = [
    '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', 
    '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43'
  ];

  useFrame((state, delta) => {
    if (meshRef.current) {
      // Realistic dropping animation with bounce physics
      if (isDropping && !hasDropped) {
        const gravity = -9.8;
        const bounceDamping = 0.7;
        const groundLevel = position[1];
        
        // Apply gravity
        setVelocity(prev => ({
          ...prev,
          y: prev.y + gravity * delta * 2 // Faster fall
        }));
        
        // Update position
        meshRef.current.position.y += velocity.y * delta;
        
        // Bounce logic
        if (meshRef.current.position.y <= groundLevel && velocity.y < 0) {
          meshRef.current.position.y = groundLevel;
          setVelocity(prev => ({
            ...prev,
            y: Math.abs(prev.y) * bounceDamping
          }));
          setBounceCount(prev => prev + 1);
          setIsBouncing(true);
          
          // Stop bouncing after a few bounces or when velocity is very low
          if (bounceCount > 3 || Math.abs(velocity.y) < 0.5) {
            setVelocity({ x: 0, y: 0, z: 0 });
            setHasDropped(true);
            setIsBouncing(false);
          }
        }
      }
      
      // Smooth magnetic attraction to target when placed
      if (!isDragging && isPlaced && targetPosition) {
        const targetVector = new THREE.Vector3(...targetPosition);
        const currentPos = meshRef.current.position.clone();
        const distance = currentPos.distanceTo(targetVector);
        
        // Smooth interpolation with easing
        const lerpFactor = Math.min(0.15, distance * 0.3);
        meshRef.current.position.lerp(targetVector, lerpFactor);
        
        // Add a gentle scaling effect when snapping into place
        if (distance < 0.1) {
          const scale = 1 + Math.sin(state.clock.elapsedTime * 8) * 0.02;
          meshRef.current.scale.setScalar(scale);
        }
      }

      // Gentle floating animation when not dragging (only if not bouncing)
      if (!isDragging && !isDropping && hasDropped && !isBouncing && !isPlaced) {
        meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime + id) * 0.05;
      }
      
      // Hover effect when dragging
      if (isDragging && !use2D) {
        const hoverHeight = 0.3;
        meshRef.current.position.y = Math.max(meshRef.current.position.y, position[1] + hoverHeight);
      }
    }
  });

  const handlePointerDown = (event: any) => {
    if (!hasDropped || isBouncing || isDraggingAnyBall) return;
    event.stopPropagation();
    
    setIsDragging(true);
    onDragStart(id);
    
    // Update cursor immediately
    document.body.style.cursor = 'grabbing';
    
    // Add smooth pickup effect
    if (meshRef.current) {
      meshRef.current.scale.setScalar(1.1);
    }
    
    // Prevent camera controls during drag
    event.target.setPointerCapture?.(event.pointerId);
  };

  const handlePointerUp = (event: any) => {
    if (!isDragging) return;
    
    setIsDragging(false);
    onDragEnd(id);
    
    // Reset cursor
    document.body.style.cursor = 'default';
    
    // Reset scale with smooth transition
    if (meshRef.current) {
      meshRef.current.scale.setScalar(1);
    }
    
    if (onDrag && meshRef.current) {
      const pos = meshRef.current.position;
      onDrag(id, [pos.x, pos.y, use2D ? 0 : pos.z] as [number, number, number]);
    }
    
    // Release pointer capture
    event.target.releasePointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: any) => {
    if (isDragging && meshRef.current && hasDropped && !isBouncing) {
      // Prevent event bubbling to camera controls
      event.stopPropagation();
      
      // Smooth movement with slight delay for more natural feel
      const targetX = event.point.x;
      const targetY = event.point.y;
      const targetZ = use2D ? 0 : event.point.z;
      
      meshRef.current.position.x += (targetX - meshRef.current.position.x) * 0.8;
      meshRef.current.position.y += (targetY - meshRef.current.position.y) * 0.8;
      if (!use2D) {
        meshRef.current.position.z += (targetZ - meshRef.current.position.z) * 0.8;
      }
      
      setCurrentPosition([meshRef.current.position.x, meshRef.current.position.y, use2D ? 0 : meshRef.current.position.z]);
    }
  };

  const handlePointerEnter = () => {
    if (hasDropped && !isBouncing && !isDraggingAnyBall) {
      setIsHovered(true);
      document.body.style.cursor = isDragging ? 'grabbing' : 'grab';
      if (meshRef.current) {
        meshRef.current.scale.setScalar(1.05);
      }
    } else if (isDraggingAnyBall && id !== draggedBallId) {
      // Don't allow interaction with other balls while dragging
      document.body.style.cursor = 'not-allowed';
    }
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    if (!isDragging) {
      document.body.style.cursor = 'default';
    }
    if (meshRef.current && !isDragging) {
      meshRef.current.scale.setScalar(1);
    }
  };

  return (
    <mesh
      ref={meshRef}
      position={[currentPosition[0], currentPosition[1] + (isDropping && !hasDropped ? 5 : 0), currentPosition[2]]}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      scale={isDragging ? [1.2, 1.2, 1.2] : isHovered ? [1.05, 1.05, 1.05] : [1, 1, 1]}
    >
      <sphereGeometry args={[0.15, 32, 32]} />
      <meshStandardMaterial 
        color={isPlaced ? '#4CAF50' : ballColors[id % ballColors.length]}
        emissive={isDragging ? '#333333' : isPlaced ? '#004d25' : isHovered ? '#222222' : '#000000'}
        roughness={0.3}
        metalness={0.1}
        transparent={isBouncing}
        opacity={isBouncing ? 0.8 : 1}
      />
      {/* Enhanced glow effect when placed correctly */}
      {isPlaced && (
        <pointLight
          color="#4CAF50"
          intensity={0.8}
          distance={3}
          position={[0, 0, 0]}
        />
      )}
      {/* Hover glow effect */}
      {isHovered && !isPlaced && !isDragging && (
        <pointLight
          color="#ffffff"
          intensity={0.3}
          distance={2}
          position={[0, 0, 0]}
        />
      )}
      {/* Dragging glow effect */}
      {isDragging && (
        <pointLight
          color="#00bfff"
          intensity={0.6}
          distance={3}
          position={[0, 0, 0]}
        />
      )}
      {/* Bouncing particle effect */}
      {isBouncing && (
        <pointLight
          color="#ffd700"
          intensity={0.5}
          distance={2}
          position={[0, 0.2, 0]}
        />
      )}
    </mesh>
  );
}

interface TargetPositionProps {
  position: [number, number, number];
  isOccupied: boolean;
  difficulty: 'basic' | 'intermediate' | 'advanced' | 'expert';
  use2D?: boolean;
}

function TargetPosition({ position, isOccupied, difficulty, use2D }: TargetPositionProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  
  // Different colors based on difficulty
  const difficultyColors = {
    basic: '#4CAF50',
    intermediate: '#FF9800', 
    advanced: '#E91E63',
    expert: '#9C27B0'
  };

  const baseColor = isOccupied ? '#4CAF50' : difficultyColors[difficulty];

  useFrame((state) => {
    if (ringRef.current && !isOccupied) {
      // Subtle pulsing animation for unoccupied targets
      const pulse = Math.sin(state.clock.elapsedTime * 2) * 0.1 + 0.9;
      ringRef.current.scale.setScalar(pulse);
      
      // Rotating inner ring for better visual appeal
      if (innerRingRef.current) {
        innerRingRef.current.rotation.z = state.clock.elapsedTime * 0.5;
      }
    }
    
    // Celebration effect when occupied
    if (isOccupied && ringRef.current) {
      const celebration = Math.sin(state.clock.elapsedTime * 4) * 0.05 + 1.05;
      ringRef.current.scale.setScalar(celebration);
    }
  });

  return (
    <group position={[position[0], position[1], use2D ? 0 : position[2]]}>
      {/* Main target ring */}
      <mesh ref={ringRef}>
        <ringGeometry args={[0.2, 0.25, 32]} />
        <meshBasicMaterial 
          color={baseColor}
          transparent 
          opacity={isOccupied ? 0.9 : 0.7}
        />
      </mesh>
      
      {/* Inner precision circle */}
      <mesh ref={innerRingRef} position={[0, 0, 0.01]}>
        <ringGeometry args={[0.08, 0.12, 16]} />
        <meshBasicMaterial 
          color={baseColor}
          transparent 
          opacity={0.4}
        />
      </mesh>
      
      {/* Center dot for precision targeting */}
      <mesh position={[0, 0, 0.02]}>
        <circleGeometry args={[0.05, 16]} />
        <meshBasicMaterial 
          color={baseColor}
          transparent 
          opacity={isOccupied ? 0.8 : 0.3}
        />
      </mesh>
      
      {/* Magnetic field effect when not occupied */}
      {!isOccupied && (
        <mesh position={[0, 0, -0.01]}>
          <ringGeometry args={[0.3, 0.35, 32]} />
          <meshBasicMaterial 
            color={baseColor}
            transparent 
            opacity={0.2}
          />
        </mesh>
      )}
      
      {/* Success glow effect when occupied */}
      {isOccupied && (
        <pointLight
          color={baseColor}
          intensity={0.6}
          distance={4}
          position={[0, 0, 0.5]}
        />
      )}
    </group>
  );
}

interface Ball {
  id: number;
  position: [number, number, number];
  targetPosition: [number, number, number];
  isPlaced: boolean;
}

// Surgical Cut Component for advanced training
function SurgicalCutTraining({ onComplete, use2D }: { onComplete: (success: boolean) => void, use2D?: boolean }) {
  const lineRef = useRef<THREE.BufferGeometry>(null);
  const [cutPoints, setCutPoints] = useState<THREE.Vector3[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);
  const [tremor, setTremor] = useState(0);

  const handlePointerDown = (event: any) => {
    setIsDrawing(true);
    setStartTime(Date.now());
    setCutPoints([new THREE.Vector3(event.point.x, event.point.y, use2D ? 0 : event.point.z)]);
  };

  const handlePointerMove = (event: any) => {
    if (isDrawing) {
      const newPoint = new THREE.Vector3(event.point.x, event.point.y, use2D ? 0 : event.point.z);
      setCutPoints(prev => {
        const newPoints = [...prev, newPoint];
        
        // Calculate tremor based on deviation from straight line
        if (newPoints.length > 2) {
          const start = newPoints[0];
          const end = newPoint;
          const middle = newPoints[Math.floor(newPoints.length / 2)];
          
          // Calculate deviation from straight line using Vector3 methods
          const lineVector = end.clone().sub(start);
          const startToMiddle = middle.clone().sub(start);
          const projection = startToMiddle.projectOnVector(lineVector);
          const distance = startToMiddle.sub(projection).length();
          setTremor(distance);
        }
        
        return newPoints;
      });
    }
  };

  const handlePointerUp = () => {
    setIsDrawing(false);
    const duration = Date.now() - startTime;
    const success = duration > 2000 && tremor < 0.1 && cutPoints.length > 10;
    setTimeout(() => onComplete(success), 500);
  };

  useFrame(() => {
    if (lineRef.current && cutPoints.length > 1) {
      const positions = new Float32Array(cutPoints.length * 3);
      cutPoints.forEach((point, i) => {
        positions[i * 3] = point.x;
        positions[i * 3 + 1] = point.y;
        positions[i * 3 + 2] = point.z;
      });
      lineRef.current.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    }
  });

  return (
    <group>
      {/* Cutting surface */}
      <mesh 
        position={[0, 0, 0]}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <planeGeometry args={[4, 2]} />
        <meshStandardMaterial 
          color="#ffcccb" 
          transparent 
          opacity={0.7}
        />
      </mesh>
      
      {/* Cut line */}
      {cutPoints.length > 1 && (
        <line>
          <bufferGeometry ref={lineRef} />
          <lineBasicMaterial color={tremor > 0.1 ? "#ff0000" : "#00ff00"} linewidth={3} />
        </line>
      )}
      
      {/* Tremor indicator */}
      <Text
        position={[0, 1.5, 0]}
        fontSize={0.2}
        color={tremor > 0.1 ? "#ff0000" : "#00ff00"}
      >
        Tremor: {tremor.toFixed(3)} {tremor > 0.1 ? "- Too High!" : "- Excellent!"}
      </Text>
    </group>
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
  isGameComplete 
}: {
  isVisible: boolean;
  level: number;
  score: number;
  timeBonus: number;
  onReplay: () => void;
  onNext: () => void;
  isGameComplete: boolean;
}) {
  if (!isVisible) return null;

  return (
    <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-30">
      <div className="bg-gradient-to-br from-blue-600 to-purple-700 text-white rounded-xl p-8 text-center shadow-2xl max-w-md mx-4">
        <h2 className="text-3xl font-bold mb-4">
          {isGameComplete ? '🏆 SURGICAL MASTERY ACHIEVED!' : '🎯 SURGICAL PRECISION!'}
        </h2>
        <div className="mb-6">
          <p className="text-lg mb-2">
            {isGameComplete 
              ? `Congratulations! You've completed all surgical training levels!`
              : `Level ${level + 1} completed with surgical precision!`
            }
          </p>
          <div className="bg-black/20 rounded-lg p-4 mb-4">
            <p className="text-xl font-bold text-green-300">Score: +{score}</p>
            {timeBonus > 0 && (
              <p className="text-lg text-yellow-300">Time Bonus: +{timeBonus}s for next level</p>
            )}
          </div>
        </div>
        <div className="flex gap-4 justify-center">
          <button
            onClick={onReplay}
            className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
          >
            REPLAY LEVEL
          </button>
          {!isGameComplete && (
            <button
              onClick={onNext}
              className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
            >
              NEXT LEVEL
            </button>
          )}
        </div>
      </div>
    </div>
  );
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

function SurgicalTrainingPrecision({ 
  forceMode, 
  isMultiplayer = false,
  multiplayerProps 
}: { 
  forceMode?: '2d' | '3d',
  isMultiplayer?: boolean,
  multiplayerProps?: any 
}) {
  const { precision, tremor, recordMovement } = useSurgicalMetrics();
  const { playClickSound } = useSound();
  const navigate = useNavigate();
  
  // Enhanced device detection with error handling
  const [deviceCapabilities] = useState(() => {
    try {
      return detectDeviceCapabilities();
    } catch (error) {
      console.error('Device capabilities detection failed:', error);
      gameAnalytics.trackError(error as Error, 'Device Capabilities');
      return {
        isMobile: true,
        isLowEnd: true,
        hasWebGL: false,
        hasWebGL2: false,
        recommendedMode: '2d' as const,
        maxTextureSize: 512,
        maxVertexAttributes: 8,
        performanceScore: 20,
        memoryLimit: 256
      };
    }
  });
  
  const defaultMode: '2d' | '3d' = useMemo(() => {
    return forceMode || deviceCapabilities.recommendedMode;
  }, [forceMode, deviceCapabilities.recommendedMode]);
  
  const [renderMode, setRenderMode] = useState<'2d' | '3d'>(defaultMode);
  
  // Enhanced game state with performance tracking
  const [currentLevel, setCurrentLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(15);
  const [gameStatus, setGameStatus] = useState<'playing' | 'completed' | 'failed' | 'starting' | 'loading'>('loading');
  const [selectedTool, setSelectedTool] = useState('scalpel');
  const [timeBonus, setTimeBonus] = useState(0);
  const [showLevelComplete, setShowLevelComplete] = useState(false);
  const [use2D, setUse2D] = useState(renderMode === '2d');
  const [ballsDropping, setBallsDropping] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [showHomeDialog, setShowHomeDialog] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [performanceMetrics, setPerformanceMetrics] = useState<any>(null);
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  
  // Camera and interaction control state
  const [cameraControlMode, setCameraControlMode] = useState<'mouse' | 'keyboard'>('mouse');
  const [isDraggingAnyBall, setIsDraggingAnyBall] = useState(false);
  const [draggedBallId, setDraggedBallId] = useState<number | null>(null);
  const [showControlsHelp, setShowControlsHelp] = useState(false);
  const cameraControlsRef = useRef<any>(null);
  
  // Ball positions
  const [balls, setBalls] = useState<Ball[]>([]);
  const [targetShape, setTargetShape] = useState(SURGICAL_LEVELS[0]);

  // Keyboard controls for camera movement
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (gameStatus !== 'playing' || use2D) return;
      
      const moveStep = 0.5;
      const rotateStep = 0.1;
      
      if (cameraControlsRef.current) {
        const controls = cameraControlsRef.current;
        
        switch (event.key.toLowerCase()) {
          case 'w':
          case 'arrowup':
            controls.object.position.z -= moveStep;
            controls.update();
            break;
          case 's':
          case 'arrowdown':
            controls.object.position.z += moveStep;
            controls.update();
            break;
          case 'a':
          case 'arrowleft':
            controls.object.position.x -= moveStep;
            controls.update();
            break;
          case 'd':
          case 'arrowright':
            controls.object.position.x += moveStep;
            controls.update();
            break;
          case 'q':
            controls.object.position.y += moveStep;
            controls.update();
            break;
          case 'e':
            controls.object.position.y -= moveStep;
            controls.update();
            break;
          case 'r':
            // Reset camera position
            controls.reset();
            break;
          case 'c':
            // Toggle camera control mode
            setCameraControlMode(prev => prev === 'mouse' ? 'keyboard' : 'mouse');
            break;
          case 'h':
            // Toggle help
            setShowControlsHelp(prev => !prev);
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStatus, use2D]);

  // Auto-switch to keyboard mode when dragging balls
  useEffect(() => {
    if (isDraggingAnyBall) {
      setCameraControlMode('keyboard');
    }
  }, [isDraggingAnyBall]);

  // Performance monitoring setup
  useEffect(() => {
    const startTime = performance.now();
    performanceMonitor.startMonitoring();
    
    const unsubscribe = performanceMonitor.subscribe((metrics) => {
      setPerformanceMetrics(metrics);
      
      // Auto-optimize if performance is poor
      if (metrics.fps < 30 && renderMode === '3d') {
        console.warn('Low FPS detected, suggesting 2D mode');
        gameAnalytics.trackEvent('performance_issue', {
          fps: metrics.fps,
          memoryUsage: metrics.memoryUsage,
          autoOptimized: true,
          sessionId
        });
      }
    });

    // Track initial load time and session start
    gameAnalytics.trackEvent('game_load_start', {
      renderMode,
      sessionId,
      deviceCapabilities: {
        hasWebGL: deviceCapabilities.hasWebGL,
        performanceScore: deviceCapabilities.performanceScore,
        isMobile: deviceCapabilities.isMobile
      }
    });

    return () => {
      unsubscribe();
      performanceMonitor.stopMonitoring();
      
      const loadTime = performance.now() - startTime;
      gameAnalytics.trackEvent('game_load_complete', {
        loadTime,
        renderMode
      });
    };
  }, [renderMode, deviceCapabilities]);

  // Game initialization with progress tracking
  useEffect(() => {
    const initializeGame = async () => {
      try {
        setLoadProgress(10);
        
        // Check WebGL support
        if (renderMode === '3d' && !checkWebGLSupport()) {
          setRenderMode('2d');
          setUse2D(true);
        }
        setLoadProgress(30);
        
        // Initialize analytics
        gameAnalytics.setEnabled(true);
        setLoadProgress(50);
        
        // Preload assets (simulated)
        await new Promise(resolve => setTimeout(resolve, 100));
        setLoadProgress(80);
        
        // Final initialization
        setGameStatus('starting');
        setLoadProgress(100);
        
        gameAnalytics.trackEvent('game_initialized', {
          renderMode,
          level: currentLevel
        });
        
      } catch (error) {
        console.error('Game initialization failed:', error);
        gameAnalytics.trackError(error as Error, 'Game Initialization');
        setGameStatus('failed');
      }
    };

    initializeGame();
  }, []);

  // Helper function for render mode checks with memoization
  const isRenderMode2D = useCallback(() => renderMode === '2d', [renderMode]);
  const isRenderMode3D = useCallback(() => renderMode === '3d', [renderMode]);

  // Auto-detect device capabilities for 2D/3D mode
  useEffect(() => {
    if (!forceMode) {
      setUse2D(!deviceCapabilities.hasWebGL || deviceCapabilities.isLowEnd);
      setRenderMode(deviceCapabilities.recommendedMode as '2d' | '3d');
    }
  }, [forceMode, deviceCapabilities]);

  // Initialize balls for current level with drop animation
  const initializeBalls = useCallback(() => {
    const currentShape = SURGICAL_LEVELS[currentLevel];
    setTargetShape(currentShape);
    
    if (currentShape.name === 'surgical_cut') {
      setBalls([]);
      return;
    }
    
    setBallsDropping(true);
    const newBalls: Ball[] = currentShape.positions.map((targetPos, index) => ({
      id: index,
      position: [
        (Math.random() - 0.5) * 4,
        Math.random() * 2 + 3, // Start higher for drop effect
        use2D ? 0 : (Math.random() - 0.5) * 2
      ] as [number, number, number],
      targetPosition: [
        targetPos[0] * 1.5, // Scale up positions
        targetPos[1] * 1.5,
        use2D ? 0 : targetPos[2] * 1.5
      ] as [number, number, number],
      isPlaced: false
    }));
    
    setBalls(newBalls);
    
    // Stop dropping animation after balls settle
    setTimeout(() => setBallsDropping(false), 3000); // Extended time for bouncing
  }, [currentLevel, use2D]);

  // Load level with enhanced analytics
  const loadLevel = useCallback(() => {
    const currentShape = SURGICAL_LEVELS[currentLevel];
    const baseTime = currentShape.time;
    const totalTime = Math.max(baseTime, baseTime + timeBonus);
    
    setTimeRemaining(totalTime);
    setGameStatus('playing');
    setShowLevelComplete(false);
    initializeBalls();
    
    gameAnalytics.trackEvent('level_loaded', {
      level: currentLevel,
      shape: currentShape.name,
      difficulty: currentShape.difficulty,
      timeLimit: totalTime,
      sessionId
    });
    
    // Reset time bonus after using it
    setTimeBonus(0);
  }, [currentLevel, timeBonus, initializeBalls, sessionId]);

  // Timer effect with enhanced analytics
  useEffect(() => {
    if (gameStatus === 'playing' && timeRemaining > 0) {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0 && gameStatus === 'playing') {
      setGameStatus('failed');
      gameAnalytics.trackEvent('level_failed', {
        level: currentLevel,
        score,
        reason: 'timeout',
        sessionId
      });
    }
  }, [timeRemaining, gameStatus, currentLevel, score, sessionId]);

  // Update render mode with analytics
  useEffect(() => {
    setUse2D(isRenderMode2D());
    gameAnalytics.trackEvent('render_mode_change', { 
      mode: renderMode,
      reason: 'user_selection'
    });
  }, [isRenderMode2D, renderMode]);

  // Load level effect - moved before conditional returns to comply with Rules of Hooks
  useEffect(() => {
    const currentShape = SURGICAL_LEVELS[currentLevel];
    setTargetShape(currentShape);
    
    if (currentShape.name === 'surgical_cut') {
      setBalls([]);
      return;
    }
    
    setBallsDropping(true);
    const newBalls: Ball[] = currentShape.positions.map((targetPos, index) => ({
      id: index,
      position: [
        (Math.random() - 0.5) * 4,
        Math.random() * 2 + 3, // Start higher for drop effect
        use2D ? 0 : (Math.random() - 0.5) * 2
      ] as [number, number, number],
      targetPosition: [
        targetPos[0] * 1.5, // Scale up positions
        targetPos[1] * 1.5,
        use2D ? 0 : targetPos[2] * 1.5
      ] as [number, number, number],
      isPlaced: false
    }));
    
    setBalls(newBalls);
    
    // Stop dropping animation after balls settle
    setTimeout(() => setBallsDropping(false), 3000); // Extended time for bouncing
  }, [currentLevel, use2D]);

  // Enhanced loading screen
  if (gameStatus === 'loading') {
    return (
      <div className="w-full h-screen bg-gradient-to-br from-slate-900 to-blue-900 flex items-center justify-center">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 text-center shadow-2xl max-w-md mx-4 border border-white/20">
          <h2 className="text-2xl font-bold text-white mb-4">🏥 Loading Surgical Trainer</h2>
          <div className="w-full bg-gray-700 rounded-full h-3 mb-4">
            <div 
              className="bg-blue-600 h-3 rounded-full transition-all duration-300"
              style={{ width: `${loadProgress}%` }}
            ></div>
          </div>
          <p className="text-white/80">{loadProgress}% Complete</p>
          <div className="mt-4 text-xs text-white/60">
            Optimizing for {deviceCapabilities.isMobile ? 'mobile' : 'desktop'} device...
          </div>
        </div>
      </div>
    );
  }

  // If 2D mode is selected, render 2D component with error boundary
  if (isRenderMode2D()) {
    return (
      <GameErrorBoundary>
        <Suspense fallback={
          <div className="w-full h-screen bg-gradient-to-br from-slate-900 to-blue-900 flex items-center justify-center">
            <div className="text-white text-xl">Loading 2D Surgical Trainer...</div>
          </div>
        }>
          <SurgicalTrainingPrecision2D />
        </Suspense>
      </GameErrorBoundary>
    );
  }

  // Navigation functions with analytics and confirmation dialogs
  const handleExitGame = () => {
    setShowExitDialog(true);
    gameAnalytics.trackEvent('exit_game_requested', {
      level: currentLevel,
      score,
      timeRemaining,
      sessionId
    });
  };

  const confirmExitGame = () => {
    gameAnalytics.trackEvent('exit_game_confirmed', {
      level: currentLevel,
      score,
      sessionId,
      reason: 'user_request'
    });
    
    // Clean up before exiting
    performanceMonitor.stopMonitoring();
    multiplayerManager.disconnect();
    
    navigate('/Games-Quizzes');
  };

  const handleHomeButton = () => {
    setShowHomeDialog(true);
    gameAnalytics.trackEvent('home_button_requested', {
      level: currentLevel,
      score,
      sessionId
    });
  };

  const confirmHomeNavigation = () => {
    gameAnalytics.trackEvent('home_navigation_confirmed', {
      level: currentLevel,
      score,
      sessionId
    });
    
    // Clean up before navigating
    performanceMonitor.stopMonitoring();
    multiplayerManager.disconnect();
    
    navigate('/Games-Quizzes');
  };

  const cancelExitGame = () => {
    setShowExitDialog(false);
    gameAnalytics.trackEvent('exit_game_cancelled', { sessionId });
  };

  const cancelHomeNavigation = () => {
    setShowHomeDialog(false);
    gameAnalytics.trackEvent('home_navigation_cancelled', { sessionId });
  };

  // Start game with comprehensive analytics and performance tracking
  const startGame = () => {
    const gameStartTime = performance.now();
    
    setCurrentLevel(0);
    setScore(0);
    setTimeBonus(0);
    setGameStatus('playing');
    setBallsDropping(true);
    
    // Enable realistic ball dropping animation
    setTimeout(() => {
      setBallsDropping(false);
    }, 2000);
    
    loadLevel();
    
    gameAnalytics.trackEvent('game_started', {
      renderMode,
      deviceScore: deviceCapabilities.performanceScore,
      isMultiplayer,
      sessionId,
      startTime: gameStartTime
    });

    // Initialize multiplayer if enabled
    if (isMultiplayer && multiplayerManager) {
      multiplayerManager.sendGameUpdate('game_start', {
        level: 0,
        timestamp: Date.now()
      });
    }
  };

  // Calculate surgical precision with magnetic assistance
  const calculatePrecision = (ballPosition: [number, number, number], targetPosition: [number, number, number]) => {
    const distance = Math.sqrt(
      Math.pow(ballPosition[0] - targetPosition[0], 2) +
      Math.pow(ballPosition[1] - targetPosition[1], 2) +
      Math.pow(ballPosition[2] - targetPosition[2], 2)
    );
    return distance;
  };

  // Enhanced ball placement with analytics, magnetic snap and smooth feedback
  const handleBallDrag = (ballId: number, newPosition: [number, number, number]) => {
    recordMovement(newPosition);
    
    // Track ball movement for analytics
    gameAnalytics.trackEvent('ball_moved', {
      ballId,
      position: newPosition,
      level: currentLevel,
      sessionId
    });
    
    setBalls(prevBalls => {
      const updatedBalls = prevBalls.map(ball => {
        if (ball.id === ballId) {
          const distanceToTarget = calculatePrecision(newPosition, ball.targetPosition);
          const surgicalPrecisionThreshold = 0.4; // Slightly more forgiving for better UX
          const magneticThreshold = 0.6; // Magnetic assistance range
          
          let finalPosition = newPosition;
          
          // Magnetic snap assistance for smooth placement
          if (distanceToTarget < magneticThreshold && distanceToTarget > surgicalPrecisionThreshold) {
            const snapStrength = 0.3; // How strong the magnetic pull is
            finalPosition = [
              newPosition[0] + (ball.targetPosition[0] - newPosition[0]) * snapStrength,
              newPosition[1] + (ball.targetPosition[1] - newPosition[1]) * snapStrength,
              newPosition[2] + (ball.targetPosition[2] - newPosition[2]) * snapStrength
            ] as [number, number, number];
          }
          
          const isPlaced = distanceToTarget < surgicalPrecisionThreshold;
          
          if (isPlaced && !ball.isPlaced) {
            // Note: playClickSound() moved to completion logic - only plays when ALL balls are placed
            
            // Enhanced surgical precision scoring with UX bonus
            const precisionScore = Math.max(50, 150 - Math.floor(distanceToTarget * 100));
            const tremorPenalty = Math.floor(tremor * 50);
            const uxBonus = distanceToTarget < 0.2 ? 25 : 0; // Bonus for perfect placement
            const finalScore = Math.max(50, precisionScore - tremorPenalty + uxBonus);
            
            setScore(prev => prev + finalScore);
            
            // Track successful ball placement
            gameAnalytics.trackEvent('ball_placed', {
              ballId,
              precision: distanceToTarget,
              score: finalScore,
              level: currentLevel,
              timeRemaining,
              sessionId
            });

            // Send multiplayer update
            if (isMultiplayer && multiplayerManager) {
              multiplayerManager.sendGameUpdate('ball_placed', {
                ballId,
                position: finalPosition,
                score: finalScore,
                timestamp: Date.now()
              });
            }
          }
          
          return {
            ...ball,
            position: finalPosition,
            isPlaced
          };
        }
        return ball;
      });
      
      // Check for immediate level completion
      const allPlaced = updatedBalls.every(ball => ball.isPlaced);
      if (allPlaced && gameStatus === 'playing' && updatedBalls.length > 0) {
        // Play completion sound only when ALL balls are correctly placed
        playClickSound();
        setTimeout(() => {
          completeLevel();
        }, 500);
      }
      
      return updatedBalls;
    });
  };

  // Ball drag start handler
  const handleBallDragStart = (ballId: number) => {
    setIsDraggingAnyBall(true);
    setDraggedBallId(ballId);
    
    gameAnalytics.trackEvent('ball_drag_start', {
      ballId,
      level: currentLevel,
      sessionId
    });
  };

  // Ball drag end handler
  const handleBallDragEnd = (ballId: number) => {
    setIsDraggingAnyBall(false);
    setDraggedBallId(null);
    
    gameAnalytics.trackEvent('ball_drag_end', {
      ballId,
      level: currentLevel,
      sessionId
    });
  };

  // Complete level with surgical excellence
  const completeLevel = () => {
    setGameStatus('completed');
    
    // Calculate time bonus for next level
    const timeBonusEarned = Math.floor(timeRemaining / 2);
    setTimeBonus(timeBonusEarned);
    
    // Level completion bonus
    const levelBonus = 200 + (currentLevel * 50);
    setScore(prev => prev + levelBonus);
    
    setShowLevelComplete(true);
  };

  // Handle surgical cut completion
  const handleSurgicalCutComplete = (success: boolean) => {
    if (success) {
      setScore(prev => prev + 500); // High score for surgical mastery
      completeLevel();
    } else {
      setGameStatus('failed');
    }
  };

  // Navigate to next level
  const nextLevel = () => {
    if (currentLevel < SURGICAL_LEVELS.length - 1) {
      setCurrentLevel(prev => prev + 1);
      loadLevel();
    } else {
      setGameStatus('completed');
    }
  };

  // Replay current level
  const replayLevel = () => {
    setTimeBonus(0); // No time bonus for replay
    loadLevel();
  };

  // Get difficulty badge
  const getDifficultyBadge = (difficulty: string) => {
    const badges = {
      basic: '🟢 Basic',
      intermediate: '🟡 Intermediate', 
      advanced: '🟠 Advanced',
      expert: '🔴 Expert'
    };
    return badges[difficulty as keyof typeof badges] || '🟢 Basic';
  };

  // Get surgical precision rating
  const getPrecisionRating = () => {
    if (precision < 0.1) return { rating: 'Master Surgeon', color: 'text-green-600' };
    if (precision < 0.3) return { rating: 'Expert Level', color: 'text-blue-600' };
    if (precision < 0.5) return { rating: 'Competent', color: 'text-yellow-600' };
    return { rating: 'Needs Practice', color: 'text-red-600' };
  };

  const precisionRating = getPrecisionRating();

  return (
    <div className="w-full h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
      {/* Starting Screen */}
      {gameStatus === 'starting' && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-blue-900 flex items-center justify-center z-30">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 text-center shadow-2xl max-w-lg mx-4 border border-white/20">
            <h1 className="text-4xl font-bold text-white mb-4">🏥 SURGICAL PRECISION TRAINER</h1>
            <p className="text-white/80 mb-6 leading-relaxed">
              Master eye-hand coordination through progressive surgical training. 
              From basic shapes to complex 3D procedures - develop the precision of a surgeon.
            </p>
            
            <div className="mb-6 p-4 bg-blue-600/20 rounded-lg border border-blue-400/30">
              <h3 className="text-white font-semibold mb-2">🎮 Enhanced Controls</h3>
              <div className="text-sm text-white/80 space-y-1">
                <div>• Dedicated ball dragging without camera interference</div>
                <div>• Automatic control switching during ball manipulation</div>
                <div>• Keyboard camera controls for 3D precision</div>
                <div>• Visual feedback for all interactions</div>
              </div>
            </div>
            
            {/* Device Info */}
            {!forceMode && (
              <div className="mb-6 p-4 bg-black/20 rounded-lg">
                <div className="text-sm text-white/60 mb-2">Device Detection:</div>
                <div className="text-xs text-white/80 space-y-1">
                  <div>WebGL: {deviceCapabilities.hasWebGL ? '✅' : '❌'}</div>
                  <div>Performance: {deviceCapabilities.isLowEnd ? 'Limited' : 'Good'}</div>
                  <div>Recommended: {deviceCapabilities.recommendedMode.toUpperCase()} Mode</div>
                </div>
              </div>
            )}
            
            <div className="mb-6">
              <div className="text-sm text-white/60 mb-2">Select Training Mode:</div>
              <div className="flex justify-center gap-4">
                <button
                  onClick={() => setRenderMode('3d' as const)}
                  disabled={!deviceCapabilities.hasWebGL}
                  className={`px-4 py-2 rounded-lg transition-all ${
                    isRenderMode3D() 
                      ? 'bg-blue-600 text-white' 
                      : deviceCapabilities.hasWebGL
                        ? 'bg-white/20 text-white/80 hover:bg-white/30' 
                        : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  3D Mode {!deviceCapabilities.hasWebGL && '(Unavailable)'}
                </button>
                <button
                  onClick={() => setRenderMode('2d' as const)}
                  className={`px-4 py-2 rounded-lg transition-all ${
                    isRenderMode2D() 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-white/20 text-white/80 hover:bg-white/30'
                  }`}
                >
                  2D Mode (Compatible)
                </button>
              </div>
            </div>
            
            <button
              onClick={startGame}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all transform hover:scale-105 shadow-lg"
            >
              BEGIN SURGICAL TRAINING
            </button>
          </div>
        </div>
      )}

      {/* Multiplayer Status Indicator */}
      {isMultiplayer && gameStatus === 'playing' && (
        <div className="absolute top-4 right-4 z-20">
          <div className="bg-green-600/80 backdrop-blur-sm rounded-lg p-3 text-white">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium">Multiplayer Active</span>
            </div>
            {multiplayerProps?.roomId && (
              <div className="text-xs opacity-80">Room: {multiplayerProps.roomId}</div>
            )}
          </div>
        </div>
      )}

      {/* Game UI Header */}
      {gameStatus === 'playing' && (
        <>
          <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-start">
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 shadow-lg border border-white/20">
              <h2 className="text-xl font-bold text-white mb-3">🏥 Surgical Training Level {currentLevel + 1}</h2>
              <div className="grid grid-cols-2 gap-4 text-sm text-white">
                <div>
                  <span className="font-semibold">Procedure:</span> {targetShape.name.replace('_', ' ').toUpperCase()}
                </div>
                <div>
                  <span className="font-semibold">Score:</span> {score}
                </div>
                <div>
                  <span className="font-semibold">Time:</span> 
                  <span className={`ml-1 ${timeRemaining <= 5 ? 'text-red-400' : timeRemaining <= 10 ? 'text-yellow-400' : 'text-green-400'}`}>
                    {timeRemaining}s
                  </span>
                </div>
                <div>
                  <span className="font-semibold">Difficulty:</span> {getDifficultyBadge(targetShape.difficulty)}
                </div>
              </div>
              <div className="mt-2 text-xs text-white/70">
                {targetShape.surgicalContext}
              </div>
            </div>
            
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 shadow-lg border border-white/20">
              <h3 className="font-semibold text-white mb-2">📊 Performance Metrics</h3>
              <div className="grid grid-cols-1 gap-2 text-sm text-white">
                <div>
                  <span className="font-medium">Precision:</span> 
                  <span className={`ml-2 ${precisionRating.color}`}>
                    {precision.toFixed(3)} ({precisionRating.rating})
                  </span>
                </div>
                <div>
                  <span className="font-medium">Tremor:</span> 
                  <span className={`ml-2 ${tremor < 0.1 ? 'text-green-400' : tremor < 0.3 ? 'text-yellow-400' : 'text-red-400'}`}>
                    {tremor.toFixed(3)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Camera Controls Help */}
          {showControlsHelp && !use2D && (
            <div className="absolute top-1/2 left-4 transform -translate-y-1/2 z-10">
              <div className="bg-black/80 backdrop-blur-lg rounded-xl p-6 text-white max-w-xs">
                <h3 className="font-bold text-lg mb-4">🎮 Camera Controls</h3>
                <div className="space-y-2 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <div><kbd className="bg-gray-700 px-2 py-1 rounded">W/↑</kbd> Forward</div>
                    <div><kbd className="bg-gray-700 px-2 py-1 rounded">S/↓</kbd> Back</div>
                    <div><kbd className="bg-gray-700 px-2 py-1 rounded">A/←</kbd> Left</div>
                    <div><kbd className="bg-gray-700 px-2 py-1 rounded">D/→</kbd> Right</div>
                    <div><kbd className="bg-gray-700 px-2 py-1 rounded">Q</kbd> Up</div>
                    <div><kbd className="bg-gray-700 px-2 py-1 rounded">E</kbd> Down</div>
                  </div>
                  <hr className="border-gray-600 my-3" />
                  <div><kbd className="bg-gray-700 px-2 py-1 rounded">R</kbd> Reset View</div>
                  <div><kbd className="bg-gray-700 px-2 py-1 rounded">C</kbd> Toggle Mode</div>
                  <div><kbd className="bg-gray-700 px-2 py-1 rounded">H</kbd> Hide Help</div>
                </div>
                <div className="mt-4 text-xs opacity-75">
                  💡 Camera switches to keyboard mode automatically when dragging balls
                </div>
              </div>
            </div>
          )}

          {/* Camera Control Mode Indicator */}
          <div className="absolute top-20 right-4 z-10">
            <div className={`bg-white/10 backdrop-blur-lg rounded-xl p-3 text-white border transition-all ${
              isDraggingAnyBall ? 'border-yellow-400/50 bg-yellow-600/20' : 'border-white/20'
            }`}>
              <div className="flex items-center gap-2 text-sm">
                <div className={`w-2 h-2 rounded-full ${
                  cameraControlMode === 'mouse' ? 'bg-blue-400' : 'bg-green-400'
                } ${isDraggingAnyBall ? 'animate-pulse' : ''}`}></div>
                <span className="font-medium">
                  {cameraControlMode === 'mouse' ? '🖱️ Mouse Camera' : '⌨️ Keyboard Camera'}
                </span>
              </div>
              {isDraggingAnyBall && (
                <div className="text-xs opacity-80 mt-1">
                  Dragging Ball #{draggedBallId !== null ? draggedBallId + 1 : '?'}
                </div>
              )}
              <button
                onClick={() => setShowControlsHelp(!showControlsHelp)}
                className="text-xs opacity-60 hover:opacity-100 transition-opacity mt-1"
              >
                Press H for help
              </button>
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10 flex gap-3">
            <button
              onClick={handleHomeButton}
              className="bg-blue-600/80 hover:bg-blue-700/80 backdrop-blur-sm text-white px-4 py-2 rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg border border-blue-400/50"
            >
              🏠 HOME
            </button>
            <button
              onClick={handleExitGame}
              className="bg-red-600/80 hover:bg-red-700/80 backdrop-blur-sm text-white px-4 py-2 rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg border border-red-400/50"
            >
              🚪 EXIT GAME
            </button>
          </div>

          {/* Interaction Instructions */}
          {gameStatus === 'playing' && targetShape.name !== 'surgical_cut' && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10">
              <div className="bg-black/50 backdrop-blur-sm rounded-lg px-6 py-3">
                <p className="text-white text-center font-medium">
                  🎯 {targetShape.hint}
                </p>
                {!use2D && (
                  <p className="text-white/70 text-center text-sm mt-1">
                    {isDraggingAnyBall 
                      ? `Dragging ball ${draggedBallId !== null ? draggedBallId + 1 : '?'} - Use keyboard to move camera`
                      : cameraControlMode === 'mouse' 
                        ? 'Click and drag balls to move them • Mouse controls camera'
                        : 'Click and drag balls to move them • Keyboard controls camera'
                    }
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Tool Selection for Advanced Levels */}
          {targetShape.difficulty === 'expert' && targetShape.name !== 'surgical_cut' && (
            <div className="absolute bottom-4 left-4 z-10">
              <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 shadow-lg border border-white/20">
                <h3 className="font-semibold text-white mb-2">🔧 Surgical Tools</h3>
                <div className="flex space-x-2">
                  {['scalpel', 'forceps', 'microscope'].map(tool => (
                    <button
                      key={tool}
                      onClick={() => setSelectedTool(tool)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                        selectedTool === tool 
                          ? 'bg-blue-600 text-white shadow-lg' 
                          : 'bg-white/20 text-white/80 hover:bg-white/30'
                      }`}
                    >
                      {tool.charAt(0).toUpperCase() + tool.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Performance Mode Indicator */}
          <div className="absolute bottom-4 right-4 z-10">
            <div className="bg-black/30 backdrop-blur-sm rounded-lg px-3 py-2 text-white text-sm">
              Mode: {renderMode.toUpperCase()}
            </div>
          </div>
        </>
      )}

      {/* Exit Game Confirmation Dialog */}
      <ExitGameDialog
        isVisible={showExitDialog}
        onConfirm={confirmExitGame}
        onCancel={cancelExitGame}
      />

      {/* Level Complete Popup */}
      <LevelCompletePopup
        isVisible={showLevelComplete}
        level={currentLevel}
        score={score}
        timeBonus={timeBonus}
        onReplay={replayLevel}
        onNext={nextLevel}
        isGameComplete={currentLevel >= SURGICAL_LEVELS.length - 1}
      />

      {/* Game Over Screen */}
      {gameStatus === 'failed' && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 text-center shadow-2xl border border-white/20">
            <h2 className="text-3xl font-bold text-white mb-4">⏰ Training Session Incomplete</h2>
            <p className="text-white/80 mb-4">
              Level {currentLevel + 1} - Additional practice recommended
            </p>
            <div className="mb-6">
              <div className="text-sm text-white/60">Current Performance:</div>
              <div className="grid grid-cols-2 gap-4 mt-2 text-white">
                <div>Score: {score}</div>
                <div>Precision: {precisionRating.rating}</div>
              </div>
            </div>
            <div className="flex gap-4 justify-center">
              <button
                onClick={handleHomeButton}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all transform hover:scale-105"
              >
                🏠 Return Home
              </button>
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
                Restart Training
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3D Canvas */}
      <Canvas 
        camera={{ position: use2D ? [0, 0, 10] : [5, 5, 5], fov: 60 }}
        style={{ background: 'transparent' }}
        gl={{ 
          antialias: !deviceCapabilities.isLowEnd,
          powerPreference: deviceCapabilities.isLowEnd ? 'low-power' : 'high-performance'
        }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight 
          position={[10, 10, 5]} 
          intensity={1}
          castShadow={!deviceCapabilities.isLowEnd}
          shadow-mapSize-width={deviceCapabilities.isLowEnd ? 1024 : 2048}
          shadow-mapSize-height={deviceCapabilities.isLowEnd ? 1024 : 2048}
        />
        <pointLight position={[-10, -10, -5]} intensity={0.3} color="#4338ca" />
        
        {/* Surgical Training Environment */}
        {gameStatus === 'playing' && (
          <>
            {/* Invisible interaction blocker when dragging balls */}
            {isDraggingAnyBall && (
              <mesh position={[0, 0, -10]} scale={[100, 100, 1]}>
                <planeGeometry />
                <meshBasicMaterial transparent opacity={0} />
              </mesh>
            )}
            
            {/* Target Position Indicators */}
            {targetShape.name !== 'surgical_cut' && targetShape.positions.map((pos, index) => (
              <TargetPosition 
                key={index}
                position={[pos[0] * 1.5, pos[1] * 1.5, use2D ? 0 : pos[2] * 1.5]}
                isOccupied={balls[index]?.isPlaced || false}
                difficulty={targetShape.difficulty}
                use2D={use2D}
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
                onDragStart={handleBallDragStart}
                onDragEnd={handleBallDragEnd}
                isDropping={ballsDropping}
                use2D={use2D}
                isDraggingAnyBall={isDraggingAnyBall}
                draggedBallId={draggedBallId}
              />
            ))}
            
            {/* Surgical Cut Training */}
            {targetShape.name === 'surgical_cut' && (
              <SurgicalCutTraining 
                onComplete={handleSurgicalCutComplete}
                use2D={use2D}
              />
            )}
            
            {/* Selected Surgical Tool Indicator for Expert Levels */}
            {targetShape.difficulty === 'expert' && targetShape.name !== 'surgical_cut' && (
              <>
                {selectedTool === 'scalpel' && <Scalpel position={[3, 2, 3]} />}
                {selectedTool === 'forceps' && <Forceps position={[3, 2, 3]} />}
                {selectedTool === 'microscope' && <Microscope position={[3, 2, 3]} />}
              </>
            )}
            
            {/* Level Title */}
            <Text
              position={[0, use2D ? 4 : 3, 0]}
              fontSize={use2D ? 0.3 : 0.4}
              color="#ffffff"
              anchorX="center"
              anchorY="middle"
            >
              {targetShape.name === 'surgical_cut' 
                ? 'Perform Steady Incision' 
                : `Form: ${targetShape.name.replace('_', ' ').toUpperCase()}`
              }
            </Text>
          </>
        )}
        
        <OrbitControls 
          ref={cameraControlsRef}
          enabled={cameraControlMode === 'mouse' && !isDraggingAnyBall}
          enablePan={cameraControlMode === 'mouse' && !isDraggingAnyBall}
          enableZoom={!isDraggingAnyBall}
          enableRotate={!use2D && cameraControlMode === 'mouse' && !isDraggingAnyBall}
          maxDistance={15}
          minDistance={use2D ? 8 : 3}
          dampingFactor={0.05}
          enableDamping={true}
        />
      </Canvas>
    </div>
  );
}

export default SurgicalTrainingPrecision;
