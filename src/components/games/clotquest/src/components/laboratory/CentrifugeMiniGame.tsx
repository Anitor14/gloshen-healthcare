import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Box, Sphere, Cylinder } from '@react-three/drei';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import {
  RotateCw,
  Gauge,
  Timer,
  CheckCircle,
  XCircle,
  RotateCcw,
  Play,
  Pause,
  Square,
  AlertTriangle,
  Thermometer,
  Zap
} from 'lucide-react';
import { useToast } from '../../hooks/use-toast';
import GlassmorphicCard from '../enhanced/GlassmorphicCard';

interface CentrifugeMiniGameProps {
  sampleTubes: Array<{
    id: string;
    type: 'blue' | 'purple' | 'red' | 'green';
    volume: number;
  }>;
  onComplete: (success: boolean, separatedSamples: any[]) => void;
  onCancel: () => void;
  difficulty: 'easy' | 'medium' | 'hard';
}

interface CentrifugeSettings {
  speed: number; // RPM
  time: number; // minutes
  temperature: number; // Celsius
  acceleration: number; // rate of speed increase
}

interface SeparationResult {
  tubeId: string;
  plasmaVolume: number;
  cellVolume: number;
  quality: 'excellent' | 'good' | 'poor' | 'failed';
  hemolysis: boolean;
}

// 3D Centrifuge Rotor Component
const CentrifugeRotor: React.FC<{
  isRunning: boolean;
  speed: number;
  tubes: any[];
  temperature: number;
}> = ({ isRunning, speed, tubes, temperature }) => {
  const rotorRef = useRef<any>();
  const tubeRefs = useRef<any[]>([]);
  
  useFrame((state) => {
    if (rotorRef.current && isRunning) {
      const rotationSpeed = (speed / 1000) * 0.1; // Scale down for visual effect
      rotorRef.current.rotation.y += rotationSpeed;
      
      // Animate tubes with centrifugal force effect
      tubeRefs.current.forEach((tubeRef, index) => {
        if (tubeRef) {
          const angle = (index / tubes.length) * Math.PI * 2;
          const centrifugalForce = speed / 5000; // Scale factor
          tubeRef.rotation.z = Math.sin(angle) * centrifugalForce * 0.2;
        }
      });
    }
  });

  const getTemperatureColor = () => {
    if (temperature < 4) return '#3b82f6'; // Blue for cold
    if (temperature > 25) return '#ef4444'; // Red for hot
    return '#22c55e'; // Green for optimal
  };

  return (
    <group>
      {/* Centrifuge Chamber */}
      <Cylinder args={[2, 2, 1]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#374151" />
      </Cylinder>
      
      {/* Temperature Indicator */}
      <Sphere args={[0.1]} position={[0, 0, 1.2]}>
        <meshStandardMaterial color={getTemperatureColor()} />
      </Sphere>
      
      {/* Rotor */}
      <group ref={rotorRef}>
        <Cylinder args={[1.5, 1.5, 0.2]} position={[0, 0, 0.1]}>
          <meshStandardMaterial color="#6b7280" />
        </Cylinder>
        
        {/* Sample Tubes */}
        {tubes.map((tube, index) => {
          const angle = (index / tubes.length) * Math.PI * 2;
          const x = Math.cos(angle) * 1.2;
          const z = Math.sin(angle) * 1.2;
          
          return (
            <group key={tube.id} position={[x, 0, z]}>
              <Cylinder
                ref={el => tubeRefs.current[index] = el}
                args={[0.1, 0.1, 0.8]}
                position={[0, 0, 0.5]}
              >
                <meshStandardMaterial
                  color={
                    tube.type === 'blue' ? '#3b82f6' :
                    tube.type === 'purple' ? '#8b5cf6' :
                    tube.type === 'red' ? '#ef4444' : '#22c55e'
                  }
                  transparent
                  opacity={0.8}
                />
              </Cylinder>
              
              {/* Sample content */}
              {tube.volume > 0 && (
                <Cylinder
                  args={[0.08, 0.08, tube.volume / 10]}
                  position={[0, 0, 0.1 + tube.volume / 20]}
                >
                  <meshStandardMaterial color="#dc2626" />
                </Cylinder>
              )}
            </group>
          );
        })}
      </group>
      
      {/* Speed indicator particles */}
      {isRunning && speed > 1000 && (
        <group>
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i / 8) * Math.PI * 2;
            const radius = 2.5;
            return (
              <Sphere
                key={i}
                args={[0.02]}
                position={[
                  Math.cos(angle + Date.now() * 0.01) * radius,
                  0,
                  Math.sin(angle + Date.now() * 0.01) * radius
                ]}
              >
                <meshStandardMaterial color="#fbbf24" />
              </Sphere>
            );
          })}
        </group>
      )}
    </group>
  );
};

// Control Panel Component
const CentrifugeControlPanel: React.FC<{
  settings: CentrifugeSettings;
  onSettingsChange: (settings: Partial<CentrifugeSettings>) => void;
  isRunning: boolean;
  onStart: () => void;
  onStop: () => void;
  onPause: () => void;
  isPaused: boolean;
  timeRemaining: number;
  difficulty: string;
}> = ({
  settings,
  onSettingsChange,
  isRunning,
  onStart,
  onStop,
  onPause,
  isPaused,
  timeRemaining,
  difficulty
}) => {
  const getSpeedLimits = () => {
    switch (difficulty) {
      case 'easy': return { min: 500, max: 3000, optimal: [1000, 2000] };
      case 'medium': return { min: 500, max: 5000, optimal: [1500, 3500] };
      case 'hard': return { min: 500, max: 8000, optimal: [2000, 6000] };
      default: return { min: 500, max: 3000, optimal: [1000, 2000] };
    }
  };

  const speedLimits = getSpeedLimits();
  const isOptimalSpeed = settings.speed >= speedLimits.optimal[0] && settings.speed <= speedLimits.optimal[1];
  const isOptimalTime = settings.time >= 3 && settings.time <= 15;
  const isOptimalTemp = settings.temperature >= 4 && settings.temperature <= 20;

  return (
    <div className="space-y-4">
      {/* Speed Control */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-white text-sm font-medium">Speed (RPM)</label>
          <div className="flex items-center space-x-2">
            <Badge className={isOptimalSpeed ? 'bg-green-600' : 'bg-yellow-600'}>
              {settings.speed} RPM
            </Badge>
            {!isOptimalSpeed && (
              <AlertTriangle className="h-4 w-4 text-yellow-400" />
            )}
          </div>
        </div>
        <Slider
          value={[settings.speed]}
          onValueChange={([value]) => onSettingsChange({ speed: value })}
          min={speedLimits.min}
          max={speedLimits.max}
          step={100}
          disabled={isRunning}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-white/60 mt-1">
          <span>{speedLimits.min}</span>
          <span className="text-green-400">Optimal: {speedLimits.optimal[0]}-{speedLimits.optimal[1]}</span>
          <span>{speedLimits.max}</span>
        </div>
      </div>

      {/* Time Control */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-white text-sm font-medium">Time (minutes)</label>
          <div className="flex items-center space-x-2">
            <Badge className={isOptimalTime ? 'bg-green-600' : 'bg-yellow-600'}>
              {settings.time} min
            </Badge>
            {!isOptimalTime && (
              <AlertTriangle className="h-4 w-4 text-yellow-400" />
            )}
          </div>
        </div>
        <Slider
          value={[settings.time]}
          onValueChange={([value]) => onSettingsChange({ time: value })}
          min={1}
          max={30}
          step={1}
          disabled={isRunning}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-white/60 mt-1">
          <span>1 min</span>
          <span className="text-green-400">Optimal: 3-15 min</span>
          <span>30 min</span>
        </div>
      </div>

      {/* Temperature Control */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-white text-sm font-medium">Temperature (°C)</label>
          <div className="flex items-center space-x-2">
            <Badge className={isOptimalTemp ? 'bg-green-600' : 'bg-yellow-600'}>
              {settings.temperature}°C
            </Badge>
            <Thermometer className="h-4 w-4 text-blue-400" />
            {!isOptimalTemp && (
              <AlertTriangle className="h-4 w-4 text-yellow-400" />
            )}
          </div>
        </div>
        <Slider
          value={[settings.temperature]}
          onValueChange={([value]) => onSettingsChange({ temperature: value })}
          min={-10}
          max={40}
          step={1}
          disabled={isRunning}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-white/60 mt-1">
          <span>-10°C</span>
          <span className="text-green-400">Optimal: 4-20°C</span>
          <span>40°C</span>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex space-x-2">
        {!isRunning ? (
          <Button
            onClick={onStart}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
          >
            <Play className="h-4 w-4 mr-2" />
            Start
          </Button>
        ) : (
          <>
            <Button
              onClick={onPause}
              className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white"
            >
              {isPaused ? <Play className="h-4 w-4 mr-2" /> : <Pause className="h-4 w-4 mr-2" />}
              {isPaused ? 'Resume' : 'Pause'}
            </Button>
            <Button
              onClick={onStop}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white"
            >
              <Square className="h-4 w-4 mr-2" />
              Stop
            </Button>
          </>
        )}
      </div>

      {/* Time Remaining */}
      {isRunning && (
        <div className="text-center">
          <div className="text-white text-lg font-bold">
            {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
          </div>
          <Progress value={((settings.time * 60 - timeRemaining) / (settings.time * 60)) * 100} className="h-2 mt-2" />
        </div>
      )}
    </div>
  );
};

const CentrifugeMiniGame: React.FC<CentrifugeMiniGameProps> = ({
  sampleTubes,
  onComplete,
  onCancel,
  difficulty
}) => {
  const { toast } = useToast();
  const [gameState, setGameState] = useState<'setup' | 'running' | 'paused' | 'complete'>('setup');
  const [settings, setSettings] = useState<CentrifugeSettings>({
    speed: 1500,
    time: 10,
    temperature: 20,
    acceleration: 100
  });
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [separationResults, setSeparationResults] = useState<SeparationResult[]>([]);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [vibrationLevel, setVibrationLevel] = useState(0);
  
  const gameTimerRef = useRef<NodeJS.Timeout | null>(null);
  const accelerationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleSettingsChange = useCallback((newSettings: Partial<CentrifugeSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  }, []);

  const startCentrifuge = useCallback(() => {
    setGameState('running');
    setTimeRemaining(settings.time * 60);
    setCurrentSpeed(0);
    
    // Acceleration phase
    accelerationTimerRef.current = setInterval(() => {
      setCurrentSpeed(prev => {
        const newSpeed = Math.min(prev + settings.acceleration, settings.speed);
        
        // Calculate vibration based on speed and balance
        const imbalance = sampleTubes.length % 2 === 0 ? 0 : 0.3;
        const speedFactor = newSpeed / 8000;
        const tempFactor = Math.abs(settings.temperature - 20) / 40;
        setVibrationLevel(imbalance + speedFactor + tempFactor);
        
        return newSpeed;
      });
    }, 100);
    
    // Main timer
    gameTimerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          completeCentrifugation();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [settings.time, settings.acceleration, settings.speed, settings.temperature, sampleTubes.length]);

  const pauseCentrifuge = useCallback(() => {
    if (gameState === 'running') {
      setGameState('paused');
      if (gameTimerRef.current) clearInterval(gameTimerRef.current);
      if (accelerationTimerRef.current) clearInterval(accelerationTimerRef.current);
    } else if (gameState === 'paused') {
      setGameState('running');
      startCentrifuge();
    }
  }, [gameState, startCentrifuge]);

  const stopCentrifuge = useCallback(() => {
    setGameState('complete');
    if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    if (accelerationTimerRef.current) clearInterval(accelerationTimerRef.current);
    
    // Deceleration
    const decelInterval = setInterval(() => {
      setCurrentSpeed(prev => {
        const newSpeed = Math.max(prev - 200, 0);
        if (newSpeed === 0) {
          clearInterval(decelInterval);
          completeCentrifugation();
        }
        return newSpeed;
      });
    }, 100);
  }, []);

  const completeCentrifugation = useCallback(() => {
    const results: SeparationResult[] = sampleTubes.map(tube => {
      // Calculate separation quality based on settings
      const speedScore = getSpeedScore(settings.speed);
      const timeScore = getTimeScore(settings.time);
      const tempScore = getTempScore(settings.temperature);
      const vibrationPenalty = vibrationLevel > 0.5 ? 0.8 : 1;
      
      const overallScore = (speedScore + timeScore + tempScore) / 3 * vibrationPenalty;
      
      let quality: 'excellent' | 'good' | 'poor' | 'failed';
      if (overallScore >= 0.9) quality = 'excellent';
      else if (overallScore >= 0.7) quality = 'good';
      else if (overallScore >= 0.5) quality = 'poor';
      else quality = 'failed';
      
      const plasmaPercentage = quality === 'excellent' ? 0.55 : 
                              quality === 'good' ? 0.50 : 
                              quality === 'poor' ? 0.45 : 0.30;
      
      return {
        tubeId: tube.id,
        plasmaVolume: tube.volume * plasmaPercentage,
        cellVolume: tube.volume * (1 - plasmaPercentage),
        quality,
        hemolysis: settings.speed > 6000 || settings.temperature > 30 || vibrationLevel > 0.7
      };
    });
    
    setSeparationResults(results);
    
    const successCount = results.filter(r => r.quality !== 'failed').length;
    const success = successCount >= Math.ceil(results.length * 0.7);
    
    setTimeout(() => {
      onComplete(success, results);
    }, 3000);
    
    toast({
      title: success ? "Centrifugation Successful!" : "Centrifugation Failed",
      description: `${successCount}/${results.length} samples processed successfully`,
      variant: success ? "default" : "destructive"
    });
  }, [sampleTubes, settings.speed, settings.time, settings.temperature, vibrationLevel, difficulty, onComplete, toast]);

  const getSpeedScore = useCallback((speed: number): number => {
    const optimal = difficulty === 'easy' ? [1000, 2000] : 
                   difficulty === 'medium' ? [1500, 3500] : [2000, 6000];
    if (speed >= optimal[0] && speed <= optimal[1]) return 1;
    const distance = Math.min(Math.abs(speed - optimal[0]), Math.abs(speed - optimal[1]));
    return Math.max(0, 1 - distance / 2000);
  }, [difficulty]);

  const getTimeScore = useCallback((time: number): number => {
    if (time >= 3 && time <= 15) return 1;
    if (time < 3) return Math.max(0, time / 3);
    return Math.max(0, 1 - (time - 15) / 15);
  }, []);

  const getTempScore = useCallback((temp: number): number => {
    if (temp >= 4 && temp <= 20) return 1;
    const distance = temp < 4 ? 4 - temp : temp - 20;
    return Math.max(0, 1 - distance / 20);
  }, []);

  const resetGame = useCallback(() => {
    setGameState('setup');
    setTimeRemaining(0);
    setSeparationResults([]);
    setCurrentSpeed(0);
    setVibrationLevel(0);
    if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    if (accelerationTimerRef.current) clearInterval(accelerationTimerRef.current);
  }, []);

  return (
    <div className="space-y-6">
      {/* Game Header */}
      <GlassmorphicCard intensity="high" color="purple">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <RotateCw className="h-6 w-6 mr-2 text-purple-400" />
              Centrifuge Operation Mini-Game
            </div>
            <div className="flex items-center space-x-4">
              <Badge className="bg-purple-600">
                {sampleTubes.length} Samples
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

      {/* 3D Centrifuge View */}
      <GlassmorphicCard intensity="medium" color="blue">
        <CardContent className="p-0">
          <div className="h-96 w-full bg-gradient-to-b from-gray-900 to-gray-800 rounded-lg overflow-hidden">
            <Canvas camera={{ position: [4, 3, 4], fov: 60 }}>
              <ambientLight intensity={0.6} />
              <pointLight position={[5, 5, 5]} intensity={1} />
              <pointLight position={[-5, -5, -5]} intensity={0.5} />
              
              <CentrifugeRotor
                isRunning={gameState === 'running'}
                speed={currentSpeed}
                tubes={sampleTubes}
                temperature={settings.temperature}
              />
              
              {/* Vibration effect */}
              {vibrationLevel > 0.5 && (
                <group>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Sphere
                      key={i}
                      args={[0.05]}
                      position={[
                        (Math.random() - 0.5) * vibrationLevel * 2,
                        3 + Math.random() * vibrationLevel,
                        (Math.random() - 0.5) * vibrationLevel * 2
                      ]}
                    >
                      <meshStandardMaterial color="#ef4444" />
                    </Sphere>
                  ))}
                </group>
              )}
              
              <OrbitControls enablePan={false} enableZoom={true} enableRotate={true} />
            </Canvas>
          </div>
        </CardContent>
      </GlassmorphicCard>

      {/* Control Panel and Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Control Panel */}
        <GlassmorphicCard intensity="medium" color="green">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Gauge className="h-5 w-5 mr-2 text-green-400" />
              Control Panel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CentrifugeControlPanel
              settings={settings}
              onSettingsChange={handleSettingsChange}
              isRunning={gameState === 'running'}
              onStart={startCentrifuge}
              onStop={stopCentrifuge}
              onPause={pauseCentrifuge}
              isPaused={gameState === 'paused'}
              timeRemaining={timeRemaining}
              difficulty={difficulty}
            />
          </CardContent>
        </GlassmorphicCard>

        {/* Status and Results */}
        <GlassmorphicCard intensity="medium" color="orange">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Zap className="h-5 w-5 mr-2 text-orange-400" />
              Status & Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Current Status */}
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-white/80">Current Speed:</span>
                <span className="text-white font-medium">{Math.round(currentSpeed)} RPM</span>
              </div>
              
              <div className="flex justify-between text-sm">
                <span className="text-white/80">Vibration Level:</span>
                <div className="flex items-center space-x-2">
                  <Progress value={vibrationLevel * 100} className="h-2 w-16" />
                  <span className={`text-sm font-medium ${
                    vibrationLevel < 0.3 ? 'text-green-400' :
                    vibrationLevel < 0.7 ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    {vibrationLevel < 0.3 ? 'Low' : vibrationLevel < 0.7 ? 'Medium' : 'High'}
                  </span>
                </div>
              </div>
              
              <div className="flex justify-between text-sm">
                <span className="text-white/80">Temperature:</span>
                <span className={`font-medium ${
                  settings.temperature >= 4 && settings.temperature <= 20 ? 'text-green-400' : 'text-yellow-400'
                }`}>
                  {settings.temperature}°C
                </span>
              </div>
            </div>

            {/* Separation Results */}
            {separationResults.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-white font-medium text-sm">Separation Results:</h4>
                {separationResults.map(result => (
                  <div key={result.tubeId} className="bg-white/5 p-2 rounded border border-white/10">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-white text-xs">
                        Tube {result.tubeId.slice(-1)}
                      </span>
                      <Badge className={`text-xs ${
                        result.quality === 'excellent' ? 'bg-green-600' :
                        result.quality === 'good' ? 'bg-blue-600' :
                        result.quality === 'poor' ? 'bg-yellow-600' : 'bg-red-600'
                      }`}>
                        {result.quality}
                      </Badge>
                    </div>
                    <div className="text-xs text-white/60">
                      Plasma: {result.plasmaVolume.toFixed(1)}mL | 
                      Cells: {result.cellVolume.toFixed(1)}mL
                      {result.hemolysis && <span className="text-red-400 ml-2">⚠ Hemolysis</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Game Complete Actions */}
            {gameState === 'complete' && (
              <div className="space-y-3">
                <div className="text-center">
                  {separationResults.filter(r => r.quality !== 'failed').length >= Math.ceil(separationResults.length * 0.7) ? (
                    <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-2" />
                  ) : (
                    <XCircle className="h-12 w-12 text-red-400 mx-auto mb-2" />
                  )}
                </div>
                <Button
                  onClick={resetGame}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Run Again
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

export default CentrifugeMiniGame;