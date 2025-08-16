import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Box, Sphere, Cylinder, Cone } from '@react-three/drei';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Syringe,
  Target,
  Timer,
  CheckCircle,
  XCircle,
  RotateCcw,
  Play,
  Pause,
  Droplets,
  Heart,
  Activity
} from 'lucide-react';
import { useToast } from '../../hooks/use-toast';
import GlassmorphicCard from '../enhanced/GlassmorphicCard';

interface BloodCollectionMiniGameProps {
  tubeType: 'blue' | 'purple' | 'red' | 'green';
  onComplete: (success: boolean, volume: number) => void;
  onCancel: () => void;
  difficulty: 'easy' | 'medium' | 'hard';
}

interface VeinTarget {
  id: string;
  position: [number, number, number];
  size: number;
  isOptimal: boolean;
  pulsing: boolean;
}

interface CollectionStats {
  accuracy: number;
  speed: number;
  steadiness: number;
  volume: number;
}

// 3D Syringe Component
const AnimatedSyringe: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
  isCollecting: boolean;
  volume: number;
}> = ({ position, rotation, isCollecting, volume }) => {
  const syringeRef = useRef<any>();
  const plungerRef = useRef<any>();
  
  useFrame((state) => {
    if (syringeRef.current && isCollecting) {
      syringeRef.current.rotation.z += Math.sin(state.clock.elapsedTime * 10) * 0.01;
    }
    
    if (plungerRef.current) {
      // Animate plunger based on volume collected
      plungerRef.current.position.z = -0.5 + (volume / 10) * 0.8;
    }
  });

  return (
    <group ref={syringeRef} position={position} rotation={rotation}>
      {/* Syringe Body */}
      <Cylinder args={[0.1, 0.1, 1]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#e5e7eb" transparent opacity={0.8} />
      </Cylinder>
      
      {/* Needle */}
      <Cylinder args={[0.02, 0.02, 0.3]} position={[0, 0, 0.65]}>
        <meshStandardMaterial color="#6b7280" />
      </Cylinder>
      
      {/* Plunger */}
      <group ref={plungerRef}>
        <Cylinder args={[0.08, 0.08, 0.1]} position={[0, 0, -0.5]}>
          <meshStandardMaterial color="#374151" />
        </Cylinder>
      </group>
      
      {/* Blood in syringe */}
      {volume > 0 && (
        <Cylinder args={[0.08, 0.08, volume / 10]} position={[0, 0, 0.4 - (volume / 20)]}>
          <meshStandardMaterial color="#dc2626" />
        </Cylinder>
      )}
    </group>
  );
};

// 3D Arm with Veins
const ArmWithVeins: React.FC<{
  veinTargets: VeinTarget[];
  onVeinClick: (veinId: string) => void;
  selectedVein: string | null;
}> = ({ veinTargets, onVeinClick, selectedVein }) => {
  return (
    <group position={[0, -1, 0]}>
      {/* Arm */}
      <Cylinder args={[0.8, 0.6, 3]} rotation={[Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color="#fbbf24" />
      </Cylinder>
      
      {/* Veins */}
      {veinTargets.map(vein => (
        <VeinTarget
          key={vein.id}
          vein={vein}
          isSelected={selectedVein === vein.id}
          onClick={() => onVeinClick(vein.id)}
        />
      ))}
    </group>
  );
};

// Individual Vein Target
const VeinTarget: React.FC<{
  vein: VeinTarget;
  isSelected: boolean;
  onClick: () => void;
}> = ({ vein, isSelected, onClick }) => {
  const meshRef = useRef<any>();
  
  useFrame((state) => {
    if (meshRef.current && vein.pulsing) {
      const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.1 + 1;
      meshRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <Sphere
      ref={meshRef}
      args={[vein.size]}
      position={vein.position}
      onClick={onClick}
    >
      <meshStandardMaterial
        color={vein.isOptimal ? '#22c55e' : isSelected ? '#3b82f6' : '#ef4444'}
        transparent
        opacity={0.7}
      />
    </Sphere>
  );
};

const BloodCollectionMiniGame: React.FC<BloodCollectionMiniGameProps> = ({
  tubeType,
  onComplete,
  onCancel,
  difficulty
}) => {
  const { toast } = useToast();
  const [gameState, setGameState] = useState<'setup' | 'collecting' | 'complete'>('setup');
  const [selectedVein, setSelectedVein] = useState<string | null>(null);
  const [collectionProgress, setCollectionProgress] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [stats, setStats] = useState<CollectionStats>({
    accuracy: 0,
    speed: 0,
    steadiness: 0,
    volume: 0
  });
  const [veinTargets, setVeinTargets] = useState<VeinTarget[]>([]);
  const [steadinessScore, setSteadinessScore] = useState(100);
  const [mouseMovements, setMouseMovements] = useState(0);
  
  const gameTimerRef = useRef<NodeJS.Timeout | null>(null);
  const collectionTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize vein targets based on difficulty
  useEffect(() => {
    const generateVeins = () => {
      const veins: VeinTarget[] = [];
      const veinCount = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 5 : 7;
      
      for (let i = 0; i < veinCount; i++) {
        veins.push({
          id: `vein-${i}`,
          position: [
            (Math.random() - 0.5) * 1.5,
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 2.5
          ],
          size: difficulty === 'easy' ? 0.15 : difficulty === 'medium' ? 0.1 : 0.08,
          isOptimal: i === 0, // First vein is always optimal
          pulsing: i === 0
        });
      }
      
      return veins;
    };
    
    setVeinTargets(generateVeins());
  }, [difficulty]);

  // Game timer
  useEffect(() => {
    if (gameState === 'collecting') {
      gameTimerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleGameEnd(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    
    return () => {
      if (gameTimerRef.current) {
        clearInterval(gameTimerRef.current);
      }
    };
  }, [gameState]);

  // Mouse movement tracking for steadiness
  const handleMouseMove = useCallback(() => {
    if (gameState === 'collecting') {
      setMouseMovements(prev => prev + 1);
      setSteadinessScore(prev => Math.max(0, prev - 0.5));
    }
  }, [gameState]);

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  const handleVeinSelect = useCallback((veinId: string) => {
    if (gameState !== 'setup') return;
    
    setSelectedVein(veinId);
    const selectedVeinData = veinTargets.find(v => v.id === veinId);
    
    if (selectedVeinData) {
      const accuracy = selectedVeinData.isOptimal ? 100 : Math.max(20, 100 - (veinTargets.indexOf(selectedVeinData) * 15));
      setStats(prev => ({ ...prev, accuracy }));
    }
  }, [gameState, veinTargets]);

  const startCollection = useCallback(() => {
    if (!selectedVein) {
      toast({
        title: "Select a Vein",
        description: "Please select a vein before starting collection",
        variant: "destructive"
      });
      return;
    }
    
    setGameState('collecting');
    setMouseMovements(0);
    setSteadinessScore(100);
    
    // Start collection simulation
    collectionTimerRef.current = setInterval(() => {
      setCollectionProgress(prev => {
        const newProgress = prev + (Math.random() * 2 + 1);
        const volume = (newProgress / 100) * 5; // Max 5mL
        
        setStats(prevStats => ({ ...prevStats, volume }));
        
        if (newProgress >= 100) {
          handleGameEnd(true);
          return 100;
        }
        
        return newProgress;
      });
    }, 200);
  }, [selectedVein, toast]);

  const handleGameEnd = useCallback((success: boolean) => {
    setGameState('complete');
    
    if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    if (collectionTimerRef.current) clearInterval(collectionTimerRef.current);
    
    const finalStats = {
      ...stats,
      speed: Math.max(0, 100 - (30 - timeRemaining) * 2),
      steadiness: steadinessScore
    };
    
    setStats(finalStats);
    
    const overallScore = (finalStats.accuracy + finalStats.speed + finalStats.steadiness) / 3;
    const finalSuccess = success && overallScore >= 60;
    
    setTimeout(() => {
      onComplete(finalSuccess, finalStats.volume);
    }, 2000);
    
    toast({
      title: finalSuccess ? "Collection Successful!" : "Collection Failed",
      description: `Score: ${Math.round(overallScore)}%`,
      variant: finalSuccess ? "default" : "destructive"
    });
  }, [stats, timeRemaining, steadinessScore, onComplete, toast]);

  const resetGame = useCallback(() => {
    setGameState('setup');
    setSelectedVein(null);
    setCollectionProgress(0);
    setTimeRemaining(30);
    setStats({ accuracy: 0, speed: 0, steadiness: 0, volume: 0 });
    setSteadinessScore(100);
    setMouseMovements(0);
  }, []);

  const getTubeColor = useCallback(() => {
    switch (tubeType) {
      case 'blue': return '#3b82f6';
      case 'purple': return '#8b5cf6';
      case 'red': return '#ef4444';
      case 'green': return '#22c55e';
      default: return '#6b7280';
    }
  }, [tubeType]);

  return (
    <div className="space-y-6">
      {/* Game Header */}
      <GlassmorphicCard intensity="high" color="blue">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Syringe className="h-6 w-6 mr-2 text-blue-400" />
              Blood Collection Mini-Game
            </div>
            <div className="flex items-center space-x-4">
              <Badge className="bg-blue-600">
                {tubeType.charAt(0).toUpperCase() + tubeType.slice(1)} Top
              </Badge>
              <Badge className={`${
                difficulty === 'easy' ? 'bg-green-600' :
                difficulty === 'medium' ? 'bg-yellow-600' : 'bg-red-600'
              }`}>
                {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
      </GlassmorphicCard>

      {/* 3D Game View */}
      <GlassmorphicCard intensity="medium" color="purple">
        <CardContent className="p-0">
          <div className="h-96 w-full bg-gradient-to-b from-gray-900 to-gray-800 rounded-lg overflow-hidden">
            <Canvas camera={{ position: [3, 2, 3], fov: 60 }}>
              <ambientLight intensity={0.6} />
              <pointLight position={[5, 5, 5]} intensity={1} />
              <pointLight position={[-5, -5, -5]} intensity={0.5} />
              
              {/* Patient Arm */}
              <ArmWithVeins
                veinTargets={veinTargets}
                onVeinClick={handleVeinSelect}
                selectedVein={selectedVein}
              />
              
              {/* Syringe */}
              <AnimatedSyringe
                position={[2, 0, 0]}
                rotation={[0, -Math.PI / 4, 0]}
                isCollecting={gameState === 'collecting'}
                volume={stats.volume}
              />
              
              {/* Collection Tube */}
              <group position={[2, -2, 0]}>
                <Cylinder args={[0.2, 0.2, 0.8]}>
                  <meshStandardMaterial color={getTubeColor()} transparent opacity={0.8} />
                </Cylinder>
                {stats.volume > 0 && (
                  <Cylinder args={[0.18, 0.18, stats.volume / 6]} position={[0, -0.4 + stats.volume / 12, 0]}>
                    <meshStandardMaterial color="#dc2626" />
                  </Cylinder>
                )}
              </group>
              
              <OrbitControls enablePan={false} enableZoom={true} enableRotate={true} />
            </Canvas>
          </div>
        </CardContent>
      </GlassmorphicCard>

      {/* Game Stats and Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Game Stats */}
        <GlassmorphicCard intensity="medium" color="green">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Activity className="h-5 w-5 mr-2 text-green-400" />
              Performance Stats
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm text-white mb-1">
                  <span>Accuracy</span>
                  <span>{Math.round(stats.accuracy)}%</span>
                </div>
                <Progress value={stats.accuracy} className="h-2" />
              </div>
              
              <div>
                <div className="flex justify-between text-sm text-white mb-1">
                  <span>Speed</span>
                  <span>{Math.round(stats.speed)}%</span>
                </div>
                <Progress value={stats.speed} className="h-2" />
              </div>
              
              <div>
                <div className="flex justify-between text-sm text-white mb-1">
                  <span>Steadiness</span>
                  <span>{Math.round(steadinessScore)}%</span>
                </div>
                <Progress value={steadinessScore} className="h-2" />
              </div>
              
              <div>
                <div className="flex justify-between text-sm text-white mb-1">
                  <span>Volume Collected</span>
                  <span>{stats.volume.toFixed(1)}mL</span>
                </div>
                <Progress value={(stats.volume / 5) * 100} className="h-2" />
              </div>
            </div>
          </CardContent>
        </GlassmorphicCard>

        {/* Game Controls */}
        <GlassmorphicCard intensity="medium" color="orange">
          <CardHeader>
            <CardTitle className="text-white flex items-center justify-between">
              <div className="flex items-center">
                <Timer className="h-5 w-5 mr-2 text-orange-400" />
                Game Controls
              </div>
              {gameState === 'collecting' && (
                <Badge className="bg-red-600">
                  {timeRemaining}s
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {gameState === 'setup' && (
              <div className="space-y-3">
                <p className="text-white/80 text-sm">
                  Select the optimal vein (green, pulsing) for blood collection. 
                  Avoid excessive mouse movements to maintain steadiness.
                </p>
                <Button
                  onClick={startCollection}
                  disabled={!selectedVein}
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  <Play className="h-4 w-4 mr-2" />
                  Start Collection
                </Button>
              </div>
            )}
            
            {gameState === 'collecting' && (
              <div className="space-y-3">
                <div className="text-center">
                  <Progress value={collectionProgress} className="h-4 mb-2" />
                  <p className="text-white/80 text-sm">
                    Keep steady! Mouse movements: {mouseMovements}
                  </p>
                </div>
              </div>
            )}
            
            {gameState === 'complete' && (
              <div className="space-y-3">
                <div className="text-center">
                  {(stats.accuracy + stats.speed + steadinessScore) / 3 >= 60 ? (
                    <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-2" />
                  ) : (
                    <XCircle className="h-12 w-12 text-red-400 mx-auto mb-2" />
                  )}
                  <p className="text-white font-medium">
                    Overall Score: {Math.round((stats.accuracy + stats.speed + steadinessScore) / 3)}%
                  </p>
                </div>
                <Button
                  onClick={resetGame}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
              </div>
            )}
            
            <Button
              onClick={onCancel}
              variant="outline"
              className="w-full border-white/20 text-white hover:bg-white/10"
            >
              Cancel
            </Button>
          </CardContent>
        </GlassmorphicCard>
      </div>
    </div>
  );
};

export default BloodCollectionMiniGame;