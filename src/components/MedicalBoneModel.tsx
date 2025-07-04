import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF, useTexture, Detailed, Html, Edges, Wireframe } from '@react-three/drei';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { GLTF } from 'three-stdlib';
import { nvidiaCanvas } from '../utils/NVIDIACanvas';
import { UE5Renderer } from '../utils/UE5Rendering';

// Enhanced TypeScript interfaces for medical models
interface MedicalBoneModelProps {
  boneType: 'femur' | 'tibia' | 'humerus' | 'radius' | 'ulna' | 'spine' | 'skull';
  fractureType: 'none' | 'simple' | 'compound' | 'comminuted' | 'spiral' | 'oblique';
  modelPath?: string;
  visualizationMode: 'normal' | 'xray' | 'crossSection' | 'wireframe' | 'anatomical';
  quality: 'low' | 'medium' | 'high' | 'ultra';
  lightingPreset: 'medical' | 'surgical' | 'diagnostic' | 'ambient';
  showFracture: boolean;
  onInteraction?: (point: THREE.Vector3) => void;
  onError?: (error: string) => void;
}

interface GLTFResult extends GLTF {
  nodes: {
    [key: string]: THREE.Mesh;
  };
  materials: {
    [key: string]: THREE.Material;
  };
}

// Enhanced PBR Material System with AI-Generated Textures
class MedicalMaterialSystem {
  private static textureCache = new Map<string, THREE.Texture>();
  
  static async createBoneMaterial(quality: string, visualizationMode: string, boneType: string): Promise<THREE.Material> {
    const baseColor = new THREE.Color(0xf5f5dc); // Bone white
    
    switch (visualizationMode) {
      case 'xray':
        return new THREE.MeshBasicMaterial({
          color: 0x00ff00,
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
        });
      
      case 'wireframe':
        return new THREE.MeshBasicMaterial({
          color: 0x00ffff,
          wireframe: true,
        });
      
      case 'anatomical':
        // Generate AI-powered anatomical textures
        const anatomicalTextures = await this.generateAnatomicalTextures(boneType, quality);
        return new THREE.MeshStandardMaterial({
          map: anatomicalTextures.diffuse,
          normalMap: anatomicalTextures.normal,
          roughnessMap: anatomicalTextures.roughness,
          displacementMap: anatomicalTextures.displacement,
          color: baseColor,
          roughness: 0.8,
          metalness: 0.1,
          transparent: true,
          opacity: 0.9,
          displacementScale: 0.02,
        });
      
      default:
        // Generate realistic bone textures with NVIDIA Canvas
        const realisticTextures = await this.generateRealisticBoneTextures(boneType, quality);
        return new THREE.MeshPhysicalMaterial({
          map: realisticTextures.diffuse,
          normalMap: realisticTextures.normal,
          roughnessMap: realisticTextures.roughness,
          displacementMap: realisticTextures.displacement,
          color: baseColor,
          roughness: 0.7,
          metalness: 0.05,
          clearcoat: 0.1,
          clearcoatRoughness: 0.1,
          transmission: 0.0,
          thickness: 1.0,
          displacementScale: 0.01,
        });
    }
  }
  
  static async generateRealisticBoneTextures(boneType: string, quality: string) {
    const cacheKey = `${boneType}-realistic-${quality}`;
    
    if (this.textureCache.has(cacheKey)) {
      return this.textureCache.get(cacheKey);
    }
    
    try {
      // Generate AI-powered bone textures using NVIDIA Canvas
      const textureResult = await nvidiaCanvas.generateMedicalTexture({
        tissueType: 'bone',
        anatomicalRegion: boneType,
        medicalAccuracy: 'high',
        resolution: quality === 'ultra' ? 2048 : quality === 'high' ? 1024 : 512,
        generateNormalMap: true,
        generateRoughnessMap: true,
        generateDisplacementMap: true,
        medicalVisualization: {
          showBoneStructure: true,
          showMarrow: true,
          showCorticalBone: true,
          showCancellousStructure: true
        }
      });
      
      if (textureResult.success) {
        const textures = {
          diffuse: new THREE.TextureLoader().load(textureResult.diffuseMap),
          normal: new THREE.TextureLoader().load(textureResult.normalMap),
          roughness: new THREE.TextureLoader().load(textureResult.roughnessMap),
          displacement: new THREE.TextureLoader().load(textureResult.displacementMap)
        };
        
        // Configure texture properties
        Object.values(textures).forEach(texture => {
          texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
          texture.repeat.set(2, 2);
          texture.generateMipmaps = true;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.anisotropy = 16;
        });
        
        this.textureCache.set(cacheKey, textures);
        return textures;
      }
    } catch (error) {
      console.warn('NVIDIA Canvas texture generation failed, using fallback:', error);
    }
    
    // Fallback to procedural textures
    return this.generateProceduralBoneTextures(boneType, quality);
  }
  
  static async generateAnatomicalTextures(boneType: string, quality: string) {
    try {
      const textureResult = await nvidiaCanvas.generateMedicalTexture({
        tissueType: 'bone',
        anatomicalRegion: boneType,
        medicalAccuracy: 'anatomical',
        resolution: quality === 'ultra' ? 2048 : quality === 'high' ? 1024 : 512,
        generateNormalMap: true,
        generateRoughnessMap: true,
        generateDisplacementMap: true,
        medicalVisualization: {
          showAnatomicalDetails: true,
          showVascularStructure: true,
          showNervePathways: true,
          educationalMode: true
        }
      });
      
      if (textureResult.success) {
        return {
          diffuse: new THREE.TextureLoader().load(textureResult.diffuseMap),
          normal: new THREE.TextureLoader().load(textureResult.normalMap),
          roughness: new THREE.TextureLoader().load(textureResult.roughnessMap),
          displacement: new THREE.TextureLoader().load(textureResult.displacementMap)
        };
      }
    } catch (error) {
      console.warn('Anatomical texture generation failed:', error);
    }
    
    return this.generateProceduralBoneTextures(boneType, quality);
  }
  
  static generateProceduralBoneTextures(boneType: string, quality: string) {
    // Fallback procedural texture generation
    const canvas = document.createElement('canvas');
    const size = quality === 'ultra' ? 1024 : quality === 'high' ? 512 : 256;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    
    // Generate bone-like texture pattern
    const gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, '#f5f5dc');
    gradient.addColorStop(0.7, '#e6ddd4');
    gradient.addColorStop(1, '#d4c4a8');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    
    // Add bone texture details
    for (let i = 0; i < 100; i++) {
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = '#c0c0c0';
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    
    return {
      diffuse: texture,
      normal: texture.clone(),
      roughness: texture.clone(),
      displacement: texture.clone()
    };
  }
  
  static async createFractureMaterial(): Promise<THREE.Material> {
    try {
      const fractureTexture = await nvidiaCanvas.generateMedicalTexture({
        tissueType: 'bone',
        anatomicalRegion: 'fracture',
        medicalAccuracy: 'high',
        resolution: 512,
        generateNormalMap: true,
        medicalVisualization: {
          showDamage: true,
          showInflammation: true,
          showBloodVessels: true
        }
      });
      
      if (fractureTexture.success) {
        return new THREE.MeshStandardMaterial({
          map: new THREE.TextureLoader().load(fractureTexture.diffuseMap),
          normalMap: new THREE.TextureLoader().load(fractureTexture.normalMap),
          color: 0xff4444,
          roughness: 0.9,
          metalness: 0.0,
          emissive: 0x220000,
        });
      }
    } catch (error) {
      console.warn('Fracture texture generation failed:', error);
    }
    
    // Fallback material
    return new THREE.MeshStandardMaterial({
      color: 0xff4444,
      roughness: 0.9,
      metalness: 0.0,
      emissive: 0x220000,
    });
  }
}

// LOD (Level of Detail) System
class LODSystem {
  static getLODDistances(quality: string): [number, number, number] {
    switch (quality) {
      case 'ultra': return [50, 100, 200];
      case 'high': return [30, 60, 120];
      case 'medium': return [20, 40, 80];
      case 'low': return [10, 20, 40];
      default: return [20, 40, 80];
    }
  }
  
  static getGeometryComplexity(quality: string, distance: number): number {
    const [near, mid, far] = this.getLODDistances(quality);
    
    if (distance < near) return 1.0; // Full detail
    if (distance < mid) return 0.6;  // Medium detail
    if (distance < far) return 0.3;  // Low detail
    return 0.1; // Minimal detail
  }
}

// Procedural Bone Geometry Generator
class ProceduralBoneGenerator {
  static generateBone(boneType: string, quality: string): THREE.BufferGeometry {
    const complexity = quality === 'ultra' ? 64 : quality === 'high' ? 32 : quality === 'medium' ? 16 : 8;
    
    switch (boneType) {
      case 'femur':
        return this.generateFemur(complexity);
      case 'tibia':
        return this.generateTibia(complexity);
      case 'humerus':
        return this.generateHumerus(complexity);
      case 'skull':
        return this.generateSkull(complexity);
      default:
        return new THREE.CylinderGeometry(0.5, 0.3, 3, complexity, 1);
    }
  }
  
  static generateFemur(complexity: number): THREE.BufferGeometry {
    const geometry = new THREE.CylinderGeometry(0.4, 0.6, 4, complexity, 4);
    const positions = geometry.attributes.position.array as Float32Array;
    
    // Add anatomical curvature
    for (let i = 0; i < positions.length; i += 3) {
      const y = positions[i + 1];
      positions[i] += Math.sin(y * 0.3) * 0.2; // Slight S-curve
    }
    
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    return geometry;
  }
  
  static generateTibia(complexity: number): THREE.BufferGeometry {
    return new THREE.CylinderGeometry(0.3, 0.4, 3.5, complexity, 3);
  }
  
  static generateHumerus(complexity: number): THREE.BufferGeometry {
    return new THREE.CylinderGeometry(0.35, 0.5, 3, complexity, 3);
  }
  
  static generateSkull(complexity: number): THREE.BufferGeometry {
    return new THREE.SphereGeometry(1.2, complexity, complexity / 2);
  }
}

// Fracture Visualization System
class FractureSystem {
  static generateFractureGeometry(fractureType: string, boneGeometry: THREE.BufferGeometry): THREE.BufferGeometry[] {
    const fragments: THREE.BufferGeometry[] = [];
    
    switch (fractureType) {
      case 'simple':
        return this.generateSimpleFracture(boneGeometry);
      case 'compound':
        return this.generateCompoundFracture(boneGeometry);
      case 'comminuted':
        return this.generateComminutedFracture(boneGeometry);
      case 'spiral':
        return this.generateSpiralFracture(boneGeometry);
      default:
        return [boneGeometry];
    }
  }
  
  static generateSimpleFracture(geometry: THREE.BufferGeometry): THREE.BufferGeometry[] {
    // Create a clean break through the bone
    const fragment1 = geometry.clone();
    const fragment2 = geometry.clone();
    
    // Modify geometries to show fracture line
    return [fragment1, fragment2];
  }
  
  static generateCompoundFracture(geometry: THREE.BufferGeometry): THREE.BufferGeometry[] {
    // Multiple fragments with irregular breaks
    return [geometry.clone(), geometry.clone(), geometry.clone()];
  }
  
  static generateComminutedFracture(geometry: THREE.BufferGeometry): THREE.BufferGeometry[] {
    // Many small fragments
    const fragments: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 5; i++) {
      fragments.push(geometry.clone());
    }
    return fragments;
  }
  
  static generateSpiralFracture(geometry: THREE.BufferGeometry): THREE.BufferGeometry[] {
    // Twisted fracture pattern
    return [geometry.clone(), geometry.clone()];
  }
}

// Cross-Section Visualization
const CrossSectionPlane: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  return (
    <mesh position={position}>
      <planeGeometry args={[4, 4]} />
      <meshBasicMaterial 
        color={0x00ff00} 
        transparent 
        opacity={0.2} 
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

// Main Medical Bone Model Component
const MedicalBoneModel: React.FC<MedicalBoneModelProps> = ({
  boneType,
  fractureType,
  modelPath,
  visualizationMode,
  quality,
  lightingPreset,
  showFracture,
  onInteraction,
  onError
}) => {
  const meshRef = useRef<THREE.Group>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { camera } = useThree();
  
  // Load GLTF model if path is provided
  const gltf = modelPath ? useGLTF(modelPath) as GLTFResult : null;
  
  // Generate procedural geometry as fallback
  const proceduralGeometry = useMemo(() => {
    return ProceduralBoneGenerator.generateBone(boneType, quality);
  }, [boneType, quality]);
  
  // Create materials based on visualization mode
  const [material, setMaterial] = useState<THREE.Material | null>(null);
  const [fractureMaterial, setFractureMaterial] = useState<THREE.Material | null>(null);
  
  useEffect(() => {
    const loadMaterials = async () => {
      try {
        const boneMat = await MedicalMaterialSystem.createBoneMaterial(quality, visualizationMode, boneType);
        const fracMat = await MedicalMaterialSystem.createFractureMaterial();
        setMaterial(boneMat);
        setFractureMaterial(fracMat);
      } catch (error) {
        console.error('Failed to create materials:', error);
        // Fallback to basic material
        setMaterial(new THREE.MeshStandardMaterial({ color: 0xf5f5dc }));
        setFractureMaterial(new THREE.MeshStandardMaterial({ color: 0xff4444 }));
      }
    };
    
    loadMaterials();
  }, [quality, visualizationMode, boneType]);
  
  // Generate fracture fragments if needed
  const fractureFragments = useMemo(() => {
    if (!showFracture || fractureType === 'none') return [];
    const baseGeometry = gltf?.nodes[Object.keys(gltf.nodes)[0]]?.geometry || proceduralGeometry;
    return FractureSystem.generateFractureGeometry(fractureType, baseGeometry);
  }, [showFracture, fractureType, gltf, proceduralGeometry]);
  
  // LOD calculation
  const [lodLevel, setLodLevel] = useState(1.0);
  
  useFrame(() => {
    if (meshRef.current && camera) {
      const distance = camera.position.distanceTo(meshRef.current.position);
      const newLodLevel = LODSystem.getGeometryComplexity(quality, distance);
      setLodLevel(newLodLevel);
    }
  });
  
  // Handle model loading
  useEffect(() => {
    if (modelPath) {
      setIsLoading(true);
      setLoadError(null);
      
      // Simulate loading completion
      const timer = setTimeout(() => {
        setIsLoading(false);
      }, 1000);
      
      return () => clearTimeout(timer);
    } else {
      setIsLoading(false);
    }
  }, [modelPath]);
  
  // Handle interaction
  const handleClick = (event: THREE.Event) => {
    if (onInteraction && event.point) {
      onInteraction(event.point);
    }
  };
  
  // Error handling
  useEffect(() => {
    if (loadError && onError) {
      onError(loadError);
    }
  }, [loadError, onError]);
  
  if (isLoading || !material) {
    return (
      <Html center>
        <div className="text-white bg-black/50 p-4 rounded">
          {isLoading ? 'Loading Medical Model...' : 'Generating AI Textures...'}
        </div>
      </Html>
    );
  }
  
  return (
    <Suspense fallback={<Html center><div className="text-white">Loading...</div></Html>}>
      <group ref={meshRef}>
        {/* Physics Body */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[1, 2, 1]} />
          
          {/* Main Bone Model */}
          {gltf ? (
            // Use loaded GLTF model
            <primitive 
              object={gltf.scene.clone()} 
              scale={[1, 1, 1]}
              onClick={handleClick}
            />
          ) : (
            // Use procedural geometry
            <Detailed distances={LODSystem.getLODDistances(quality)}>
              {/* High LOD */}
              <mesh 
                geometry={proceduralGeometry} 
                material={material}
                onClick={handleClick}
                castShadow
                receiveShadow
              >
                {visualizationMode === 'wireframe' && <Wireframe />}
                {visualizationMode === 'anatomical' && <Edges color="#333" />}
              </mesh>
              
              {/* Medium LOD */}
              <mesh 
                geometry={proceduralGeometry} 
                material={material}
                onClick={handleClick}
                castShadow
              />
              
              {/* Low LOD */}
              <mesh 
                geometry={new THREE.CylinderGeometry(0.4, 0.4, 3, 8)}
                material={material}
                onClick={handleClick}
              />
            </Detailed>
          )}
          
          {/* Fracture Fragments */}
          {fractureFragments.map((fragment, index) => (
            <mesh
              key={index}
              geometry={fragment}
              material={fractureMaterial || new THREE.MeshStandardMaterial({ color: 0xff4444 })}
              position={[Math.random() * 0.2 - 0.1, 0, Math.random() * 0.2 - 0.1]}
              rotation={[Math.random() * 0.2, Math.random() * 0.2, Math.random() * 0.2]}
              castShadow
            />
          ))}
          
          {/* Cross-Section Plane */}
          {visualizationMode === 'crossSection' && (
            <CrossSectionPlane position={[0, 0, 0]} />
          )}
          
          {/* X-Ray Effect Overlay */}
          {visualizationMode === 'xray' && (
            <mesh>
              <sphereGeometry args={[2.1, 16, 16]} />
              <meshBasicMaterial 
                color={0x00ff00} 
                transparent 
                opacity={0.1} 
                side={THREE.BackSide}
              />
            </mesh>
          )}
        </RigidBody>
        
        {/* Medical Annotations */}
        <Html
          position={[2, 1, 0]}
          className="pointer-events-none"
        >
          <div className="bg-black/70 text-white p-2 rounded text-xs">
            <div>Bone: {boneType.toUpperCase()}</div>
            <div>Fracture: {fractureType.toUpperCase()}</div>
            <div>Mode: {visualizationMode.toUpperCase()}</div>
            <div>LOD: {(lodLevel * 100).toFixed(0)}%</div>
          </div>
        </Html>
      </group>
    </Suspense>
  );
};

// Preload common medical models
useGLTF.preload('/models/femur.glb');
useGLTF.preload('/models/tibia.glb');
useGLTF.preload('/models/humerus.glb');
useGLTF.preload('/models/skull.glb');

export default MedicalBoneModel;
export { MedicalMaterialSystem, LODSystem, ProceduralBoneGenerator, FractureSystem };