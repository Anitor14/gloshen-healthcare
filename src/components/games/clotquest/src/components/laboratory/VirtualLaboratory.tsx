import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Box, Sphere, Cylinder } from '@react-three/drei';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Microscope,
  TestTube,
  Zap,
  RotateCcw,
  Play,
  Pause,
  CheckCircle,
  Clock,
  Beaker,
  FlaskConical,
  Activity,
  Target,
  Timer,
  Droplets,
  Syringe,
  RotateCw
} from 'lucide-react';
import { useToast } from '../../hooks/use-toast';
import GlassmorphicCard from '../enhanced/GlassmorphicCard';
import BloodCollectionMiniGame from './BloodCollectionMiniGame';
import CentrifugeMiniGame from './CentrifugeMiniGame';
import PipettingMiniGame from './PipettingMiniGame';

interface DiagnosticTest {
  id: string;
  name: string;
  category: 'basic' | 'specialized' | 'genetic' | 'microscopy' | 'imaging';
  cost: number;
  timeToComplete: number;
  description: string;
  indications: string[];
  normalRange: string;
  specificity: number;
  sensitivity: number;
  tubeType?: string;
}

interface LabEquipment {
  id: string;
  name: string;
  type: 'analyzer' | 'centrifuge' | 'microscope' | 'pipette' | 'incubator';
  status: 'idle' | 'running' | 'maintenance' | 'error';
  position: [number, number, number];
  tests: string[];
  processingTime: number;
}

interface SampleTube {
  id: string;
  type: 'blue' | 'purple' | 'red' | 'green';
  volume: number;
  collected: boolean;
  position: [number, number, number];
}

interface VirtualLaboratoryProps {
  availableTests: DiagnosticTest[];
  selectedTests: DiagnosticTest[];
  onTestComplete: (testId: string, result: any) => void;
  onSampleCollect: (tubeType: string) => void;
  sampleCollected: boolean;
}

// 3D Laboratory Equipment Components
const LabAnalyzer: React.FC<{ position: [number, number, number]; status: string }> = ({ position, status }) => {
  const meshRef = useRef<any>();
  
  useFrame((state) => {
    if (meshRef.current && status === 'running') {
      meshRef.current.rotation.y += 0.01;
    }
  });

  const getStatusColor = () => {
    switch (status) {
      case 'running': return '#22c55e';
      case 'error': return '#ef4444';
      case 'maintenance': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  return (
    <group position={position}>
      <Box ref={meshRef} args={[2, 1.5, 1]} position={[0, 0.75, 0]}>
        <meshStandardMaterial color={getStatusColor()} />
      </Box>
      <Box args={[2.2, 0.1, 1.2]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#374151" />
      </Box>
      <Text
        position={[0, 1.8, 0]}
        fontSize={0.2}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        Hematology Analyzer
      </Text>
    </group>
  );
};

const Centrifuge: React.FC<{ position: [number, number, number]; isRunning: boolean }> = ({ position, isRunning }) => {
  const meshRef = useRef<any>();
  
  useFrame(() => {
    if (meshRef.current && isRunning) {
      meshRef.current.rotation.y += 0.2;
    }
  });

  return (
    <group position={position}>
      <Cylinder ref={meshRef} args={[0.8, 0.8, 0.6]} position={[0, 0.3, 0]}>
        <meshStandardMaterial color={isRunning ? '#3b82f6' : '#6b7280'} />
      </Cylinder>
      <Cylinder args={[1, 1, 0.1]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#374151" />
      </Cylinder>
      <Text
        position={[0, 1.2, 0]}
        fontSize={0.15}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        Centrifuge
      </Text>
    </group>
  );
};

const SampleTubeRack: React.FC<{ tubes: SampleTube[]; onTubeSelect: (tube: SampleTube) => void }> = ({ tubes, onTubeSelect }) => {
  const getTubeColor = (type: string) => {
    switch (type) {
      case 'blue': return '#3b82f6';
      case 'purple': return '#8b5cf6';
      case 'red': return '#ef4444';
      case 'green': return '#22c55e';
      default: return '#6b7280';
    }
  };

  return (
    <group position={[3, 0, 0]}>
      <Box args={[2, 0.2, 1]} position={[0, 0.1, 0]}>
        <meshStandardMaterial color="#374151" />
      </Box>
      {tubes.map((tube, index) => (
        <group key={tube.id} position={[(-tubes.length / 2 + index) * 0.3, 0.5, 0]}>
          <Cylinder
            args={[0.08, 0.08, 0.8]}
            onClick={() => onTubeSelect(tube)}
          >
            <meshStandardMaterial color={getTubeColor(tube.type)} transparent opacity={tube.collected ? 0.8 : 0.3} />
          </Cylinder>
          {tube.collected && (
            <Cylinder args={[0.06, 0.06, 0.6]} position={[0, -0.1, 0]}>
              <meshStandardMaterial color="#dc2626" />
            </Cylinder>
          )}
        </group>
      ))}
      <Text
        position={[0, 1.5, 0]}
        fontSize={0.15}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        Sample Tubes
      </Text>
    </group>
  );
};

const MicroscopeStation: React.FC<{ position: [number, number, number]; inUse: boolean }> = ({ position, inUse }) => {
  return (
    <group position={position}>
      {/* Microscope base */}
      <Cylinder args={[0.6, 0.6, 0.2]} position={[0, 0.1, 0]}>
        <meshStandardMaterial color="#374151" />
      </Cylinder>
      {/* Microscope body */}
      <Cylinder args={[0.3, 0.3, 1]} position={[0, 0.7, 0]}>
        <meshStandardMaterial color={inUse ? '#22c55e' : '#6b7280'} />
      </Cylinder>
      {/* Eyepiece */}
      <Cylinder args={[0.1, 0.1, 0.3]} position={[0, 1.35, 0]} rotation={[Math.PI / 6, 0, 0]}>
        <meshStandardMaterial color="#1f2937" />
      </Cylinder>
      {/* Objective lens */}
      <Cylinder args={[0.08, 0.08, 0.2]} position={[0, 0.3, 0]}>
        <meshStandardMaterial color="#1f2937" />
      </Cylinder>
      <Text
        position={[0, 1.8, 0]}
        fontSize={0.15}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        Microscope
      </Text>
    </group>
  );
};

const VirtualLaboratory: React.FC<VirtualLaboratoryProps> = ({
  availableTests,
  selectedTests,
  onTestComplete,
  onSampleCollect,
  sampleCollected
}) => {
  const { toast } = useToast();
  const [labEquipment, setLabEquipment] = useState<LabEquipment[]>([
    {
      id: 'analyzer1',
      name: 'Hematology Analyzer',
      type: 'analyzer',
      status: 'idle',
      position: [-3, 0, 0],
      tests: ['pt', 'aptt', 'platelet_count', 'inr', 'd_dimer', 'fibrinogen'],
      processingTime: 5
    },
    {
      id: 'centrifuge1',
      name: 'High-Speed Centrifuge',
      type: 'centrifuge',
      status: 'idle',
      position: [0, 0, -2],
      tests: ['factor_viii', 'factor_ix', 'vwf_antigen', 'vwf_activity'],
      processingTime: 3
    },
    {
      id: 'microscope1',
      name: 'Research Microscope',
      type: 'microscope',
      status: 'idle',
      position: [-3, 0, 2],
      tests: ['peripheral_smear', 'bone_marrow'],
      processingTime: 10
    }
  ]);

  const [sampleTubes, setSampleTubes] = useState<SampleTube[]>([
    { id: 'blue1', type: 'blue', volume: 0, collected: false, position: [0, 0, 0] },
    { id: 'purple1', type: 'purple', volume: 0, collected: false, position: [0.3, 0, 0] },
    { id: 'red1', type: 'red', volume: 0, collected: false, position: [0.6, 0, 0] },
    { id: 'green1', type: 'green', volume: 0, collected: false, position: [0.9, 0, 0] }
  ]);

  const [processingTests, setProcessingTests] = useState<string[]>([]);
  const [completedTests, setCompletedTests] = useState<string[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<string | null>(null);
  const [showSampleCollection, setShowSampleCollection] = useState(false);
  const [activeMiniGame, setActiveMiniGame] = useState<'blood' | 'centrifuge' | 'pipetting' | null>(null);
  const [miniGameData, setMiniGameData] = useState<any>(null);
  const [sampleProcessingStep, setSampleProcessingStep] = useState<'collection' | 'processing' | 'analysis' | 'complete'>('collection');

  const handleTubeSelect = (tube: SampleTube) => {
    if (!tube.collected) {
      setSampleTubes(prev => prev.map(t => 
        t.id === tube.id ? { ...t, collected: true, volume: 5 } : t
      ));
      onSampleCollect(tube.type);
      toast({
        title: "Sample Collected",
        description: `${tube.type.charAt(0).toUpperCase() + tube.type.slice(1)} top tube collected successfully`,
      });
    }
  };

  const handleEquipmentSelect = (equipmentId: string) => {
    const equipment = labEquipment.find(eq => eq.id === equipmentId);
    if (!equipment) return;
    
    setSelectedEquipment(equipmentId);
    
    // Launch appropriate mini-game based on equipment
    if (equipment.id === 'centrifuge1' && sampleProcessingStep === 'processing') {
      setActiveMiniGame('centrifuge');
      setMiniGameData({
        samples: sampleTubes.filter(tube => tube.collected),
        speed: 3000,
        duration: 300,
        difficulty: 'medium'
      });
    } else if (equipment.id === 'analyzer1' && sampleProcessingStep === 'analysis') {
      setActiveMiniGame('pipetting');
      setMiniGameData({
        sourceVolume: 1000,
        targetVolumes: [10, 25, 50, 100],
        precision: 'high',
        difficulty: 'medium'
      });
    }
    
    toast({
      title: `${equipment.name} Selected`,
      description: `Status: ${equipment.status}`,
    });
  };

  const processTest = (test: DiagnosticTest, equipmentId: string) => {
    const equipment = labEquipment.find(eq => eq.id === equipmentId);
    if (!equipment || !equipment.tests.includes(test.id)) {
      toast({
        title: "Equipment Incompatible",
        description: `This test cannot be run on ${equipment?.name}`,
        variant: "destructive"
      });
      return;
    }

    setProcessingTests(prev => [...prev, test.id]);
    setLabEquipment(prev => prev.map(eq => 
      eq.id === equipmentId ? { ...eq, status: 'running' } : eq
    ));

    // Simulate test processing
    setTimeout(() => {
      setProcessingTests(prev => prev.filter(id => id !== test.id));
      setCompletedTests(prev => [...prev, test.id]);
      setLabEquipment(prev => prev.map(eq => 
        eq.id === equipmentId ? { ...eq, status: 'idle' } : eq
      ));
      
      onTestComplete(test.id, {
        testId: test.id,
        value: 'Normal',
        interpretation: 'Test completed successfully',
        abnormalFlags: [],
        followUpSuggestions: []
      });

      toast({
        title: "Test Complete",
        description: `${test.name} has been completed`,
      });
    }, test.timeToComplete * 1000);
  };

  // Mini-game handlers
  const handleBloodCollectionComplete = (success: boolean, volume: number, accuracy: number) => {
    if (success) {
      setSampleTubes(prev => prev.map(tube => 
        tube.id === 'blue1' 
          ? { ...tube, collected: true, volume }
          : tube
      ));
      setSampleProcessingStep('processing');
      toast({
        title: "Blood Collection Successful!",
        description: `Collected ${volume}mL with ${accuracy.toFixed(1)}% accuracy`,
      });
    } else {
      toast({
        title: "Blood Collection Failed",
        description: "Please try again",
        variant: "destructive"
      });
    }
    setActiveMiniGame(null);
    setMiniGameData(null);
  };

  const handleCentrifugeComplete = (success: boolean, results: any[]) => {
    if (success) {
      setSampleTubes(prev => prev.map(tube => 
        results.some(r => r.tubeId === tube.id) 
          ? { ...tube, collected: true, volume: tube.volume }
          : tube
      ));
      setSampleProcessingStep('analysis');
      toast({
        title: "Centrifugation Complete!",
        description: "Samples are ready for analysis",
      });
    } else {
      toast({
        title: "Centrifugation Failed",
        description: "Please try again",
        variant: "destructive"
      });
    }
    setActiveMiniGame(null);
    setMiniGameData(null);
  };

  const handlePipettingComplete = (success: boolean, accuracy: number, results: any[]) => {
    if (success) {
      setSampleProcessingStep('complete');
      toast({
        title: "Pipetting Complete!",
        description: `Analysis ready with ${accuracy.toFixed(1)}% accuracy`,
      });
    } else {
      toast({
        title: "Pipetting Failed",
        description: "Please try again",
        variant: "destructive"
      });
    }
    setActiveMiniGame(null);
    setMiniGameData(null);
  };

  const startBloodCollection = () => {
    setActiveMiniGame('blood');
    setMiniGameData({
      targetVolume: 5,
      difficulty: 'medium',
      patientType: 'adult'
    });
  };

  const getEquipmentForTest = (testId: string): LabEquipment | null => {
    return labEquipment.find(eq => eq.tests.includes(testId)) || null;
  };

  const getStepStatus = (step: string) => {
    switch (step) {
      case 'collection':
        return sampleProcessingStep === 'collection' ? 'active' : 
               ['processing', 'analysis', 'complete'].includes(sampleProcessingStep) ? 'completed' : 'pending';
      case 'processing':
        return sampleProcessingStep === 'processing' ? 'active' : 
               ['analysis', 'complete'].includes(sampleProcessingStep) ? 'completed' : 'pending';
      case 'analysis':
        return sampleProcessingStep === 'analysis' ? 'active' : 
               sampleProcessingStep === 'complete' ? 'completed' : 'pending';
      case 'complete':
        return sampleProcessingStep === 'complete' ? 'completed' : 'pending';
      default:
        return 'pending';
    }
  };

  return (
    <div className="space-y-6">
      {/* 3D Laboratory View */}
      <GlassmorphicCard intensity="medium" color="blue">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Beaker className="h-6 w-6 mr-2 text-blue-400" />
            Virtual Laboratory Environment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-96 w-full bg-gradient-to-b from-gray-900 to-gray-800 rounded-lg overflow-hidden">
            <Canvas camera={{ position: [8, 6, 8], fov: 60 }}>
              <ambientLight intensity={0.4} />
              <pointLight position={[10, 10, 10]} intensity={1} />
              <pointLight position={[-10, -10, -10]} intensity={0.5} />
              
              {/* Laboratory Floor */}
              <Box args={[20, 0.1, 20]} position={[0, -0.05, 0]}>
                <meshStandardMaterial color="#1f2937" />
              </Box>
              
              {/* Equipment */}
              {labEquipment.map(equipment => {
                switch (equipment.type) {
                  case 'analyzer':
                    return (
                      <LabAnalyzer
                        key={equipment.id}
                        position={equipment.position}
                        status={equipment.status}
                      />
                    );
                  case 'centrifuge':
                    return (
                      <Centrifuge
                        key={equipment.id}
                        position={equipment.position}
                        isRunning={equipment.status === 'running'}
                      />
                    );
                  case 'microscope':
                    return (
                      <MicroscopeStation
                        key={equipment.id}
                        position={equipment.position}
                        inUse={equipment.status === 'running'}
                      />
                    );
                  default:
                    return null;
                }
              })}
              
              {/* Sample Tube Rack */}
              <SampleTubeRack tubes={sampleTubes} onTubeSelect={handleTubeSelect} />
              
              <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
            </Canvas>
          </div>
        </CardContent>
      </GlassmorphicCard>

      {/* Laboratory Control Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Equipment Status */}
        <GlassmorphicCard intensity="medium" color="green">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Settings className="h-5 w-5 mr-2 text-green-400" />
              Equipment Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {labEquipment.map(equipment => (
              <div key={equipment.id} className="bg-white/5 p-3 rounded-lg border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-white font-medium text-sm">{equipment.name}</h4>
                  <Badge 
                    className={`text-xs ${
                      equipment.status === 'running' ? 'bg-green-600' :
                      equipment.status === 'error' ? 'bg-red-600' :
                      equipment.status === 'maintenance' ? 'bg-yellow-600' :
                      'bg-gray-600'
                    }`}
                  >
                    {equipment.status.charAt(0).toUpperCase() + equipment.status.slice(1)}
                  </Badge>
                </div>
                <div className="text-xs text-white/60">
                  Compatible Tests: {equipment.tests.length}
                </div>
                {equipment.status === 'running' && (
                  <div className="mt-2">
                    <Progress value={75} className="h-1" />
                    <div className="text-xs text-white/60 mt-1">Processing...</div>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </GlassmorphicCard>

        {/* Sample Processing Workflow */}
        <GlassmorphicCard intensity="medium" color="indigo">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Activity className="h-5 w-5 mr-2 text-indigo-400" />
              Sample Processing Workflow
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4 mb-6">
              {[
                { step: 'collection', icon: Syringe, label: 'Collection', color: 'purple' },
                { step: 'processing', icon: RotateCw, label: 'Processing', color: 'blue' },
                { step: 'analysis', icon: Droplets, label: 'Analysis', color: 'green' },
                { step: 'complete', icon: CheckCircle, label: 'Complete', color: 'emerald' }
              ].map(({ step, icon: Icon, label, color }) => {
                const status = getStepStatus(step);
                return (
                  <div key={step} className="text-center">
                    <div className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-2 ${
                      status === 'completed' ? `bg-${color}-600` :
                      status === 'active' ? `bg-${color}-500 animate-pulse` :
                      'bg-gray-600'
                    }`}>
                      <Icon className={`h-6 w-6 ${
                        status === 'completed' || status === 'active' ? 'text-white' : 'text-gray-400'
                      }`} />
                    </div>
                    <div className={`text-sm font-medium ${
                      status === 'completed' || status === 'active' ? 'text-white' : 'text-gray-400'
                    }`}>
                      {label}
                    </div>
                    <Badge className={`text-xs mt-1 ${
                      status === 'completed' ? 'bg-green-600' :
                      status === 'active' ? 'bg-blue-600' :
                      'bg-gray-600'
                    }`}>
                      {status}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </GlassmorphicCard>

        {/* Sample Collection */}
        <GlassmorphicCard intensity="medium" color="purple">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <TestTube className="h-5 w-5 mr-2 text-purple-400" />
              Sample Collection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {sampleTubes.map(tube => (
                <div key={tube.id} className="bg-white/5 p-3 rounded-lg border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div 
                        className={`w-3 h-3 rounded-full ${
                          tube.type === 'blue' ? 'bg-blue-500' :
                          tube.type === 'purple' ? 'bg-purple-500' :
                          tube.type === 'red' ? 'bg-red-500' :
                          'bg-green-500'
                        }`}
                      />
                      <span className="text-white text-sm capitalize">{tube.type} Top</span>
                    </div>
                    <Badge className={`text-xs ${tube.collected ? 'bg-green-600' : 'bg-gray-600'}`}>
                      {tube.collected ? 'Collected' : 'Empty'}
                    </Badge>
                  </div>
                  {tube.collected && (
                    <div className="text-xs text-white/60">
                      Volume: {tube.volume}mL
                    </div>
                  )}
                </div>
              ))}
            </div>
            <Button
              onClick={startBloodCollection}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white"
              disabled={sampleTubes.every(tube => tube.collected) || sampleProcessingStep !== 'collection'}
            >
              <Droplets className="h-4 w-4 mr-2" />
              {sampleProcessingStep === 'collection' ? 'Collect Samples' : 'Collection Complete'}
            </Button>
          </CardContent>
        </GlassmorphicCard>
      </div>

      {/* Test Processing Queue */}
      <GlassmorphicCard intensity="medium" color="orange">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Activity className="h-5 w-5 mr-2 text-orange-400" />
            Test Processing Queue
          </CardTitle>
        </CardHeader>
        <CardContent>
          {processingTests.length === 0 && completedTests.length === 0 ? (
            <p className="text-white/60 text-center py-4">No tests in queue</p>
          ) : (
            <div className="space-y-3">
              {processingTests.map(testId => {
                const test = availableTests.find(t => t.id === testId);
                const equipment = getEquipmentForTest(testId);
                return (
                  <div key={testId} className="bg-white/5 p-3 rounded-lg border border-white/10">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-white font-medium text-sm">{test?.name}</h4>
                      <Badge className="bg-blue-600 text-xs">Processing</Badge>
                    </div>
                    <div className="flex items-center space-x-4 text-xs text-white/60">
                      <span>Equipment: {equipment?.name}</span>
                      <span>Time: {test?.timeToComplete}min</span>
                    </div>
                    <Progress value={60} className="h-1 mt-2" />
                  </div>
                );
              })}
              
              {completedTests.map(testId => {
                const test = availableTests.find(t => t.id === testId);
                return (
                  <div key={testId} className="bg-white/5 p-3 rounded-lg border border-white/10">
                    <div className="flex items-center justify-between">
                      <h4 className="text-white font-medium text-sm">{test?.name}</h4>
                      <Badge className="bg-green-600 text-xs">Completed</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </GlassmorphicCard>

      {/* Quick Test Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {selectedTests.slice(0, 3).map(test => {
          const equipment = getEquipmentForTest(test.id);
          const isProcessing = processingTests.includes(test.id);
          const isCompleted = completedTests.includes(test.id);
          
          return (
            <GlassmorphicCard key={test.id} intensity="low" color="blue">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-white font-medium text-sm">{test.name}</h4>
                  <Badge className={`text-xs ${
                    isCompleted ? 'bg-green-600' :
                    isProcessing ? 'bg-blue-600' :
                    'bg-gray-600'
                  }`}>
                    {isCompleted ? 'Done' : isProcessing ? 'Running' : 'Ready'}
                  </Badge>
                </div>
                <div className="text-xs text-white/60 mb-3">
                  Equipment: {equipment?.name || 'Manual'}
                </div>
                <Button
                  size="sm"
                  onClick={() => equipment && processTest(test, equipment.id)}
                  disabled={!sampleCollected || isProcessing || isCompleted || !equipment}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs"
                >
                  {isCompleted ? 'Completed' : isProcessing ? 'Processing...' : 'Run Test'}
                </Button>
              </CardContent>
            </GlassmorphicCard>
          );
        })}
      </div>

      {/* Mini-Games */}
      {activeMiniGame === 'blood' && miniGameData && (
        <BloodCollectionMiniGame
          targetVolume={miniGameData.targetVolume}
          difficulty={miniGameData.difficulty}
          patientType={miniGameData.patientType}
          onComplete={handleBloodCollectionComplete}
          onClose={() => setActiveMiniGame(null)}
        />
      )}

      {activeMiniGame === 'centrifuge' && miniGameData && (
        <CentrifugeMiniGame
          samples={miniGameData.samples}
          targetSpeed={miniGameData.speed}
          duration={miniGameData.duration}
          difficulty={miniGameData.difficulty}
          onComplete={handleCentrifugeComplete}
          onClose={() => setActiveMiniGame(null)}
        />
      )}

      {activeMiniGame === 'pipetting' && miniGameData && (
        <PipettingMiniGame
          sourceVolume={miniGameData.sourceVolume}
          targetVolumes={miniGameData.targetVolumes}
          precision={miniGameData.precision}
          difficulty={miniGameData.difficulty}
          onComplete={handlePipettingComplete}
          onClose={() => setActiveMiniGame(null)}
        />
      )}
    </div>
  );
};

export default VirtualLaboratory;