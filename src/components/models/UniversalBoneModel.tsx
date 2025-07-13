import React, { 
  useRef, 
  useState, 
  useEffect, 
  useMemo, 
  useCallback,
  Suspense,
  memo 
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { 
  OrbitControls, 
  Html, 
  Environment, 
  ContactShadows, 
  Text3D,
  Center,
  useTexture,
  Decal,
  Float,
  Edges
} from '@react-three/drei';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ChevronLeft, 
  RotateCcw, 
  Eye, 
  EyeOff, 
  Play, 
  Pause,
  Info,
  BookOpen,
  Activity,
  Stethoscope,
  GraduationCap,
  Maximize2,
  Download,
  Share2,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Settings
} from 'lucide-react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { BoneData } from './BonesCatalog';

// Enhanced anatomical data structure for all bones
export interface EnhancedBoneData extends BoneData {
  bonySulci: Array<{
    name: string;
    description: string;
    position: [number, number, number];
    significance: string;
    clinicalNote?: string;
  }>;
  vascularGrooves: Array<{
    name: string;
    description: string;
    position: [number, number, number];
    vessel: string;
    significance: string;
    pathology?: string;
  }>;
  shaftFeatures: Array<{
    name: string;
    description: string;
    position: [number, number, number];
    significance: string;
    texture?: string;
  }>;
  ligamentalAttachments: Array<{
    name: string;
    description: string;
    position: [number, number, number];
    attachment: string;
    function: string;
    pathology?: string;
  }>;
  muscularAttachments: Array<{
    name: string;
    position: [number, number, number];
    type: 'origin' | 'insertion';
    attachment: string;
    function: string;
    innervation?: string;
  }>;
  majorParts: Array<{
    name: string;
    description: string;
    position: [number, number, number];
    significance: string;
    variations?: string;
  }>;
  clinicalCorrelations: Array<{
    condition: string;
    description: string;
    mechanism?: string;
    complications?: string;
    treatment?: string;
    prognosis?: string;
  }>;
  educationalContent: {
    basicAnatomy: string[];
    clinicalRelevance: string[];
    developmentalAnatomy: string[];
    comparativeAnatomy?: string[];
  };
  matrixComposition: {
    compactBone: string;
    cancellous: string;
    medullary: string;
    periosteum: string;
    endosteum: string;
  };
  biomechanics: {
    loadBearing: string;
    stressDistribution: string;
    failurePattern: string;
  };
}

// Photorealistic bone geometry generator
const createBoneGeometry = (boneId: string): THREE.BufferGeometry => {
  switch (boneId) {
    case 'femur-left':
      return createFemurGeometry();
    case 'humerus-left':
      return createHumerusGeometry();
    case 'tibia-left':
      return createTibiaGeometry();
    case 'scapula-left':
      return createScapulaGeometry();
    case 'skull-frontal':
    case 'skull-complete':
      return createSkullGeometry();
    default:
      return createGenericLongBoneGeometry();
  }
};

// Detailed femur geometry with anatomical accuracy
const createFemurGeometry = (): THREE.BufferGeometry => {
  const geometry = new THREE.CylinderGeometry(0.3, 0.35, 4, 64, 64);
  const positions = geometry.attributes.position.array as Float32Array;
  
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    
    // Femoral head and neck (proximal end)
    if (y > 1.5) {
      const t = (y - 1.5) / 0.5;
      const headRadius = THREE.MathUtils.lerp(0.25, 0.45, t);
      
      // Create spherical head
      const sphericalFactor = Math.min(t * 2, 1);
      positions[i] = x * headRadius / 0.3 + 0.15 * sphericalFactor; // Neck angulation
      positions[i + 2] = z * headRadius / 0.3;
      
      // Fovea capitis (small depression)
      if (t > 0.7 && Math.sqrt(x*x + z*z) < 0.1) {
        positions[i + 1] = y - 0.05;
      }
    }
    
    // Greater trochanter
    if (y > 1.0 && y < 1.4 && x > 0.2) {
      positions[i] = x + 0.15 * Math.exp(-(y-1.2)*(y-1.2)*4);
    }
    
    // Lesser trochanter
    if (y > 0.8 && y < 1.2 && x < -0.1 && z < 0) {
      positions[i] = x - 0.08;
      positions[i + 2] = z - 0.1;
    }
    
    // Linea aspera (posterior ridge)
    if (Math.abs(y) < 1.5 && z < -0.1) {
      const ridgeHeight = 0.08 * (1 - Math.abs(x) * 2) * (1 - Math.abs(y) / 1.5);
      positions[i + 2] = z - ridgeHeight;
    }
    
    // Femoral condyles (distal end)
    if (y < -1.5) {
      const t = Math.abs(y + 1.5) / 0.5;
      const condyleWidth = THREE.MathUtils.lerp(0.35, 0.65, t);
      
      // Expand condyles
      positions[i] = x * condyleWidth / 0.35;
      
      // Intercondylar notch
      if (z < -0.1 && Math.abs(x) < 0.25) {
        positions[i + 2] = z - 0.3 * t;
      }
      
      // Patellar surface (anterior)
      if (z > 0.1) {
        const trochlearGroove = 0.1 * Math.sin(x * 8) * t;
        positions[i + 2] = z + trochlearGroove;
      }
    }
    
    // Shaft variations
    if (Math.abs(y) < 1.5) {
      // Anterior bow
      const bowFactor = 0.05 * (1 - Math.abs(y) / 1.5);
      positions[i + 2] += bowFactor * Math.sin(Math.PI * (y + 1.5) / 3);
    }
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
  
  // Add surface details
  addBoneTexture(geometry);
  
  return geometry;
};

// Humerus geometry
const createHumerusGeometry = (): THREE.BufferGeometry => {
  const geometry = new THREE.CylinderGeometry(0.25, 0.3, 3.5, 48, 48);
  const positions = geometry.attributes.position.array as Float32Array;
  
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    
    // Humeral head (proximal)
    if (y > 1.3) {
      const t = (y - 1.3) / 0.4;
      const headRadius = THREE.MathUtils.lerp(0.25, 0.4, t);
      positions[i] = x * headRadius / 0.25;
      positions[i + 2] = z * headRadius / 0.25;
    }
    
    // Greater tuberosity
    if (y > 1.0 && y < 1.4 && x > 0.15 && z > 0) {
      positions[i] = x + 0.1;
      positions[i + 2] = z + 0.1;
    }
    
    // Lesser tuberosity
    if (y > 1.0 && y < 1.4 && x < -0.15 && z > 0) {
      positions[i] = x - 0.08;
      positions[i + 2] = z + 0.05;
    }
    
    // Deltoid tuberosity
    if (y > 0.2 && y < 0.8 && x > 0.1) {
      positions[i] = x + 0.06 * Math.exp(-(y-0.5)*(y-0.5)*4);
    }
    
    // Spiral groove
    if (Math.abs(y) < 1.0 && z < 0) {
      const spiralAngle = y * Math.PI + x * 2;
      const grooveDepth = 0.03 * Math.sin(spiralAngle);
      positions[i + 2] = z + grooveDepth;
    }
    
    // Condyles (distal)
    if (y < -1.3) {
      const t = Math.abs(y + 1.3) / 0.4;
      const condyleWidth = THREE.MathUtils.lerp(0.3, 0.5, t);
      positions[i] = x * condyleWidth / 0.3;
      
      // Trochlea and capitulum
      if (z > 0) {
        const articular = 0.05 * Math.sin(x * 6) * t;
        positions[i + 2] = z + articular;
      }
    }
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
  addBoneTexture(geometry);
  
  return geometry;
};

// Tibia geometry
const createTibiaGeometry = (): THREE.BufferGeometry => {
  const geometry = new THREE.CylinderGeometry(0.2, 0.25, 3.8, 48, 48);
  const positions = geometry.attributes.position.array as Float32Array;
  
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    
    // Tibial plateau (proximal)
    if (y > 1.6) {
      const t = (y - 1.6) / 0.3;
      const plateauWidth = THREE.MathUtils.lerp(0.25, 0.45, t);
      positions[i] = x * plateauWidth / 0.25;
      positions[i + 2] = z * plateauWidth / 0.25;
      
      // Intercondylar eminence
      if (Math.sqrt(x*x + z*z) < 0.1) {
        positions[i + 1] = y + 0.05 * t;
      }
    }
    
    // Tibial tuberosity
    if (y > 1.0 && y < 1.5 && z > 0.15) {
      positions[i + 2] = z + 0.08 * Math.exp(-(y-1.25)*(y-1.25)*4);
    }
    
    // Anterior border (shin)
    if (Math.abs(y) < 1.5 && z > 0.1) {
      const crestHeight = 0.04 * (1 - Math.abs(y) / 1.5);
      positions[i + 2] = z + crestHeight;
    }
    
    // Medial malleolus (distal medial)
    if (y < -1.6 && x < -0.1) {
      positions[i] = x - 0.1;
      positions[i + 1] = y - 0.1;
    }
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
  addBoneTexture(geometry);
  
  return geometry;
};

// Scapula geometry
const createScapulaGeometry = (): THREE.BufferGeometry => {
  const geometry = new THREE.PlaneGeometry(2, 2.5, 32, 32);
  const positions = geometry.attributes.position.array as Float32Array;
  
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    
    // Create triangular scapula shape
    const triangularFactor = Math.max(0, 1 - Math.abs(x) / (1 + y * 0.3));
    positions[i] = x * triangularFactor;
    
    // Spine of scapula
    if (Math.abs(y - 0.5) < 0.1) {
      positions[i + 2] = z + 0.15 * triangularFactor;
    }
    
    // Glenoid cavity
    if (x > 0.7 && Math.abs(y - 0.3) < 0.2) {
      const cavityDepth = 0.1 * Math.exp(-((x-0.8)*(x-0.8) + (y-0.3)*(y-0.3))*25);
      positions[i + 2] = z - cavityDepth;
    }
    
    // Acromion
    if (x > 0.8 && y > 0.4 && y < 0.7) {
      positions[i] = x + 0.2;
      positions[i + 2] = z + 0.1;
    }
    
    // Coracoid process
    if (x > 0.6 && y > 0.8) {
      positions[i] = x + 0.15;
      positions[i + 1] = y + 0.1;
      positions[i + 2] = z + 0.2;
    }
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
  addBoneTexture(geometry);
  
  return geometry;
};

// Comprehensive skull geometry with all anatomical features
const createSkullGeometry = (): THREE.BufferGeometry => {
  // Create composite geometry for complete skull
  const skullGeometry = new THREE.BufferGeometry();
  
  // 1. Cranial vault (neurocranium)
  const cranialVault = new THREE.SphereGeometry(1.3, 64, 64, 0, Math.PI * 2, 0, Math.PI * 0.75);
  const cranialPositions = cranialVault.attributes.position.array as Float32Array;
  
  // Modify cranial vault for anatomical accuracy
  for (let i = 0; i < cranialPositions.length; i += 3) {
    const x = cranialPositions[i];
    const y = cranialPositions[i + 1];
    const z = cranialPositions[i + 2];
    const distance = Math.sqrt(x*x + y*y + z*z);
    
    // Flatten forehead (frontal bone)
    if (z > 0.8 && y > 0) {
      cranialPositions[i + 2] = z * 0.85;
    }
    
    // Parietal eminences (bilateral prominences)
    if (Math.abs(x) > 0.7 && Math.abs(x) < 1.0 && y > 0.2 && z > 0.5) {
      const eminenceBoost = 0.08 * Math.exp(-Math.pow((Math.abs(x) - 0.85), 2) * 15);
      cranialPositions[i] = x * (1 + eminenceBoost);
    }
    
    // Occipital protuberance
    if (y < -0.8 && Math.abs(x) < 0.2 && z > 0.3) {
      cranialPositions[i + 1] = y - 0.05;
    }
    
    // Temporal squamosa (flattened sides)
    if (Math.abs(x) > 0.9 && y > -0.5 && y < 0.5 && z > 0.2) {
      cranialPositions[i] = x * 0.95;
    }
    
    // Sagittal suture ridge (subtle)
    if (Math.abs(x) < 0.05 && y > -0.5 && z > 0.8) {
      cranialPositions[i + 2] = z + 0.02;
    }
    
    // Coronal suture area
    if (Math.abs(y - 0.3) < 0.05 && Math.abs(x) < 0.8 && z > 0.7) {
      cranialPositions[i + 2] = z + 0.01;
    }
  }
  
  // 2. Facial skeleton (viscerocranium)
  const faceGeometry = new THREE.BoxGeometry(1.4, 1.2, 0.8);
  const facePositions = faceGeometry.attributes.position.array as Float32Array;
  
  // Modify face for anatomical features
  for (let i = 0; i < facePositions.length; i += 3) {
    const x = facePositions[i];
    const y = facePositions[i + 1];
    const z = facePositions[i + 2];
    
    // Move face forward and down
    facePositions[i + 1] = y - 0.3; // Move down
    facePositions[i + 2] = z - 1.2; // Move forward
    
    // Maxillae (upper jaw) - pyramid shape
    if (y < -0.2 && z > 0.2) {
      const taper = Math.max(0, 1 - (Math.abs(y + 0.5) * 2));
      facePositions[i] = x * taper;
      facePositions[i + 2] = z * taper + 0.2;
    }
    
    // Mandible (lower jaw) - horseshoe shape
    if (y < -0.4) {
      const mandibleCurve = Math.sqrt(Math.max(0, 0.25 - Math.pow(x, 2)));
      facePositions[i + 2] = z + mandibleCurve - 0.2;
    }
    
    // Zygomatic arches (cheek bones)
    if (Math.abs(x) > 0.5 && y > -0.2 && y < 0.2) {
      const archHeight = 0.15 * Math.exp(-Math.pow((Math.abs(x) - 0.6), 2) * 20);
      facePositions[i + 2] = z + archHeight;
    }
    
    // Nasal bones (bridge of nose)
    if (Math.abs(x) < 0.15 && y > 0 && y < 0.4) {
      facePositions[i + 2] = z - 0.1;
    }
    
    // Orbital cavities (eye sockets)
    if (Math.abs(x) > 0.2 && Math.abs(x) < 0.5 && y > -0.1 && y < 0.3) {
      const orbitalDepth = 0.2 * Math.exp(-Math.pow((Math.abs(x) - 0.35), 2) * 15) * 
                          Math.exp(-Math.pow((y - 0.1), 2) * 10);
      facePositions[i + 2] = z + orbitalDepth;
    }
  }
  
  // 3. Temporal bones with mastoid processes
  const temporalGeometry = new THREE.CylinderGeometry(0.15, 0.25, 0.4, 16);
  const temporalPositions = temporalGeometry.attributes.position.array as Float32Array;
  
  // Position and shape temporal bones
  for (let i = 0; i < temporalPositions.length; i += 3) {
    const x = temporalPositions[i];
    const y = temporalPositions[i + 1];
    const z = temporalPositions[i + 2];
    
    // Mastoid process shape
    if (y < 0) {
      const mastoidTaper = Math.max(0.3, 1 + y * 0.5);
      temporalPositions[i] = x * mastoidTaper;
      temporalPositions[i + 2] = z * mastoidTaper;
    }
  }
  
  // 4. Sphenoid wings (greater wings)
  const sphenoidGeometry = new THREE.PlaneGeometry(0.8, 0.6, 16, 16);
  const sphenoidPositions = sphenoidGeometry.attributes.position.array as Float32Array;
  
  // Shape sphenoid wings
  for (let i = 0; i < sphenoidPositions.length; i += 3) {
    const x = sphenoidPositions[i];
    const y = sphenoidPositions[i + 1];
    const z = sphenoidPositions[i + 2];
    
    // Wing shape with foramina
    const wingCurve = 0.2 * Math.sin(x * 2) * Math.cos(y * 2);
    sphenoidPositions[i + 2] = wingCurve;
    
    // Foramen ovale and rotundum (depressions)
    if (Math.abs(x - 0.3) < 0.1 && Math.abs(y) < 0.1) {
      sphenoidPositions[i + 2] = wingCurve - 0.05; // Foramen ovale
    }
    if (Math.abs(x - 0.1) < 0.08 && Math.abs(y - 0.2) < 0.08) {
      sphenoidPositions[i + 2] = wingCurve - 0.03; // Foramen rotundum
    }
  }
  
  // 5. Combine all geometries
  const geometries = [cranialVault, faceGeometry, temporalGeometry, sphenoidGeometry];
  const mergedGeometry = new THREE.BufferGeometry();
  
  // Calculate total vertex count
  let totalVertices = 0;
  geometries.forEach(geo => {
    totalVertices += geo.attributes.position.count;
  });
  
  // Create combined arrays
  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);
  
  let offset = 0;
  geometries.forEach(geo => {
    const geoPositions = geo.attributes.position.array;
    const geoNormals = geo.attributes.normal?.array;
    const geoUvs = geo.attributes.uv?.array;
    
    positions.set(geoPositions, offset * 3);
    if (geoNormals) normals.set(geoNormals, offset * 3);
    if (geoUvs) uvs.set(geoUvs, offset * 2);
    
    offset += geo.attributes.position.count;
  });
  
  // Set attributes
  mergedGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  mergedGeometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  mergedGeometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  
  // Add anatomical details
  const finalPositions = mergedGeometry.attributes.position.array as Float32Array;
  
  // Add suture lines as subtle ridges
  for (let i = 0; i < finalPositions.length; i += 3) {
    const x = finalPositions[i];
    const y = finalPositions[i + 1];
    const z = finalPositions[i + 2];
    
    // Lambdoid suture (posterior)
    if (y < -0.4 && Math.abs(x) < 0.8 && z > 0.5) {
      const sutureLine = Math.abs(y + 0.6 + 0.2 * Math.sin(x * 3));
      if (sutureLine < 0.02) {
        finalPositions[i + 2] = z + 0.01;
      }
    }
    
    // Squamous suture (lateral)
    if (Math.abs(x) > 0.7 && y > -0.3 && y < 0.3 && z > 0.3) {
      const lateralSuture = Math.abs(Math.abs(x) - 0.85 - 0.1 * Math.sin(y * 4));
      if (lateralSuture < 0.02) {
        finalPositions[i] = x * 1.01;
      }
    }
    
    // Add foramina as depressions
    // Foramen magnum (large posterior opening)
    if (Math.sqrt(x*x + (z+0.3)*(z+0.3)) < 0.15 && y < -1.0) {
      finalPositions[i + 1] = y - 0.05;
    }
    
    // Superior orbital fissure
    if (Math.abs(x) > 0.25 && Math.abs(x) < 0.4 && Math.abs(y - 0.1) < 0.05 && z < -0.8) {
      finalPositions[i + 2] = z - 0.03;
    }
    
    // Infraorbital foramen
    if (Math.abs(x) > 0.3 && Math.abs(x) < 0.4 && Math.abs(y + 0.2) < 0.05 && z < -0.7) {
      finalPositions[i + 2] = z - 0.02;
    }
  }
  
  // Add realistic bone texture and surface features
  mergedGeometry.attributes.position.needsUpdate = true;
  mergedGeometry.computeVertexNormals();
  
  // Add bone texture with anatomical variation
  addAdvancedBoneTexture(mergedGeometry, 'skull');
  
  // Add muscle attachment roughening
  addMuscleAttachmentSites(mergedGeometry, [
    { position: [0.8, -0.6, 0.2], radius: 0.1, intensity: 0.02 }, // Temporalis
    { position: [0.9, -0.3, -0.1], radius: 0.08, intensity: 0.015 }, // Masseter origin
    { position: [0, -0.9, 0.2], radius: 0.12, intensity: 0.02 }, // Occipital muscle attachments
    { position: [1.1, 0.1, 0.4], radius: 0.06, intensity: 0.01 }, // Temporal lines
  ]);
  
  return mergedGeometry;
};

// Generic long bone geometry
const createGenericLongBoneGeometry = (): THREE.BufferGeometry => {
  const geometry = new THREE.CylinderGeometry(0.2, 0.25, 3, 32, 32);
  const positions = geometry.attributes.position.array as Float32Array;
  
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    
    // Expand ends (epiphyses)
    if (Math.abs(y) > 1.2) {
      const t = (Math.abs(y) - 1.2) / 0.3;
      const expansion = THREE.MathUtils.lerp(1, 1.3, Math.min(t, 1));
      positions[i] = x * expansion;
      positions[i + 2] = z * expansion;
    }
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
  addBoneTexture(geometry);
  
  return geometry;
};

// Add realistic bone texture and surface details
const addBoneTexture = (geometry: THREE.BufferGeometry) => {
  const positions = geometry.attributes.position.array as Float32Array;
  const normals = geometry.attributes.normal.array as Float32Array;
  
  // Add subtle surface variations for realistic bone texture
  for (let i = 0; i < positions.length; i += 3) {
    const noise = (Math.random() - 0.5) * 0.005;
    positions[i] += normals[i] * noise;
    positions[i + 1] += normals[i + 1] * noise;
    positions[i + 2] += normals[i + 2] * noise;
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
};

// Advanced bone texture with anatomical variations
const addAdvancedBoneTexture = (geometry: THREE.BufferGeometry, boneType: string) => {
  const positions = geometry.attributes.position.array as Float32Array;
  const normals = geometry.attributes.normal?.array as Float32Array;
  
  if (!normals) return;
  
  // Add different texture patterns based on bone type
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    
    let textureIntensity = 0.002;
    let texturePattern = 1;
    
    // Skull-specific texture variations
    if (boneType === 'skull') {
      // Smoother texture on cranial vault
      if (y > 0 && z > 0.5) {
        textureIntensity = 0.001;
      }
      // Rougher texture on muscle attachment areas
      else if (Math.abs(x) > 0.7 || y < -0.5) {
        textureIntensity = 0.004;
        texturePattern = 1.5;
      }
      // Medium texture on facial bones
      else if (z < -0.5) {
        textureIntensity = 0.003;
      }
    }
    
    // Apply Perlin noise-like pattern
    const noise1 = Math.sin(x * 50 * texturePattern) * Math.cos(y * 45 * texturePattern) * 0.3;
    const noise2 = Math.sin(x * 30 * texturePattern) * Math.sin(z * 35 * texturePattern) * 0.4;
    const noise3 = Math.cos(y * 25 * texturePattern) * Math.cos(z * 40 * texturePattern) * 0.3;
    const combinedNoise = (noise1 + noise2 + noise3) * textureIntensity;
    
    // Add random micro-variations
    const microNoise = (Math.random() - 0.5) * textureIntensity * 0.5;
    const totalNoise = combinedNoise + microNoise;
    
    // Apply displacement along normal
    positions[i] += normals[i] * totalNoise;
    positions[i + 1] += normals[i + 1] * totalNoise;
    positions[i + 2] += normals[i + 2] * totalNoise;
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
};

// Add muscle attachment sites as surface roughening
const addMuscleAttachmentSites = (
  geometry: THREE.BufferGeometry, 
  attachmentSites: Array<{
    position: [number, number, number];
    radius: number;
    intensity: number;
  }>
) => {
  const positions = geometry.attributes.position.array as Float32Array;
  const normals = geometry.attributes.normal?.array as Float32Array;
  
  if (!normals) return;
  
  for (let i = 0; i < positions.length; i += 3) {
    const vertexPos = [positions[i], positions[i + 1], positions[i + 2]];
    
    // Check each attachment site
    attachmentSites.forEach(site => {
      const distance = Math.sqrt(
        Math.pow(vertexPos[0] - site.position[0], 2) +
        Math.pow(vertexPos[1] - site.position[1], 2) +
        Math.pow(vertexPos[2] - site.position[2], 2)
      );
      
      if (distance < site.radius) {
        // Create roughening effect that decreases with distance
        const influence = Math.exp(-Math.pow(distance / site.radius, 2) * 4);
        const rougheningPattern = 
          Math.sin(vertexPos[0] * 80) * Math.cos(vertexPos[1] * 75) * 0.3 +
          Math.sin(vertexPos[1] * 60) * Math.sin(vertexPos[2] * 85) * 0.4 +
          (Math.random() - 0.5) * 0.3;
        
        const displacement = rougheningPattern * site.intensity * influence;
        
        // Apply displacement
        positions[i] += normals[i] * displacement;
        positions[i + 1] += normals[i + 1] * displacement;
        positions[i + 2] += normals[i + 2] * displacement;
      }
    });
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
};

// Enhanced bone material with realistic properties
const createBoneMaterial = (boneData: EnhancedBoneData): THREE.Material => {
  return new THREE.MeshStandardMaterial({
    color: boneData.color || '#f4f1e8',
    roughness: 0.7,
    metalness: 0.05,
    bumpScale: 0.03,
    transparent: false,
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide
  });
};

// Anatomical hotspot component
interface AnatomicalHotspotProps {
  position: [number, number, number];
  title: string;
  description: string;
  significance: string;
  type: 'bony' | 'vascular' | 'muscular' | 'ligamental' | 'clinical' | 'major';
  visible: boolean;
  onClick: () => void;
}

const AnatomicalHotspot: React.FC<AnatomicalHotspotProps> = memo(({ 
  position, 
  title, 
  description, 
  significance, 
  type,
  visible,
  onClick 
}) => {
  const [hovered, setHovered] = useState(false);
  const meshRef = useRef<THREE.Mesh>(null);

  const colors = {
    bony: '#3b82f6',      // Blue
    vascular: '#ef4444',  // Red  
    muscular: '#10b981',  // Green
    ligamental: '#f59e0b', // Orange
    clinical: '#8b5cf6',  // Purple
    major: '#06b6d4'      // Cyan
  };

  useFrame((state) => {
    if (meshRef.current && visible) {
      meshRef.current.scale.setScalar(hovered ? 1.4 : 1.1);
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2 + position[0] * 10) * 0.03;
    }
  });

  if (!visible) return null;

  return (
    <group position={position}>
      <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.15}>
        <mesh
          ref={meshRef}
          onClick={onClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshStandardMaterial 
            color={colors[type]} 
            emissive={colors[type]}
            emissiveIntensity={hovered ? 0.5 : 0.3}
            transparent
            opacity={0.95}
          />
          <Edges color={colors[type]} linewidth={2} />
        </mesh>
      </Float>
      
      {hovered && (
        <Html distanceFactor={6}>
          <div className="bg-black/95 text-white p-3 rounded-lg max-w-72 text-sm pointer-events-none shadow-2xl border border-gray-600">
            <div className="font-semibold text-blue-300 mb-1">{title}</div>
            <div className="text-gray-200 mb-2 leading-relaxed">{description}</div>
            <div className="text-xs text-gray-400 italic leading-relaxed">{significance}</div>
            <div className="mt-2 px-2 py-1 bg-gray-800 rounded text-xs text-center text-cyan-300">
              Click for details
            </div>
          </div>
        </Html>
      )}
    </group>
  );
});

AnatomicalHotspot.displayName = 'AnatomicalHotspot';

// Muscle attachment visualization
interface MuscleAttachmentProps {
  position: [number, number, number];
  name: string;
  type: 'origin' | 'insertion';
  attachment: string;
  function: string;
  innervation?: string;
  visible: boolean;
}

const MuscleAttachment: React.FC<MuscleAttachmentProps> = memo(({ 
  position, 
  name, 
  type, 
  attachment,
  function: muscleFunction,
  innervation,
  visible 
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const color = type === 'origin' ? '#f59e0b' : '#8b5cf6'; // Orange for origin, Purple for insertion

  useFrame((state) => {
    if (meshRef.current && visible) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 1.5;
      meshRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 2) * 0.1;
    }
  });

  if (!visible) return null;

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[0.12, 0.04, 0.12]} />
        <meshStandardMaterial 
          color={color}
          emissive={color}
          emissiveIntensity={0.4}
          transparent
          opacity={0.85}
        />
        <Edges color={color} linewidth={1.5} />
      </mesh>
      
      {hovered && (
        <Html distanceFactor={8}>
          <div className="bg-black/95 text-white p-3 rounded-lg max-w-64 text-xs pointer-events-none shadow-xl border border-gray-600">
            <div className="font-semibold text-yellow-300 mb-1">{name}</div>
            <div className="text-gray-300 mb-1">{attachment}</div>
            <div className="text-gray-400 mb-2 leading-relaxed">{muscleFunction}</div>
            {innervation && (
              <div className="text-xs text-blue-300 mb-1">Innervation: {innervation}</div>
            )}
            <div className="text-xs px-2 py-1 rounded text-center" style={{
              backgroundColor: type === 'origin' ? '#f59e0b20' : '#8b5cf620',
              color: type === 'origin' ? '#f59e0b' : '#8b5cf6'
            }}>
              {type.toUpperCase()}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
});

MuscleAttachment.displayName = 'MuscleAttachment';

// Main universal bone model component
interface UniversalBoneModelProps {
  boneData: EnhancedBoneData;
  showHotspots: Record<string, boolean>;
  showMuscles: boolean;
  showVascular: boolean;
  showLigaments: boolean;
  onHotspotClick: (data: any) => void;
}

const UniversalBoneModel: React.FC<UniversalBoneModelProps> = memo(({ 
  boneData,
  showHotspots, 
  showMuscles,
  showVascular,
  showLigaments,
  onHotspotClick 
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const boneRef = useRef<THREE.Mesh>(null);

  // Generate bone geometry and material
  const boneGeometry = useMemo(() => createBoneGeometry(boneData.id), [boneData.id]);
  const boneMaterial = useMemo(() => createBoneMaterial(boneData), [boneData]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      // Optional subtle movement
      groupRef.current.rotation.y += delta * 0.05;
    }
  });

  return (
    <group ref={groupRef} scale={[1, 1, 1]}>
      {/* Main bone mesh */}
      <mesh 
        ref={boneRef}
        geometry={boneGeometry} 
        material={boneMaterial}
        castShadow
        receiveShadow
        position={[0, 0, 0]}
      />
      
      {/* Bony sulci hotspots */}
      {boneData.bonySulci?.map((sulcus, index) => (
        showHotspots.anatomy && (
          <AnatomicalHotspot
            key={`sulcus-${index}`}
            position={sulcus.position as [number, number, number]}
            title={sulcus.name}
            description={sulcus.description}
            significance={sulcus.significance}
            type="bony"
            visible={showHotspots.anatomy}
            onClick={() => onHotspotClick({ type: 'bony-sulci', data: sulcus })}
          />
        )
      ))}
      
      {/* Vascular grooves */}
      {boneData.vascularGrooves?.map((groove, index) => (
        showVascular && (
          <AnatomicalHotspot
            key={`vascular-${index}`}
            position={groove.position as [number, number, number]}
            title={groove.name}
            description={groove.description}
            significance={groove.significance}
            type="vascular"
            visible={showVascular}
            onClick={() => onHotspotClick({ type: 'vascular-grooves', data: groove })}
          />
        )
      ))}
      
      {/* Shaft features */}
      {boneData.shaftFeatures?.map((feature, index) => (
        showHotspots.anatomy && (
          <AnatomicalHotspot
            key={`shaft-${index}`}
            position={feature.position as [number, number, number]}
            title={feature.name}
            description={feature.description}
            significance={feature.significance}
            type="bony"
            visible={showHotspots.anatomy}
            onClick={() => onHotspotClick({ type: 'shaft-features', data: feature })}
          />
        )
      ))}
      
      {/* Ligamental attachments */}
      {boneData.ligamentalAttachments?.map((ligament, index) => (
        showLigaments && (
          <AnatomicalHotspot
            key={`ligament-${index}`}
            position={ligament.position as [number, number, number]}
            title={ligament.name}
            description={ligament.description}
            significance={ligament.function}
            type="ligamental"
            visible={showLigaments}
            onClick={() => onHotspotClick({ type: 'ligamental-attachments', data: ligament })}
          />
        )
      ))}
      
      {/* Major anatomical parts */}
      {boneData.majorParts?.map((part, index) => (
        showHotspots.clinical && (
          <AnatomicalHotspot
            key={`part-${index}`}
            position={part.position as [number, number, number]}
            title={part.name}
            description={part.description}
            significance={part.significance}
            type="major"
            visible={showHotspots.clinical}
            onClick={() => onHotspotClick({ type: 'major-parts', data: part })}
          />
        )
      ))}
      
      {/* Muscle attachments */}
      {showMuscles && boneData.muscularAttachments?.map((muscle, index) => (
        <MuscleAttachment
          key={`muscle-${index}`}
          position={muscle.position as [number, number, number]}
          name={muscle.name}
          type={muscle.type as 'origin' | 'insertion'}
          attachment={muscle.attachment}
          function={muscle.function}
          innervation={muscle.innervation}
          visible={showMuscles}
        />
      ))}
    </group>
  );
});

UniversalBoneModel.displayName = 'UniversalBoneModel';

export default UniversalBoneModel;
