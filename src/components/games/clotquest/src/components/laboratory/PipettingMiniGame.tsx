import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Box, Sphere, Cylinder, Cone } from '@react-three/drei';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import {
  Droplets,
  Target,
  Timer,
  CheckCircle,
  XCircle,
  RotateCcw,
  Play,
  Pause,
  MousePointer,
  Crosshair,
  Beaker,
  FlaskConical,
  Gauge
} from 'lucide-react';
import { useToast } from '../../hooks/use-toast';
import GlassmorphicCard from '../enhanced/GlassmorphicCard';

interface PipettingMiniGameProps {
  sourceVolume: number;
  targetVolumes: number[];
  precision: 'low' | 'medium' | 'high';
  onComplete: (success: boolean, accuracy: number, results: PipettingResult[]) => void;
  onCancel: () => void;
  difficulty: 'easy' | 'medium' | 'hard';
}

interface PipettingResult {
  targetId: number;
  requestedVolume: number;
  actualVolume: number;
  accuracy: number;
  withinTolerance: boolean;
}

interface PipetteState {
  volume: number;
  maxVolume: number;
  position: [number, number, number];
  isAspirating: boolean;
  isDispensing: boolean;
}

interface WellPlate {
  id: number;
  position: [number, number, number];
  currentVolume: number;
  targetVolume: number;
  completed: boolean;
  accuracy?: number;
}

// 3D Pipette Component
const AnimatedPipette: React.FC<{
  pipetteState: PipetteState;
  onPositionChange: (position: [number, number, number]) => void;
}> = ({ pipetteState, onPositionChange }) => {
  const pipetteRef = useRef<any>();
  const tipRef = useRef<any>();
  const plungerRef = useRef<any>();
  
  useFrame((state) => {
    if (pipetteRef.current) {
      // Smooth movement animation
      pipetteRef.current.position.lerp(
        { x: pipetteState.position[0], y: pipetteState.position[1], z: pipetteState.position[2] },
        0.1
      );
    }
    
    if (plungerRef.current) {
      // Animate plunger based on volume
      const plungerPosition = (pipetteState.volume / pipetteState.maxVolume) * 0.5;
      plungerRef.current.position.y = 0.5 - plungerPosition;
    }
    
    if (tipRef.current && (pipetteState.isAspirating || pipetteState.isDispensing)) {
      // Subtle vibration during aspiration/dispensing
      tipRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 20) * 0.02;
    }
  });

  return (
    <group ref={pipetteRef} position={pipetteState.position}>
      {/* Pipette Body */}
      <Cylinder args={[0.05, 0.08, 1]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#e5e7eb" />
      </Cylinder>
      
      {/* Plunger */}
      <group ref={plungerRef}>
        <Cylinder args={[0.04, 0.04, 0.1]} position={[0, 0.5, 0]}>
          <meshStandardMaterial color="#374151" />
        </Cylinder>
        <Sphere args={[0.06]} position={[0, 0.55, 0]}>
          <meshStandardMaterial color="#6b7280" />
        </Sphere>
      </group>
      
      {/* Pipette Tip */}
      <group ref={tipRef}>
        <Cone args={[0.03, 0.3]} position={[0, -0.65, 0]}>
          <meshStandardMaterial color="#fbbf24" transparent opacity={0.8} />
        </Cone>
        
        {/* Sample in tip */}
        {pipetteState.volume > 0 && (
          <Cylinder
            args={[0.02, 0.02, (pipetteState.volume / pipetteState.maxVolume) * 0.2]}
            position={[0, -0.6 - (pipetteState.volume / pipetteState.maxVolume) * 0.1, 0]}
          >
            <meshStandardMaterial color="#dc2626" />
          </Cylinder>
        )}
      </group>
      
      {/* Volume Display */}
      <Text
        position={[0, 0.8, 0]}
        fontSize={0.1}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        {pipetteState.volume.toFixed(1)}μL
      </Text>
    </group>
  );
};

// 3D Well Plate Component
const WellPlate: React.FC<{
  wells: WellPlate[];
  onWellClick: (wellId: number) => void;
  selectedWell: number | null;
}> = ({ wells, onWellClick, selectedWell }) => {
  return (
    <group position={[0, -2, 0]}>
      {/* Plate Base */}
      <Box args={[4, 0.1, 3]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#374151" />
      </Box>
      
      {/* Wells */}
      {wells.map(well => (
        <group key={well.id} position={well.position}>
          {/* Well Container */}
          <Cylinder
            args={[0.2, 0.18, 0.3]}
            position={[0, 0.15, 0]}
            onClick={() => onWellClick(well.id)}
          >
            <meshStandardMaterial
              color={selectedWell === well.id ? '#3b82f6' : '#6b7280'}
              transparent
              opacity={0.8}
            />
          </Cylinder>
          
          {/* Sample in well */}
          {well.currentVolume > 0 && (
            <Cylinder
              args={[0.18, 0.16, well.currentVolume / 1000]}
              position={[0, 0.05 + well.currentVolume / 2000, 0]}
            >
              <meshStandardMaterial color="#dc2626" />
            </Cylinder>
          )}
          
          {/* Target Volume Indicator */}
          <Cylinder
            args={[0.22, 0.22, 0.02]}
            position={[0, 0.05 + well.targetVolume / 1000, 0]}
          >
            <meshStandardMaterial
              color={well.completed ? '#22c55e' : '#fbbf24'}
              transparent
              opacity={0.5}
            />
          </Cylinder>
          
          {/* Well Label */}
          <Text
            position={[0, -0.2, 0]}
            fontSize={0.08}
            color="white"
            anchorX="center"
            anchorY="middle"
          >
            {well.targetVolume}μL
          </Text>
          
          {/* Accuracy Badge */}
          {well.completed && well.accuracy !== undefined && (
            <Text
              position={[0, 0.5, 0]}
              fontSize={0.06}
              color={well.accuracy >= 95 ? '#22c55e' : well.accuracy >= 85 ? '#fbbf24' : '#ef4444'}
              anchorX="center"
              anchorY="middle"
            >
              {well.accuracy.toFixed(1)}%
            </Text>
          )}
        </group>
      ))}
    </group>
  );
};

// Precision Control Component
const PrecisionControl: React.FC<{
  volume: number;
  maxVolume: number;
  onVolumeChange: (volume: number) => void;
  precision: string;
  isActive: boolean;
}> = ({ volume, maxVolume, onVolumeChange, precision, isActive }) => {
  const getStep = () => {
    switch (precision) {
      case 'high': return 0.1;
      case 'medium': return 0.5;
      case 'low': return 1.0;
      default: return 0.5;
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <label className="text-white text-sm font-medium">Volume (μL)</label>
        <Badge className={`${
          precision === 'high' ? 'bg-green-600' :
          precision === 'medium' ? 'bg-yellow-600' : 'bg-red-600'
        }`}>
          {precision} precision
        </Badge>
      </div>
      
      <Slider
        value={[volume]}
        onValueChange={([value]) => onVolumeChange(value)}
        min={0}
        max={maxVolume}
        step={getStep()}
        disabled={!isActive}
        className="w-full"
      />
      
      <div className="flex justify-between text-xs text-white/60">
        <span>0</span>
        <span className="text-white font-medium">{volume.toFixed(1)}μL</span>
        <span>{maxVolume}</span>
      </div>
      
      <div className="text-xs text-white/60 text-center">
        Step: {getStep()}μL
      </div>
    </div>
  );
};

const PipettingMiniGame: React.FC<PipettingMiniGameProps> = ({
  sourceVolume,
  targetVolumes,
  precision,
  onComplete,
  onCancel,
  difficulty
}) => {
  const { toast } = useToast();
  const [gameState, setGameState] = useState<'setup' | 'aspirating' | 'dispensing' | 'complete'>('setup');
  const [pipetteState, setPipetteState] = useState<PipetteState>({
    volume: 0,
    maxVolume: Math.max(...targetVolumes) * 1.2,
    position: [0, 0, 0],
    isAspirating: false,
    isDispensing: false
  });
  const [wells, setWells] = useState<WellPlate[]>([]);
  const [selectedWell, setSelectedWell] = useState<number | null>(null);
  const [currentVolumeSetting, setCurrentVolumeSetting] = useState(0);
  const [results, setResults] = useState<PipettingResult[]>([]);
  const [sourceRemaining, setSourceRemaining] = useState(sourceVolume);
  const [timeRemaining, setTimeRemaining] = useState(120); // 2 minutes
  const [handSteadiness, setHandSteadiness] = useState(100);
  const [mouseMovements, setMouseMovements] = useState(0);
  
  const gameTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize wells
  useEffect(() => {
    const initWells = targetVolumes.map((volume, index) => {
      const row = Math.floor(index / 4);
      const col = index % 4;
      return {
        id: index,
        position: [col * 0.8 - 1.2, 0, row * 0.8 - 1] as [number, number, number],
        currentVolume: 0,
        targetVolume: volume,
        completed: false
      };
    });
    setWells(initWells);
  }, [targetVolumes]);

  // Game timer
  useEffect(() => {
    if (gameState !== 'setup' && gameState !== 'complete') {
      gameTimerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleGameEnd();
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
    if (gameState === 'aspirating' || gameState === 'dispensing') {
      setMouseMovements(prev => prev + 1);
      setHandSteadiness(prev => Math.max(50, prev - 0.2));
    }
  }, [gameState]);

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  const getTolerance = () => {
    switch (difficulty) {
      case 'easy': return 10; // ±10%
      case 'medium': return 5; // ±5%
      case 'hard': return 2; // ±2%
      default: return 5;
    }
  };

  const handleWellClick = (wellId: number) => {
    setSelectedWell(wellId);
    const well = wells.find(w => w.id === wellId);
    if (well) {
      setCurrentVolumeSetting(well.targetVolume);
      // Move pipette to well position
      setPipetteState(prev => ({
        ...prev,
        position: [well.position[0], well.position[1] + 1, well.position[2]]
      }));
    }
  };

  const aspirateSample = () => {
    if (currentVolumeSetting === 0 || sourceRemaining < currentVolumeSetting) {
      toast({
        title: "Insufficient Sample",
        description: "Not enough source volume or invalid volume setting",
        variant: "destructive"
      });
      return;
    }
    
    setGameState('aspirating');
    setPipetteState(prev => ({ ...prev, isAspirating: true }));
    
    // Simulate aspiration with hand steadiness effect
    setTimeout(() => {
      const steadinessMultiplier = handSteadiness / 100;
      const actualVolume = currentVolumeSetting * (0.9 + Math.random() * 0.2) * steadinessMultiplier;
      
      setPipetteState(prev => ({
        ...prev,
        volume: actualVolume,
        isAspirating: false
      }));
      
      setSourceRemaining(prev => prev - actualVolume);
      setGameState('dispensing');
      
      toast({
        title: "Sample Aspirated",
        description: `${actualVolume.toFixed(1)}μL aspirated`,
      });
    }, 1500);
  };

  const dispenseSample = () => {
    if (selectedWell === null || pipetteState.volume === 0) {
      toast({
        title: "Cannot Dispense",
        description: "No well selected or pipette is empty",
        variant: "destructive"
      });
      return;
    }
    
    setPipetteState(prev => ({ ...prev, isDispensing: true }));
    
    setTimeout(() => {
      const well = wells.find(w => w.id === selectedWell)!;
      const steadinessMultiplier = handSteadiness / 100;
      const dispensedVolume = pipetteState.volume * (0.95 + Math.random() * 0.1) * steadinessMultiplier;
      
      // Calculate accuracy
      const accuracy = Math.max(0, 100 - Math.abs(dispensedVolume - well.targetVolume) / well.targetVolume * 100);
      const tolerance = getTolerance();
      const withinTolerance = Math.abs(dispensedVolume - well.targetVolume) / well.targetVolume * 100 <= tolerance;
      
      // Update well
      setWells(prev => prev.map(w => 
        w.id === selectedWell 
          ? { ...w, currentVolume: dispensedVolume, completed: true, accuracy }
          : w
      ));
      
      // Record result
      const result: PipettingResult = {
        targetId: selectedWell,
        requestedVolume: well.targetVolume,
        actualVolume: dispensedVolume,
        accuracy,
        withinTolerance
      };
      
      setResults(prev => [...prev, result]);
      
      // Reset pipette
      setPipetteState(prev => ({
        ...prev,
        volume: 0,
        isDispensing: false,
        position: [0, 0, 0]
      }));
      
      setSelectedWell(null);
      setCurrentVolumeSetting(0);
      setGameState('setup');
      
      toast({
        title: withinTolerance ? "Accurate Dispensing!" : "Dispensing Complete",
        description: `Accuracy: ${accuracy.toFixed(1)}%`,
        variant: withinTolerance ? "default" : "destructive"
      });
      
      // Check if all wells are completed
      const updatedWells = wells.map(w => 
        w.id === selectedWell 
          ? { ...w, currentVolume: dispensedVolume, completed: true, accuracy }
          : w
      );
      
      if (updatedWells.every(w => w.completed)) {
        setTimeout(() => handleGameEnd(), 1000);
      }
    }, 1500);
  };

  const handleGameEnd = () => {
    setGameState('complete');
    if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    
    const completedResults = results.length === wells.length ? results : 
      [...results, ...wells.filter(w => !results.some(r => r.targetId === w.id)).map(w => ({
        targetId: w.id,
        requestedVolume: w.targetVolume,
        actualVolume: 0,
        accuracy: 0,
        withinTolerance: false
      }))];
    
    const averageAccuracy = completedResults.reduce((sum, r) => sum + r.accuracy, 0) / completedResults.length;
    const successCount = completedResults.filter(r => r.withinTolerance).length;
    const success = successCount >= Math.ceil(completedResults.length * 0.7);
    
    setTimeout(() => {
      onComplete(success, averageAccuracy, completedResults);
    }, 2000);
    
    toast({
      title: success ? "Pipetting Successful!" : "Pipetting Failed",
      description: `${successCount}/${completedResults.length} wells within tolerance`,
      variant: success ? "default" : "destructive"
    });
  };

  const resetGame = () => {
    setGameState('setup');
    setPipetteState({
      volume: 0,
      maxVolume: Math.max(...targetVolumes) * 1.2,
      position: [0, 0, 0],
      isAspirating: false,
      isDispensing: false
    });
    setWells(prev => prev.map(w => ({ ...w, currentVolume: 0, completed: false, accuracy: undefined })));
    setSelectedWell(null);
    setCurrentVolumeSetting(0);
    setResults([]);
    setSourceRemaining(sourceVolume);
    setTimeRemaining(120);
    setHandSteadiness(100);
    setMouseMovements(0);
  };

  return (
    <div className="space-y-6">
      {/* Game Header */}
      <GlassmorphicCard intensity="high" color="green">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Droplets className="h-6 w-6 mr-2 text-green-400" />
              Precision Pipetting Mini-Game
            </div>
            <div className="flex items-center space-x-4">
              <Badge className="bg-green-600">
                {precision} precision
              </Badge>
              <Badge className={`${
                difficulty === 'easy' ? 'bg-green-600' :
                difficulty === 'medium' ? 'bg-yellow-600' : 'bg-red-600'
              }`}>
                ±{getTolerance()}% tolerance
              </Badge>
              <Badge className="bg-blue-600">
                {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
      </GlassmorphicCard>

      {/* 3D Pipetting View */}
      <GlassmorphicCard intensity="medium" color="blue">
        <CardContent className="p-0">
          <div className="h-96 w-full bg-gradient-to-b from-gray-900 to-gray-800 rounded-lg overflow-hidden">
            <Canvas camera={{ position: [0, 4, 4], fov: 60 }}>
              <ambientLight intensity={0.6} />
              <pointLight position={[5, 5, 5]} intensity={1} />
              <pointLight position={[-5, -5, -5]} intensity={0.5} />
              
              {/* Source Container */}
              <group position={[-3, -1, 0]}>
                <Cylinder args={[0.5, 0.5, 1]} position={[0, 0.5, 0]}>
                  <meshStandardMaterial color="#6b7280" transparent opacity={0.8} />
                </Cylinder>
                <Cylinder
                  args={[0.48, 0.48, sourceRemaining / sourceVolume]}
                  position={[0, sourceRemaining / (sourceVolume * 2), 0]}
                >
                  <meshStandardMaterial color="#dc2626" />
                </Cylinder>
                <Text
                  position={[0, -0.8, 0]}
                  fontSize={0.1}
                  color="white"
                  anchorX="center"
                  anchorY="middle"
                >
                  Source: {sourceRemaining.toFixed(0)}μL
                </Text>
              </group>
              
              {/* Pipette */}
              <AnimatedPipette
                pipetteState={pipetteState}
                onPositionChange={(pos) => setPipetteState(prev => ({ ...prev, position: pos }))}
              />
              
              {/* Well Plate */}
              <WellPlate
                wells={wells}
                onWellClick={handleWellClick}
                selectedWell={selectedWell}
              />
              
              <OrbitControls enablePan={false} enableZoom={true} enableRotate={true} />
            </Canvas>
          </div>
        </CardContent>
      </GlassmorphicCard>

      {/* Control Panel and Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Control Panel */}
        <GlassmorphicCard intensity="medium" color="purple">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Gauge className="h-5 w-5 mr-2 text-purple-400" />
              Pipette Control
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PrecisionControl
              volume={currentVolumeSetting}
              maxVolume={pipetteState.maxVolume}
              onVolumeChange={setCurrentVolumeSetting}
              precision={precision}
              isActive={gameState === 'setup'}
            />
            
            <div className="space-y-2">
              <Button
                onClick={aspirateSample}
                disabled={gameState !== 'setup' || currentVolumeSetting === 0 || sourceRemaining < currentVolumeSetting}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Beaker className="h-4 w-4 mr-2" />
                Aspirate Sample
              </Button>
              
              <Button
                onClick={dispenseSample}
                disabled={gameState !== 'dispensing' || selectedWell === null || pipetteState.volume === 0}
                className="w-full bg-green-600 hover:bg-green-700 text-white"
              >
                <FlaskConical className="h-4 w-4 mr-2" />
                Dispense Sample
              </Button>
            </div>
            
            {selectedWell !== null && (
              <div className="bg-white/5 p-3 rounded border border-white/10">
                <div className="text-white text-sm font-medium mb-1">
                  Selected Well: {selectedWell + 1}
                </div>
                <div className="text-white/60 text-xs">
                  Target: {wells[selectedWell]?.targetVolume}μL
                </div>
              </div>
            )}
          </CardContent>
        </GlassmorphicCard>

        {/* Status and Results */}
        <GlassmorphicCard intensity="medium" color="orange">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Target className="h-5 w-5 mr-2 text-orange-400" />
              Performance Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Current Status */}
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-white/80">Hand Steadiness:</span>
                <div className="flex items-center space-x-2">
                  <Progress value={handSteadiness} className="h-2 w-16" />
                  <span className={`text-sm font-medium ${
                    handSteadiness >= 90 ? 'text-green-400' :
                    handSteadiness >= 70 ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    {Math.round(handSteadiness)}%
                  </span>
                </div>
              </div>
              
              <div className="flex justify-between text-sm">
                <span className="text-white/80">Pipette Volume:</span>
                <span className="text-white font-medium">{pipetteState.volume.toFixed(1)}μL</span>
              </div>
              
              <div className="flex justify-between text-sm">
                <span className="text-white/80">Wells Completed:</span>
                <span className="text-white font-medium">
                  {wells.filter(w => w.completed).length}/{wells.length}
                </span>
              </div>
            </div>

            {/* Results */}
            {results.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-white font-medium text-sm">Results:</h4>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {results.map(result => (
                    <div key={result.targetId} className="bg-white/5 p-2 rounded border border-white/10">
                      <div className="flex justify-between items-center">
                        <span className="text-white text-xs">
                          Well {result.targetId + 1}
                        </span>
                        <Badge className={`text-xs ${
                          result.withinTolerance ? 'bg-green-600' : 'bg-red-600'
                        }`}>
                          {result.accuracy.toFixed(1)}%
                        </Badge>
                      </div>
                      <div className="text-xs text-white/60">
                        Target: {result.requestedVolume}μL | 
                        Actual: {result.actualVolume.toFixed(1)}μL
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Game Complete Actions */}
            {gameState === 'complete' && (
              <div className="space-y-3">
                <div className="text-center">
                  {results.filter(r => r.withinTolerance).length >= Math.ceil(results.length * 0.7) ? (
                    <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-2" />
                  ) : (
                    <XCircle className="h-12 w-12 text-red-400 mx-auto mb-2" />
                  )}
                  <p className="text-white font-medium">
                    Average Accuracy: {results.length > 0 ? 
                      (results.reduce((sum, r) => sum + r.accuracy, 0) / results.length).toFixed(1) : 0}%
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

export default PipettingMiniGame;