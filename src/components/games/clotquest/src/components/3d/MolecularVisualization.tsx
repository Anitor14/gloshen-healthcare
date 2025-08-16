import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text, Sphere, Box, Line } from '@react-three/drei';
import * as THREE from 'three';
import { Factor } from '../../types/cascadeTypes';

interface MolecularVisualizationProps {
  factor: Factor;
  isActive?: boolean;
  onInteraction?: (factorId: string) => void;
}

// Molecular structure data for coagulation factors
const MOLECULAR_STRUCTURES = {
  'factor8': {
    atoms: [
      { position: [0, 0, 0], type: 'C', color: '#4A90E2' },
      { position: [1.5, 0, 0], type: 'N', color: '#E24A4A' },
      { position: [-1.5, 0, 0], type: 'O', color: '#4AE24A' },
      { position: [0, 1.5, 0], type: 'S', color: '#E2E24A' },
      { position: [0, -1.5, 0], type: 'P', color: '#E24AE2' },
    ],
    bonds: [
      { from: [0, 0, 0], to: [1.5, 0, 0] },
      { from: [0, 0, 0], to: [-1.5, 0, 0] },
      { from: [0, 0, 0], to: [0, 1.5, 0] },
      { from: [0, 0, 0], to: [0, -1.5, 0] },
    ]
  },
  'factor9': {
    atoms: [
      { position: [0, 0, 0], type: 'C', color: '#4A90E2' },
      { position: [2, 0, 0], type: 'N', color: '#E24A4A' },
      { position: [-2, 0, 0], type: 'O', color: '#4AE24A' },
      { position: [0, 2, 0], type: 'S', color: '#E2E24A' },
      { position: [1, 1, 1], type: 'C', color: '#4A90E2' },
      { position: [-1, -1, -1], type: 'C', color: '#4A90E2' },
    ],
    bonds: [
      { from: [0, 0, 0], to: [2, 0, 0] },
      { from: [0, 0, 0], to: [-2, 0, 0] },
      { from: [0, 0, 0], to: [0, 2, 0] },
      { from: [0, 0, 0], to: [1, 1, 1] },
      { from: [0, 0, 0], to: [-1, -1, -1] },
    ]
  },
  'fibrinogen': {
    atoms: [
      { position: [0, 0, 0], type: 'C', color: '#4A90E2' },
      { position: [3, 0, 0], type: 'N', color: '#E24A4A' },
      { position: [-3, 0, 0], type: 'N', color: '#E24A4A' },
      { position: [0, 3, 0], type: 'O', color: '#4AE24A' },
      { position: [0, -3, 0], type: 'O', color: '#4AE24A' },
      { position: [1.5, 1.5, 1.5], type: 'S', color: '#E2E24A' },
      { position: [-1.5, -1.5, -1.5], type: 'S', color: '#E2E24A' },
      { position: [2, 2, 0], type: 'P', color: '#E24AE2' },
      { position: [-2, -2, 0], type: 'P', color: '#E24AE2' },
    ],
    bonds: [
      { from: [0, 0, 0], to: [3, 0, 0] },
      { from: [0, 0, 0], to: [-3, 0, 0] },
      { from: [0, 0, 0], to: [0, 3, 0] },
      { from: [0, 0, 0], to: [0, -3, 0] },
      { from: [0, 0, 0], to: [1.5, 1.5, 1.5] },
      { from: [0, 0, 0], to: [-1.5, -1.5, -1.5] },
      { from: [1.5, 1.5, 1.5], to: [2, 2, 0] },
      { from: [-1.5, -1.5, -1.5], to: [-2, -2, 0] },
    ]
  },
  // Default structure for other factors
  'default': {
    atoms: [
      { position: [0, 0, 0], type: 'C', color: '#4A90E2' },
      { position: [1, 0, 0], type: 'N', color: '#E24A4A' },
      { position: [-1, 0, 0], type: 'O', color: '#4AE24A' },
      { position: [0, 1, 0], type: 'S', color: '#E2E24A' },
    ],
    bonds: [
      { from: [0, 0, 0], to: [1, 0, 0] },
      { from: [0, 0, 0], to: [-1, 0, 0] },
      { from: [0, 0, 0], to: [0, 1, 0] },
    ]
  }
};

// Atom component
const Atom: React.FC<{
  position: [number, number, number];
  color: string;
  type: string;
  isHighlighted?: boolean;
}> = React.memo(({ position, color, type, isHighlighted = false }) => {
  const meshRef = useRef<THREE.Mesh>(null!);
  const [hovered, setHovered] = useState(false);

  const handlePointerOver = useCallback(() => setHovered(true), []);
  const handlePointerOut = useCallback(() => setHovered(false), []);

  const atomSize = useMemo(() => {
    return type === 'C' ? 0.15 : type === 'N' ? 0.12 : type === 'O' ? 0.11 : 0.13;
  }, [type]);

  useFrame(useCallback((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.5;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3;
      
      if (isHighlighted) {
        meshRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 3) * 0.1);
      }
    }
  }, [isHighlighted]));

  return (
    <group position={position}>
      <Sphere
        ref={meshRef}
        args={[atomSize, 16, 16]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshStandardMaterial
          color={color}
          emissive={hovered || isHighlighted ? color : '#000000'}
          emissiveIntensity={hovered || isHighlighted ? 0.3 : 0}
          metalness={0.1}
          roughness={0.4}
        />
      </Sphere>
      {hovered && (
        <Text
          position={[0, 0.5, 0]}
          fontSize={0.2}
          color="white"
          anchorX="center"
          anchorY="middle"
        >
          {type}
        </Text>
      )}
    </group>
  );
});

// Bond component
const Bond: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
}> = React.memo(({ from, to }) => {
  const points = useMemo(() => [
    new THREE.Vector3(...from), 
    new THREE.Vector3(...to)
  ], [from, to]);
  
  return (
    <Line
      points={points}
      color="#888888"
      lineWidth={2}
    />
  );
});

// Main molecule component
const Molecule: React.FC<{
  structure: any;
  isActive: boolean;
  onInteraction?: () => void;
}> = React.memo(({ structure, isActive, onInteraction }) => {
  const groupRef = useRef<THREE.Group>(null!);
  const [isHovered, setIsHovered] = useState(false);

  const handlePointerOver = useCallback(() => setIsHovered(true), []);
  const handlePointerOut = useCallback(() => setIsHovered(false), []);

  useFrame(useCallback((state) => {
    if (groupRef.current) {
      if (isActive) {
        groupRef.current.rotation.y = state.clock.elapsedTime * 0.5;
      } else {
        groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.2;
      }
    }
  }, [isActive]));

  return (
    <group
      ref={groupRef}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={onInteraction}
      scale={isHovered ? 1.1 : 1}
    >
      {/* Render atoms */}
      {structure.atoms.map((atom: any, index: number) => (
        <Atom
          key={index}
          position={atom.position}
          color={atom.color}
          type={atom.type}
          isHighlighted={isActive}
        />
      ))}
      
      {/* Render bonds */}
      {structure.bonds.map((bond: any, index: number) => (
        <Bond
          key={index}
          from={bond.from}
          to={bond.to}
        />
      ))}
      
      {/* Glow effect for active molecules */}
      {isActive && (
        <Sphere args={[2, 32, 32]}>
          <meshBasicMaterial
            color="#4A90E2"
            transparent
            opacity={0.1}
            side={THREE.BackSide}
          />
        </Sphere>
      )}
    </group>
  );
});

// Camera controller
const CameraController: React.FC = React.memo(() => {
  const { camera } = useThree();
  
  useEffect(() => {
    camera.position.set(5, 5, 5);
    camera.lookAt(0, 0, 0);
  }, [camera]);
  
  return null;
});

// Main component
const MolecularVisualization: React.FC<MolecularVisualizationProps> = React.memo(({
  factor,
  isActive = false,
  onInteraction
}) => {
  const structure = useMemo(() => 
    MOLECULAR_STRUCTURES[factor.id as keyof typeof MOLECULAR_STRUCTURES] || MOLECULAR_STRUCTURES.default,
    [factor.id]
  );
  
  const handleInteraction = useCallback(() => {
    if (onInteraction) {
      onInteraction(factor.id);
    }
  }, [onInteraction, factor.id]);

  // Memoize floating particles to prevent recreation on every render
  const floatingParticles = useMemo(() => 
    [...Array(20)].map((_, i) => ({
      key: i,
      position: [
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 20
      ] as [number, number, number]
    })),
    []
  );

  return (
    <div className="w-full h-64 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-lg overflow-hidden border border-slate-700">
      <Canvas
        camera={{ position: [5, 5, 5], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
      >
        <CameraController />
        
        {/* Lighting */}
        <ambientLight intensity={0.4} />
        <pointLight position={[10, 10, 10]} intensity={0.8} />
        <pointLight position={[-10, -10, -10]} intensity={0.3} color="#4A90E2" />
        
        {/* Molecule */}
        <Molecule
          structure={structure}
          isActive={isActive}
          onInteraction={handleInteraction}
        />
        
        {/* Controls */}
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={2}
          maxDistance={15}
        />
        
        {/* Background stars */}
        <mesh>
          <sphereGeometry args={[50, 32, 32]} />
          <meshBasicMaterial
            color="#000011"
            side={THREE.BackSide}
          />
        </mesh>
        
        {/* Floating particles */}
        {floatingParticles.map((particle) => (
          <Sphere
            key={particle.key}
            position={particle.position}
            args={[0.02, 8, 8]}
          >
            <meshBasicMaterial
              color="#4A90E2"
              transparent
              opacity={0.6}
            />
          </Sphere>
        ))}
      </Canvas>
      
      {/* Factor info overlay */}
      <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm rounded px-3 py-1 text-white text-sm">
        <div className="font-semibold">{factor.name}</div>
        <div className="text-xs opacity-80">{factor.pathway} pathway</div>
      </div>
      
      {/* Interaction hint */}
      {!isActive && (
        <div className="absolute top-2 right-2 bg-blue-500/20 backdrop-blur-sm rounded px-2 py-1 text-blue-300 text-xs">
          Click to interact
        </div>
      )}
    </div>
  );
});

export default MolecularVisualization;