import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SurgicalToolProps {
  type: string;
  position: [number, number, number];
}

const SurgicalTool: React.FC<SurgicalToolProps> = ({ type, position }) => {
  const ref = useRef<THREE.Mesh>(null);
  
  useFrame(() => {
    // Add realistic tool movement physics
    if (ref.current) {
      ref.current.rotation.y += 0.01;
    }
  });

  const getToolGeometry = () => {
    switch(type) {
      case 'scalpel':
        return new THREE.CylinderGeometry(0.05, 0.05, 0.5, 32);
      case 'forceps':
        return new THREE.BoxGeometry(0.1, 0.5, 0.1);
      case 'microscope':
        return new THREE.SphereGeometry(0.3, 32, 32);
      default:
        return new THREE.BoxGeometry(0.1, 0.1, 0.1);
    }
  };

  const getToolColor = () => {
    switch(type) {
      case 'scalpel':
        return '#C0C0C0'; // Silver
      case 'forceps':
        return '#B87333'; // Bronze
      case 'microscope':
        return '#4A90E2'; // Blue
      default:
        return '#FFFFFF';
    }
  };

  return (
    <mesh ref={ref} position={position}>
      <primitive object={getToolGeometry()} />
      <meshStandardMaterial color={getToolColor()} metalness={0.8} roughness={0.2} />
    </mesh>
  );
};

export const Scalpel: React.FC<{ position: [number, number, number] }> = (props) => 
  <SurgicalTool type="scalpel" {...props} />;

export const Forceps: React.FC<{ position: [number, number, number] }> = (props) => 
  <SurgicalTool type="forceps" {...props} />;

export const Microscope: React.FC<{ position: [number, number, number] }> = (props) => 
  <SurgicalTool type="microscope" {...props} />;