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
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { motion, AnimatePresence } from 'framer-motion';
import { BoneData } from './BonesCatalog';

// Helper stubs for missing functions
const addBoneTexture = (geometry: THREE.BufferGeometry) => {
  // Stub: Add realistic bone texture
};

const mirrorGeometry = (geometry: THREE.BufferGeometry) => {
  // Stub: Mirror geometry for right-side bones
  return geometry.clone().scale(-1, 1, 1);
};

const createSacrumGeometry = (): THREE.BufferGeometry => {
  // Stub: Return basic sacrum geometry
  return new THREE.BoxGeometry(1, 1, 1);
};

const createCoccyxGeometry = (): THREE.BufferGeometry => {
  // Stub: Return basic coccyx geometry
  return new THREE.BoxGeometry(0.2, 0.2, 0.2);
};

const createSternumGeometry = (): THREE.BufferGeometry => {
    // Stub: Return basic sternum geometry
    return new THREE.BoxGeometry(0.5, 1.5, 0.2);
};

const createRadiusGeometry = (): THREE.BufferGeometry => {
  // Stub: Return basic radius geometry
  return new THREE.CylinderGeometry(0.08, 0.08, 1.3, 16);
};

const createUlnaGeometry = (): THREE.BufferGeometry => {
  // Stub: Return basic ulna geometry
  return new THREE.CylinderGeometry(0.08, 0.08, 1.4, 16);
};

const createFibulaGeometry = (): THREE.BufferGeometry => {
    // Stub: Return basic fibula geometry
    return new THREE.CylinderGeometry(0.07, 0.07, 3.7, 16);
};

const createIliumGeometry = (): THREE.BufferGeometry => {
    // Stub: Return basic ilium geometry
    return new THREE.BoxGeometry(1.5, 1.5, 0.3);
};
  
const createIschiumGeometry = (): THREE.BufferGeometry => {
    // Stub: Return basic ischium geometry
    return new THREE.BoxGeometry(0.8, 0.8, 0.3);
};
  
const createPubisGeometry = (): THREE.BufferGeometry => {
    // Stub: Return basic pubis geometry
    return new THREE.BoxGeometry(0.7, 0.5, 0.3);
};

const createGenericBoneGeometry = (boneId: string): THREE.BufferGeometry => {
    console.warn(`createGenericBoneGeometry called for ${boneId}`);
    return new THREE.BoxGeometry(0.5, 0.5, 0.5);
};

const addAdvancedBoneTexture = (geometry: THREE.BufferGeometry, type: string) => {
    // Stub for advanced texture
};

const addMuscleAttachmentSites = (geometry: THREE.BufferGeometry, sites: any[]) => {
    // Stub for muscle attachment sites
};

const createClavicleGeometry = (): THREE.BufferGeometry => {
  // Stub: Return basic clavicle geometry
  return new THREE.BoxGeometry(0.8, 0.1, 0.1);
};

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

// Anatomically accurate rib geometry creation
const createRibGeometry = (ribNumber: number): THREE.BufferGeometry => {
  // Create curved path for rib shape based on anatomical position
  const isUpperRib = ribNumber <= 7;  // True ribs
  const isFloatingRib = ribNumber >= 11; // Floating ribs
  
  let ribLength = 2.5;
  let curvature = 0.8;
  let thickness = 0.05;
  
  // Adjust dimensions based on rib position
  if (ribNumber <= 3) {
    ribLength = 2.0;
    curvature = 0.6;
    thickness = 0.04;
  } else if (ribNumber >= 8) {
    ribLength = 2.2;
    curvature = 0.9;
    thickness = 0.045;
  }
  
  if (isFloatingRib) {
    ribLength = 1.8;
    curvature = 1.0;
    thickness = 0.035;
  }
  
  // Create curved path for rib
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),                           // Vertebral end
    new THREE.Vector3(ribLength * 0.3, 0, curvature * 0.3),    // Angle
    new THREE.Vector3(ribLength * 0.6, 0, curvature * 0.8),    // Shaft curve
    new THREE.Vector3(ribLength * 0.9, 0, curvature),          // Costal angle
    new THREE.Vector3(ribLength, 0, curvature * 0.9)           // Sternal end
  ]);
  
  // Create tube geometry along the curve
  const geometry = new THREE.TubeGeometry(curve, 32, thickness, 12, false);
  
  // Enhance rib head (vertebral end)
  const positions = geometry.attributes.position.array as Float32Array;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    
    // Add rib head enlargement at vertebral end
    if (x < ribLength * 0.15) {
      const headScale = 1.5;
      positions[i + 1] = y * headScale;
      positions[i + 2] = z * headScale;
    }
    
    // Add costal groove
    if (x > ribLength * 0.2 && x < ribLength * 0.8) {
      const grooveDepth = -thickness * 0.3;
      positions[i + 1] += grooveDepth;
    }
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
  addBoneTexture(geometry);
  
  return geometry;
};

// Anatomically accurate vertebra geometry creation
const createVertebraGeometry = (type: string, number: number): THREE.BufferGeometry => {
  let bodySize = 0.4;
  let spineLength = 0.6;
  let transverseLength = 0.5;
  
  // Adjust dimensions based on vertebra type
  switch (type) {
    case 'cervical':
      bodySize = 0.25;
      spineLength = 0.3;
      transverseLength = 0.4;
      break;
    case 'thoracic':
      bodySize = 0.35;
      spineLength = 0.7;
      transverseLength = 0.6;
      break;
    case 'lumbar':
      bodySize = 0.5;
      spineLength = 0.4;
      transverseLength = 0.7;
      break;
  }
  
  // Create vertebral body (main cylindrical structure)
  const bodyGeometry = new THREE.CylinderGeometry(bodySize, bodySize, 0.3, 16, 8);
  
  // Create spinous process (posterior projection)
  const spineGeometry = new THREE.BoxGeometry(0.1, 0.15, spineLength);
  spineGeometry.translate(0, 0, -spineLength * 0.4);
  
  // Create transverse processes (lateral projections)
  const leftTransverse = new THREE.BoxGeometry(transverseLength, 0.1, 0.15);
  leftTransverse.translate(-transverseLength * 0.4, 0, 0);
  
  const rightTransverse = new THREE.BoxGeometry(transverseLength, 0.1, 0.15);
  rightTransverse.translate(transverseLength * 0.4, 0, 0);
  
  // Create neural arch (posterior arch)
  const archGeometry = new THREE.TorusGeometry(bodySize * 1.2, 0.08, 8, 16, Math.PI);
  archGeometry.rotateX(Math.PI);
  archGeometry.translate(0, 0, -0.1);
  
  // Merge all components using CSG-like approach
  const mergedGeometries = [
    bodyGeometry,
    spineGeometry,
    leftTransverse,
    rightTransverse,
    archGeometry
  ];
  
  // Combine all geometries into one
  let mergedGeometry: THREE.BufferGeometry = bodyGeometry;
  for (let i = 1; i < mergedGeometries.length; i++) {
    const tempGeometry = BufferGeometryUtils.mergeGeometries([mergedGeometry, mergedGeometries[i]]);
    if (tempGeometry) {
      mergedGeometry = tempGeometry;
    }
  }
  
  // Special features for specific vertebrae
  if (type === 'cervical' && number === 1) {
    // Atlas (C1) - no body, ring-like structure
    const atlasGeometry = new THREE.TorusGeometry(0.3, 0.08, 8, 16);
    mergedGeometry = atlasGeometry;
  } else if (type === 'cervical' && number === 2) {
    // Axis (C2) - add odontoid process
    const odontoidGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.2, 8);
    odontoidGeometry.translate(0, 0.25, 0);
    const combined = BufferGeometryUtils.mergeGeometries([mergedGeometry, odontoidGeometry]);
    if (combined) mergedGeometry = combined;
  }
  
  mergedGeometry.computeVertexNormals();
  addBoneTexture(mergedGeometry);
  
  return mergedGeometry;
};

// Enhanced photorealistic bone geometry generator with specialized anatomical sculpting
const createBoneGeometry = (boneId: string): THREE.BufferGeometry => {
  // Handle rib geometries
  if (boneId.startsWith('rib-')) {
    const ribNumber = parseInt(boneId.split('-')[1]);
    return createRibGeometry(ribNumber);
  }
  
  // Handle vertebrae geometries
  if (boneId.includes('vertebra-') || boneId.includes('vertebrae-')) {
    const vertebraType = boneId.includes('cervical') ? 'cervical' :
                        boneId.includes('thoracic') ? 'thoracic' :
                        boneId.includes('lumbar') ? 'lumbar' : 'generic';
    const number = parseInt(boneId.split('-').pop() || '1');
    return createVertebraGeometry(vertebraType, number);
  }
  
  // Handle sacrum and coccyx
  if (boneId.includes('sacrum')) return createSacrumGeometry();
  if (boneId.includes('coccyx')) return createCoccyxGeometry();
  
  // Handle sternum
  if (boneId.includes('sternum')) return createSternumGeometry();
  
  // Handle right-side bones (mirror left-side geometry)
  if (boneId.includes('-right')) {
    const leftBoneId = boneId.replace('-right', '-left');
    const leftGeometry = createBoneGeometry(leftBoneId);
    return mirrorGeometry(leftGeometry);
  }
  
  switch (boneId) {
    case 'femur-left':
      return createFemurGeometry();
    case 'humerus-left':
      return createHumerusGeometry();
    case 'tibia-left':
      return createTibiaGeometry();
    case 'fibula-left':
      return createFibulaGeometry();
    case 'radius-left':
      return createRadiusGeometry();
    case 'ulna-left':
      return createUlnaGeometry();
    case 'scapula-left':
      return createScapulaGeometry();
    case 'clavicle-left':
      return createClavicleGeometry();
    case 'skull-frontal':
    case 'skull-complete':
      return createSkullGeometry();
    case 'pelvis-ilium-left':
      return createIliumGeometry();
    case 'pelvis-ischium-left':
      return createIschiumGeometry();
    case 'pelvis-pubis-left':
      return createPubisGeometry();
    default:
      return createGenericBoneGeometry(boneId);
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
    
    // Create triangular scapula shape based on anatomical features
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

// Enhanced bone texture for ribs
const addRibTexture = (geometry: THREE.BufferGeometry, ribNumber: number) => {
  // Rib texture variations based on anatomical position
  const isUpperRib = ribNumber <= 7;
  const isFloatingRib = ribNumber >= 11;
  
  const positions = geometry.attributes.position.array as Float32Array;
  
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    
    // Adjust texture intensity based on rib position
    let textureIntensity = ribNumber === 1 ? 0.001 : ribNumber >= 8 ? 0.003 : 0.002;
    
    // Create rib head texture variation
    if (x < ribNumber * 0.1) {
      const headScale = THREE.MathUtils.lerp(1, 1.3, Math.min(textureIntensity, 1));
      positions[i + 1] *= headScale;
      positions[i + 2] *= headScale;
    }
    
    // Create shaft texture variations
    const pattern = Math.sin(x * 10) * Math.cos(y * 10) * textureIntensity;
    positions[i] += pattern * 0.02;
    positions[i + 1] += pattern * 0.01;
    positions[i + 2] += pattern * 0.015;
    
    // Create costal groove texture
    if (x > ribNumber * 0.2 && x < ribNumber * 0.8) {
      const grooveDepth = -0.005 * Math.abs(Math.sin((y + 0.6) * Math.PI / 1.2));
      positions[i + 1] += grooveDepth;
    }
  }
  
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
};

export { createBoneGeometry };

interface UniversalBoneModelProps {
    boneData: EnhancedBoneData;
    showHotspots: Record<string, boolean>;
    showMuscles: boolean;
    showVascular: boolean;
    showLigaments: boolean;
    onHotspotClick: (data: any) => void;
}

function UniversalBoneModel({
    boneData,
    showHotspots,
    showMuscles,
    showVascular,
    showLigaments,
    onHotspotClick,
}: UniversalBoneModelProps) {
    const geometry = useMemo(() => createBoneGeometry(boneData.id), [boneData.id]);

    return (
        <group>
            <mesh geometry={geometry} castShadow>
                <meshStandardMaterial color={boneData.color} roughness={0.6} metalness={0.2} />
            </mesh>
            {/* Hotspot, muscle, etc. logic would go here */}
        </group>
    );
}

export default UniversalBoneModel;
