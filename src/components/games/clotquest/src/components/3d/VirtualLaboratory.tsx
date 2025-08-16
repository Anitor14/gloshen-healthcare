import React, { useState, useRef, useCallback, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Box, Sphere, Cylinder } from '@react-three/drei';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Beaker, Microscope, TestTube, FlaskConical, Zap } from 'lucide-react';
import GlassmorphicCard from '../enhanced/GlassmorphicCard';
import * as THREE from 'three';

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

interface VirtualLaboratoryProps {
  availableTests: DiagnosticTest[];
  selectedTests: DiagnosticTest[];
  onOrderTest: (test: DiagnosticTest) => void;
  sampleCollected: boolean;
  currency: number;
}

// 3D Lab Equipment Components
const LabAnalyzer = React.memo(({ position, onClick, isActive }: { position: [number, number, number], onClick: () => void, isActive: boolean }) => {
  const meshRef = useRef<THREE.Mesh>(null!);
  
  useFrame(useCallback((state) => {
    if (meshRef.current && isActive) {
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime) * 0.1;
    }
  }, [isActive]));

  return (
    <group position={position} onClick={onClick}>
      <Box ref={meshRef} args={[2, 1.5, 1]} position={[0, 0.75, 0]}>
        <meshStandardMaterial color={isActive ? "#4ade80" : "#64748b"} />
      </Box>
      <Box args={[2.2, 0.1, 1.2]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#1e293b" />
      </Box>
      <Text
        position={[0, 1.8, 0]}
        fontSize={0.2}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        Analyzer
      </Text>
    </group>
  );
});

const Centrifuge = React.memo(({ position, onClick, isActive }: { position: [number, number, number], onClick: () => void, isActive: boolean }) => {
  const meshRef = useRef<THREE.Mesh>(null!);
  
  useFrame(useCallback((state) => {
    if (meshRef.current && isActive) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 5;
    }
  }, [isActive]));

  return (
    <group position={position} onClick={onClick}>
      <Cylinder ref={meshRef} args={[0.8, 0.8, 1]} position={[0, 0.5, 0]}>
        <meshStandardMaterial color={isActive ? "#3b82f6" : "#475569"} />
      </Cylinder>
      <Cylinder args={[0.9, 0.9, 0.1]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#1e293b" />
      </Cylinder>
      <Text
        position={[0, 1.5, 0]}
        fontSize={0.2}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        Centrifuge
      </Text>
    </group>
  );
});

const Microscope3D = React.memo(({ position, onClick, isActive }: { position: [number, number, number], onClick: () => void, isActive: boolean }) => {
  return (
    <group position={position} onClick={onClick}>
      <Cylinder args={[0.3, 0.3, 1.5]} position={[0, 0.75, 0]}>
        <meshStandardMaterial color={isActive ? "#8b5cf6" : "#6b7280"} />
      </Cylinder>
      <Sphere args={[0.4]} position={[0, 1.6, 0]}>
        <meshStandardMaterial color={isActive ? "#a855f7" : "#6b7280"} />
      </Sphere>
      <Box args={[1, 0.1, 0.8]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#1e293b" />
      </Box>
      <Text
        position={[0, 2.2, 0]}
        fontSize={0.2}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        Microscope
      </Text>
    </group>
  );
});

const SampleRack = React.memo(({ position, onClick, isActive }: { position: [number, number, number], onClick: () => void, isActive: boolean }) => {
  const sampleTubes = useMemo(() => 
    Array.from({ length: 6 }).map((_, i) => ({
      key: i,
      position: [-0.6 + (i * 0.24), 0.5, 0] as [number, number, number]
    })),
    []
  );

  return (
    <group position={position} onClick={onClick}>
      <Box args={[1.5, 0.3, 1]} position={[0, 0.15, 0]}>
        <meshStandardMaterial color={isActive ? "#ef4444" : "#64748b"} />
      </Box>
      {/* Sample tubes */}
      {sampleTubes.map((tube) => (
        <Cylinder
          key={tube.key}
          args={[0.05, 0.05, 0.4]}
          position={tube.position}
        >
          <meshStandardMaterial color={isActive ? "#fbbf24" : "#9ca3af"} />
        </Cylinder>
      ))}
      <Text
        position={[0, 1, 0]}
        fontSize={0.2}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        Sample Rack
      </Text>
    </group>
  );
});

const VirtualLaboratory: React.FC<VirtualLaboratoryProps> = React.memo(({
  availableTests,
  selectedTests,
  onOrderTest,
  sampleCollected,
  currency
}) => {
  const [activeEquipment, setActiveEquipment] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('basic');

  const getCategoryColor = useCallback((category: string) => {
    switch (category) {
      case 'basic': return 'bg-green-600';
      case 'specialized': return 'bg-blue-600';
      case 'genetic': return 'bg-purple-600';
      case 'microscopy': return 'bg-orange-600';
      case 'imaging': return 'bg-red-600';
      default: return 'bg-gray-600';
    }
  }, []);

  const getCategoryIcon = useCallback((category: string) => {
    switch (category) {
      case 'basic': return <TestTube className="h-4 w-4" />;
      case 'specialized': return <Beaker className="h-4 w-4" />;
      case 'genetic': return <FlaskConical className="h-4 w-4" />;
      case 'microscopy': return <Microscope className="h-4 w-4" />;
      case 'imaging': return <Zap className="h-4 w-4" />;
      default: return <TestTube className="h-4 w-4" />;
    }
  }, []);

  const handleEquipmentClick = useCallback((equipment: string, category: string) => {
    setActiveEquipment(equipment);
    setSelectedCategory(category);
  }, []);

  const filteredTests = useMemo(() => 
    availableTests.filter(test => test.category === selectedCategory),
    [availableTests, selectedCategory]
  );

  const categories = useMemo(() => 
    ['basic', 'specialized', 'genetic', 'microscopy', 'imaging'],
    []
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 3D Laboratory Environment */}
      <GlassmorphicCard intensity="medium" color="blue" className="h-96">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Beaker className="h-6 w-6 mr-2 text-blue-400" />
            Virtual Laboratory
          </CardTitle>
        </CardHeader>
        <CardContent className="h-full">
          <Canvas camera={{ position: [5, 5, 5], fov: 60 }}>
            <ambientLight intensity={0.4} />
            <pointLight position={[10, 10, 10]} intensity={1} />
            <pointLight position={[-10, -10, -10]} intensity={0.5} />
            
            {/* Lab Equipment */}
            <LabAnalyzer 
              position={[-3, 0, 0]} 
              onClick={() => handleEquipmentClick('analyzer', 'basic')}
              isActive={activeEquipment === 'analyzer'}
            />
            <Centrifuge 
              position={[0, 0, -3]} 
              onClick={() => handleEquipmentClick('centrifuge', 'specialized')}
              isActive={activeEquipment === 'centrifuge'}
            />
            <Microscope3D 
              position={[3, 0, 0]} 
              onClick={() => handleEquipmentClick('microscope', 'microscopy')}
              isActive={activeEquipment === 'microscope'}
            />
            <SampleRack 
              position={[0, 0, 3]} 
              onClick={() => handleEquipmentClick('samples', 'genetic')}
              isActive={activeEquipment === 'samples'}
            />
            
            {/* Lab Floor */}
            <Box args={[12, 0.1, 12]} position={[0, -0.5, 0]}>
              <meshStandardMaterial color="#1e293b" />
            </Box>
            
            <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
          </Canvas>
        </CardContent>
      </GlassmorphicCard>

      {/* Equipment Control Panel */}
      <GlassmorphicCard intensity="medium" color="purple">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            {getCategoryIcon(selectedCategory)}
            <span className="ml-2 capitalize">{selectedCategory} Tests</span>
            {activeEquipment && (
              <Badge className="ml-2 bg-green-600">
                {activeEquipment} Active
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 max-h-80 overflow-y-auto">
          {!sampleCollected && (
            <div className="bg-yellow-500/20 p-3 rounded-lg border border-yellow-500/30">
              <p className="text-yellow-300 text-sm font-medium">
                ⚠️ Collect sample first before ordering tests
              </p>
            </div>
          )}
          
          {/* Category Selection */}
          <div className="flex flex-wrap gap-2 mb-4">
            {categories.map((category) => (
              <Button
                key={category}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className={`capitalize ${
                  selectedCategory === category 
                    ? 'bg-purple-600 hover:bg-purple-700' 
                    : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                {getCategoryIcon(category)}
                <span className="ml-1">{category}</span>
              </Button>
            ))}
          </div>

          {/* Available Tests */}
          <div className="space-y-3">
            {filteredTests.map((test) => (
              <div key={test.id} className="bg-white/5 p-4 rounded-lg border border-white/10 hover:bg-white/10 transition-all duration-200">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-white font-bold text-sm">{test.name}</h4>
                  <div className="flex items-center space-x-2">
                    <Badge className={`text-xs ${getCategoryColor(test.category)}`}>
                      {test.cost} QUID
                    </Badge>
                    <Badge variant="outline" className="text-white border-white/30 text-xs">
                      {test.timeToComplete}min
                    </Badge>
                  </div>
                </div>
                <p className="text-white/70 text-xs mb-2">{test.description}</p>
                <div className="flex items-center justify-between">
                  <div className="text-xs text-white/60">
                    Sens: {test.sensitivity}% | Spec: {test.specificity}%
                  </div>
                  <Button
                    size="sm"
                    onClick={() => onOrderTest(test)}
                    disabled={!sampleCollected || selectedTests.some(t => t.id === test.id) || currency < test.cost}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs"
                  >
                    {selectedTests.some(t => t.id === test.id) ? 'Ordered' : 
                     currency < test.cost ? 'Insufficient Funds' : 'Order Test'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </GlassmorphicCard></div>
    </div>
  );
});

export default VirtualLaboratory;