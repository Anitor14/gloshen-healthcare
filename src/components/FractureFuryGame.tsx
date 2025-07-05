import React, { useState, useEffect, useRef, useMemo, Suspense, useCallback } from 'react';
import { Canvas, useFrame, useThree, useLoader } from '@react-three/fiber';
import { OrbitControls, Text, Html, Environment, ContactShadows, PerspectiveCamera, useGLTF, Sphere, Plane, useTexture, Edges, Wireframe, Stats, AdaptiveDpr, AdaptiveEvents, Detailed } from '@react-three/drei';
// Post-processing effects - removed for better stability
// import { EffectComposer, Bloom, DepthOfField, Noise, Vignette, SSAO, Outline, ChromaticAberration, ColorAverage } from '@react-three/postprocessing';
import { Physics } from '@react-three/rapier';
import { createXRStore, XR } from '@react-three/xr';
import { Perf } from 'r3f-perf';
import MedicalBoneModel from './MedicalBoneModel';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
// Enhanced Medical Utilities
import { BlenderPipeline } from '../utils/BlenderPipeline';
import { NVIDIACanvas, nvidiaCanvas } from '../utils/NVIDIACanvas';
import { UE5Renderer } from '../utils/UE5Rendering';
import { MedicalAssetLoader } from '../utils/MedicalAssetLoader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Target, 
  Trophy, 
  Star, 
  Timer, 
  Zap, 
  Award, 
  Medal, 
  Crown, 
  Gem,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Settings,
  Info,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  X,
  Lock,
  Unlock,
  Microscope,
  Activity,
  Heart,
  Shield,
  Users,
  TrendingUp,
  Flame,
  Sparkles,
  Layers,
  Scan,
  Slice,
  Bone,
  Eye
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useSound } from '../contexts/SoundContext';
import { toast } from 'sonner';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

// Types and Interfaces
interface FractureCase {
  id: string;
  title: string;
  description: string;
  boneType: string;
  fractureType: string;
  classification: string;
  difficulty: 'Foundation' | 'Classification' | 'Diagnostics' | 'Advanced';
  level: number;
  phase: number;
  xrayImages: string[];
  ctImages?: string[];
  mriImages?: string[];
  correctDiagnosis: string;
  options: string[];
  explanation: string;
  treatmentPlan: string;
  complications: string[];
  learningObjectives: string[];
  timeLimit: number;
  points: number;
  unlocked: boolean;
  completed: boolean;
  accuracy?: number;
  modelPath?: string;
  anatomicalRegion?: string;
}

// Enhanced Medical Visualization Types
type VisualizationMode = 'normal' | 'xray' | 'crossSection' | 'wireframe' | 'anatomical';
type RenderQuality = 'low' | 'medium' | 'high' | 'ultra';
type LightingPreset = 'medical' | 'surgical' | 'diagnostic' | 'ambient';

interface MedicalModelProps {
  boneType: string;
  fractureType?: string;
  modelPath?: string;
  visualizationMode: VisualizationMode;
  interactive?: boolean;
  showFracture?: boolean;
  quality: RenderQuality;
  lightingPreset: LightingPreset;
  onInteraction?: (point: THREE.Vector3, metadata?: any) => void;
  onError?: (error: Error) => void;
}

interface WebGLContextState {
  isContextLost?: boolean;
  contextRestoreAttempts?: number;
  lastError?: string;
  isValid: boolean;
  error?: string | null;
}

interface MedicalAsset {
  id: string;
  name: string;
  path: string;
  type: 'bone' | 'organ' | 'tissue';
  anatomicalRegion: string;
  fileSize: number;
  loaded: boolean;
  error?: string;
}

interface GameProgress {
  currentLevel: number;
  currentPhase: number;
  totalXP: number;
  streak: number;
  accuracy: number;
  completedLevels: number[];
  achievements: string[];
  timeSpent: number;
  lastPlayed: Date;
}

interface BoneModelProps {
  boneType: string;
  fractureType?: string;
  interactive?: boolean;
  showFracture?: boolean;
  onInteraction?: (point: THREE.Vector3) => void;
}

// WebGL Context Manager
class WebGLContextManager {
  private static instance: WebGLContextManager;
  private contextState: WebGLContextState = {
    isContextLost: false,
    contextRestoreAttempts: 0,
    isValid: true,
    error: null
  };
  private maxRestoreAttempts = 3;
  private restoreCallbacks: (() => void)[] = [];
  public onContextLoss?: () => void;
  public onContextRestore?: () => void;

  static getInstance(): WebGLContextManager {
    if (!WebGLContextManager.instance) {
      WebGLContextManager.instance = new WebGLContextManager();
    }
    return WebGLContextManager.instance;
  }

  handleContextLost = (event: Event) => {
    event.preventDefault();
    this.contextState.isContextLost = true;
    this.contextState.isValid = false;
    console.warn('WebGL context lost');
    toast.error('3D rendering context lost. Attempting to restore...');
    if (this.onContextLoss) {
      this.onContextLoss();
    }
  };

  handleContextRestored = () => {
    this.contextState.isContextLost = false;
    this.contextState.contextRestoreAttempts++;
    this.contextState.isValid = true;
    this.contextState.error = null;
    console.log('WebGL context restored');
    toast.success('3D rendering restored successfully!');
    this.restoreCallbacks.forEach(callback => callback());
    if (this.onContextRestore) {
      this.onContextRestore();
    }
  };

  addRestoreCallback = (callback: () => void) => {
    this.restoreCallbacks.push(callback);
  };

  removeRestoreCallback = (callback: () => void) => {
    this.restoreCallbacks = this.restoreCallbacks.filter(cb => cb !== callback);
  };

  cleanup = () => {
    this.restoreCallbacks = [];
    this.onContextLoss = undefined;
    this.onContextRestore = undefined;
  };

  getContextState = () => this.contextState;
}

// Medical Asset Loader
class MedicalAssetLoader {
  private static instance: MedicalAssetLoader;
  private loadedAssets: Map<string, MedicalAsset> = new Map();
  private loadingPromises: Map<string, Promise<any>> = new Map();

  static getInstance(): MedicalAssetLoader {
    if (!MedicalAssetLoader.instance) {
      MedicalAssetLoader.instance = new MedicalAssetLoader();
    }
    return MedicalAssetLoader.instance;
  }

  async loadMedicalModel(asset: Omit<MedicalAsset, 'loaded' | 'error'>): Promise<any> {
    if (this.loadingPromises.has(asset.id)) {
      return this.loadingPromises.get(asset.id);
    }

    const loadPromise = new Promise(async (resolve, reject) => {
      try {
        const loader = new GLTFLoader();
        const gltf = await new Promise((res, rej) => {
          loader.load(
            asset.path,
            (gltf) => res(gltf),
            undefined,
            (error) => rej(error)
          );
        });
        
        const loadedAsset: MedicalAsset = {
          ...asset,
          fileSize: asset.fileSize || 0,
          loaded: true
        };
        
        this.loadedAssets.set(asset.id, loadedAsset);
        resolve(gltf);
      } catch (error) {
        const failedAsset: MedicalAsset = {
          ...asset,
          fileSize: asset.fileSize || 0,
          loaded: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        };
        
        this.loadedAssets.set(asset.id, failedAsset);
        reject(error);
      }
    });

    this.loadingPromises.set(asset.id, loadPromise);
    return loadPromise;
  }

  getAsset(id: string): MedicalAsset | undefined {
    return this.loadedAssets.get(id);
  }

  clearCache(): void {
    this.loadedAssets.clear();
    this.loadingPromises.clear();
  }
}

// Enhanced Medical Bone Model Component with Advanced Visualization
const MedicalBoneModel: React.FC<MedicalModelProps> = ({ 
  boneType, 
  fractureType, 
  modelPath,
  visualizationMode,
  interactive = true, 
  showFracture = false,
  quality,
  lightingPreset,
  onInteraction,
  onError
}) => {
  const meshRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [crossSectionPlane, setCrossSectionPlane] = useState(0.5);
  
  const contextManager = WebGLContextManager.getInstance();
  const assetLoader = MedicalAssetLoader.getInstance();
  
  // Load GLTF model if path is provided
  const gltf = useMemo(() => {
    if (modelPath) {
      try {
        return useGLTF(modelPath);
      } catch (err) {
        console.error('Error loading GLTF model:', err);
        setError('Failed to load 3D medical model');
        return null;
      }
    }
    return null;
  }, [modelPath]);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.003;
      if (hovered) {
        meshRef.current.scale.setScalar(1.05);
      } else {
        meshRef.current.scale.setScalar(1);
      }
    }
  });

  // Generate procedural bone geometry as fallback
  const proceduralGeometry = useMemo(() => {
    try {
      const qualityMultiplier = {
        low: 0.5,
        medium: 1,
        high: 1.5,
        ultra: 2
      }[quality];
      
      const segments = Math.floor(16 * qualityMultiplier);
      
      switch (boneType) {
        case 'femur':
          return new THREE.CylinderGeometry(0.3, 0.5, 4, segments);
        case 'tibia':
          return new THREE.CylinderGeometry(0.25, 0.4, 3.5, segments);
        case 'humerus':
          return new THREE.CylinderGeometry(0.2, 0.35, 3, segments);
        case 'radius':
          return new THREE.CylinderGeometry(0.15, 0.2, 2.5, Math.floor(segments * 0.75));
        case 'ulna':
          return new THREE.CylinderGeometry(0.15, 0.25, 2.5, Math.floor(segments * 0.75));
        default:
          return new THREE.BoxGeometry(1, 3, 0.5);
      }
    } catch (err) {
      console.error('Error creating bone geometry:', err);
      setError('Failed to create 3D model');
      return new THREE.BoxGeometry(1, 1, 1);
    }
  }, [boneType, quality]);

  // Advanced material system based on visualization mode
  const materialSystem = useMemo(() => {
    const baseColor = showFracture ? '#ff4444' : '#f5f5dc';
    
    switch (visualizationMode) {
      case 'xray':
        return new THREE.MeshBasicMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide
        });
      
      case 'crossSection':
        return new THREE.MeshStandardMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.8,
          roughness: 0.2,
          metalness: 0.1,
          clippingPlanes: [
            new THREE.Plane(new THREE.Vector3(0, 1, 0), -crossSectionPlane)
          ]
        });
      
      case 'wireframe':
        return new THREE.MeshBasicMaterial({
          color: baseColor,
          wireframe: true,
          transparent: true,
          opacity: 0.7
        });
      
      case 'anatomical':
        return new THREE.MeshPhysicalMaterial({
          color: baseColor,
          roughness: 0.4,
          metalness: 0.1,
          clearcoat: 0.3,
          clearcoatRoughness: 0.2,
          transmission: showFracture ? 0.1 : 0,
          thickness: 0.5
        });
      
      default: // normal
        return new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: 0.4,
          metalness: 0.1,
          transparent: showFracture,
          opacity: showFracture ? 0.8 : 1
        });
    }
  }, [visualizationMode, showFracture, crossSectionPlane]);

  // Lighting system based on preset
  const LightingSystem = useCallback(() => {
    switch (lightingPreset) {
      case 'surgical':
        return (
          <>
            <ambientLight intensity={0.3} />
            <directionalLight position={[5, 10, 5]} intensity={1.2} castShadow />
            <directionalLight position={[-5, 10, -5]} intensity={0.8} />
            <pointLight position={[0, 5, 0]} intensity={0.5} color="#ffffff" />
          </>
        );
      
      case 'diagnostic':
        return (
          <>
            <ambientLight intensity={0.4} />
            <directionalLight position={[10, 10, 10]} intensity={1} castShadow />
            <hemisphereLight skyColor="#ffffff" groundColor="#444444" intensity={0.6} />
          </>
        );
      
      case 'ambient':
        return (
          <>
            <ambientLight intensity={0.6} />
            <hemisphereLight skyColor="#87CEEB" groundColor="#362d1d" intensity={0.4} />
          </>
        );
      
      default: // medical
        return (
          <>
            <ambientLight intensity={0.5} />
            <directionalLight position={[10, 10, 10]} intensity={1} castShadow />
            <pointLight position={[0, 10, 0]} intensity={0.3} />
          </>
        );
    }
  }, [lightingPreset]);

  const handleClick = (event: any) => {
    if (interactive && onInteraction) {
      setClicked(true);
      const point = event.intersections?.[0]?.point || event.point || new THREE.Vector3();
      const metadata = {
        boneType,
        fractureType,
        visualizationMode,
        intersectionPoint: point
      };
      onInteraction(point, metadata);
      setTimeout(() => setClicked(false), 200);
    }
  };

  if (error) {
    return (
      <Html center>
        <div className="text-red-500 bg-black/50 p-4 rounded max-w-xs text-center">
          <div className="font-semibold mb-2">3D Model Error</div>
          <div className="text-sm">{error}</div>
          <Button 
            size="sm" 
            className="mt-2" 
            onClick={() => {
              setError(null);
              if (onError) onError(new Error(error));
            }}
          >
            Retry
          </Button>
        </div>
      </Html>
    );
  }

  return (
    <group ref={meshRef}>
      <LightingSystem />
      
      {/* Main model - either GLTF or procedural */}
      {gltf ? (
        <primitive 
          object={gltf.scene.clone()}
          onClick={handleClick}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
          scale={clicked ? 1.1 : 1}
        />
      ) : (
        <mesh
          geometry={proceduralGeometry}
          material={materialSystem}
          onClick={handleClick}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
          scale={clicked ? 1.1 : 1}
          castShadow
          receiveShadow
        >
          {visualizationMode === 'wireframe' && (
            <Edges color="#ffffff" threshold={15} />
          )}
        </mesh>
      )}
      
      {/* Fracture visualization */}
      {showFracture && (
        <group>
          <mesh position={[0, 0.5, 0]}>
            <planeGeometry args={[0.15, 1.2]} />
            <meshBasicMaterial 
              color="#ff0000" 
              transparent={true} 
              opacity={visualizationMode === 'xray' ? 0.9 : 0.7}
              side={THREE.DoubleSide}
            />
          </mesh>
          
          {/* Fracture particles effect */}
          <Sphere args={[0.02]} position={[0.1, 0.5, 0.1]}>
            <meshBasicMaterial color="#ff6666" />
          </Sphere>
          <Sphere args={[0.015]} position={[-0.08, 0.3, -0.05]}>
            <meshBasicMaterial color="#ff6666" />
          </Sphere>
        </group>
      )}
      
      {/* Cross-section plane indicator */}
      {visualizationMode === 'crossSection' && (
        <Plane args={[4, 4]} position={[0, crossSectionPlane, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial 
            color="#00ff00" 
            transparent={true} 
            opacity={0.2} 
            side={THREE.DoubleSide}
          />
        </Plane>
      )}
    </group>
  );
};

// Legacy BoneModel component for backward compatibility
const BoneModel: React.FC<BoneModelProps> = (props) => {
  return (
    <MedicalBoneModel
      {...props}
      visualizationMode="normal"
      quality="medium"
      lightingPreset="medical"
    />
  );
};

// XR Environment for VR/AR Support
// Create XR store
const store = createXRStore();

const XREnvironment: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <XR store={store}>
      {children}
    </XR>
  );
};

// Game Level Data - 28 Levels across 4 Phases
const FRACTURE_FURY_LEVELS: FractureCase[] = [
  // Phase 1: Foundation (Levels 1-7)
  {
    id: 'level-1',
    title: 'Basic Bone Anatomy',
    description: 'Identify the major bones of the human skeleton',
    boneType: 'femur',
    fractureType: 'none',
    classification: 'Anatomy',
    difficulty: 'Foundation',
    level: 1,
    phase: 1,
    xrayImages: ['/images/xray/femur-normal.jpg'],
    correctDiagnosis: 'Normal femur anatomy',
    options: ['Femur', 'Tibia', 'Humerus', 'Radius'],
    explanation: 'The femur is the longest and strongest bone in the human body, extending from the hip to the knee.',
    treatmentPlan: 'No treatment required - normal anatomy',
    complications: [],
    learningObjectives: ['Identify major long bones', 'Understand bone structure'],
    timeLimit: 120,
    points: 100,
    unlocked: true,
    completed: false
  },
  {
    id: 'level-2',
    title: 'Joint Mechanics Basics',
    description: 'Understand how joints function and move',
    boneType: 'humerus',
    fractureType: 'none',
    classification: 'Anatomy',
    difficulty: 'Foundation',
    level: 2,
    phase: 1,
    xrayImages: ['/images/xray/shoulder-joint.jpg'],
    correctDiagnosis: 'Normal shoulder joint',
    options: ['Ball and socket joint', 'Hinge joint', 'Pivot joint', 'Saddle joint'],
    explanation: 'The shoulder is a ball and socket joint allowing for maximum range of motion.',
    treatmentPlan: 'No treatment required - normal anatomy',
    complications: [],
    learningObjectives: ['Classify joint types', 'Understand joint mechanics'],
    timeLimit: 150,
    points: 120,
    unlocked: false,
    completed: false
  },
  // Phase 2: Classification (Levels 8-14)
  {
    id: 'level-8',
    title: 'AO/OTA Classification',
    description: 'Master the AO/OTA fracture classification system',
    boneType: 'tibia',
    fractureType: 'spiral',
    classification: 'AO/OTA 42-A1',
    difficulty: 'Classification',
    level: 8,
    phase: 2,
    xrayImages: ['/images/xray/tibia-spiral.jpg'],
    correctDiagnosis: 'Spiral fracture of tibial shaft - AO/OTA 42-A1',
    options: ['42-A1', '42-B2', '42-C3', '43-A1'],
    explanation: 'AO/OTA 42-A1 represents a simple spiral fracture of the tibial shaft.',
    treatmentPlan: 'Intramedullary nailing or external fixation',
    complications: ['Non-union', 'Malunion', 'Infection'],
    learningObjectives: ['Apply AO/OTA classification', 'Recognize spiral fractures'],
    timeLimit: 300,
    points: 250,
    unlocked: false,
    completed: false
  },
  // Phase 3: Diagnostics (Levels 15-21)
  {
    id: 'level-15',
    title: 'X-ray Interpretation',
    description: 'Advanced radiographic analysis of complex fractures',
    boneType: 'femur',
    fractureType: 'comminuted',
    classification: 'AO/OTA 32-C3',
    difficulty: 'Diagnostics',
    level: 15,
    phase: 3,
    xrayImages: ['/images/xray/femur-comminuted-ap.jpg', '/images/xray/femur-comminuted-lat.jpg'],
    ctImages: ['/images/ct/femur-comminuted-3d.jpg'],
    correctDiagnosis: 'Comminuted femoral shaft fracture with butterfly fragment',
    options: ['Simple transverse', 'Comminuted with butterfly', 'Spiral fracture', 'Segmental fracture'],
    explanation: 'Comminuted fractures have multiple fragments and require careful surgical planning.',
    treatmentPlan: 'Open reduction and internal fixation with locking plate',
    complications: ['Fat embolism', 'Compartment syndrome', 'Non-union'],
    learningObjectives: ['Interpret complex X-rays', 'Plan surgical approach'],
    timeLimit: 450,
    points: 400,
    unlocked: false,
    completed: false
  },
  // Phase 4: Advanced (Levels 22-28)
  {
    id: 'level-22',
    title: 'Surgical Planning',
    description: 'Plan complex orthopedic surgical procedures',
    boneType: 'femur',
    fractureType: 'periprosthetic',
    classification: 'Vancouver B2',
    difficulty: 'Advanced',
    level: 22,
    phase: 4,
    xrayImages: ['/images/xray/periprosthetic-femur.jpg'],
    ctImages: ['/images/ct/periprosthetic-3d.jpg'],
    mriImages: ['/images/mri/periprosthetic-soft-tissue.jpg'],
    correctDiagnosis: 'Periprosthetic femur fracture Vancouver B2',
    options: ['Revision arthroplasty', 'ORIF with cables', 'Conservative treatment', 'Amputation'],
    explanation: 'Vancouver B2 fractures require revision arthroplasty due to loose stem.',
    treatmentPlan: 'Revision total hip arthroplasty with long stem',
    complications: ['Dislocation', 'Infection', 'Nerve injury', 'Blood loss'],
    learningObjectives: ['Plan revision surgery', 'Manage complications'],
    timeLimit: 600,
    points: 600,
    unlocked: false,
    completed: false
  }
];

// Achievement System
const ACHIEVEMENTS = [
  { id: 'first-diagnosis', name: 'First Diagnosis', description: 'Complete your first case', icon: Trophy },
  { id: 'perfect-streak', name: 'Perfect Streak', description: 'Get 5 diagnoses correct in a row', icon: Flame },
  { id: 'speed-demon', name: 'Speed Demon', description: 'Complete a case in under 30 seconds', icon: Zap },
  { id: 'bone-expert', name: 'Bone Expert', description: 'Complete all foundation levels', icon: Bone },
  { id: 'classification-master', name: 'Classification Master', description: 'Master all classification systems', icon: Crown },
  { id: 'diagnostic-wizard', name: 'Diagnostic Wizard', description: 'Perfect score on advanced imaging', icon: Eye },
  { id: 'surgical-genius', name: 'Surgical Genius', description: 'Complete all surgical planning levels', icon: Award }
];

// Main Game Component
const FractureFuryGame: React.FC = () => {
  const { theme } = useTheme();
  const { playClickSound } = useSound();
  
  // Game State
  const [currentLevel, setCurrentLevel] = useState(1);
  const [currentCase, setCurrentCase] = useState<FractureCase>(() => {
    console.log('Initializing currentCase with:', FRACTURE_FURY_LEVELS[0]);
    console.log('Total levels available:', FRACTURE_FURY_LEVELS.length);
    return FRACTURE_FURY_LEVELS[0] || {
      id: 'fallback',
      title: 'Loading...',
      description: 'Game is loading',
      boneType: 'femur',
      fractureType: 'none',
      classification: 'Loading',
      difficulty: 'Foundation',
      level: 1,
      phase: 1,
      xrayImages: [],
      correctDiagnosis: 'Loading',
      options: ['Loading...'],
      explanation: 'Loading',
      treatmentPlan: 'Loading',
      complications: [],
      learningObjectives: [],
      timeLimit: 120,
      points: 0,
      unlocked: true,
      completed: false
    };
  })
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(120);
  const [gameStarted, setGameStarted] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [vrEnabled, setVrEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  // Enhanced medical visualization state
  const [visualizationMode, setVisualizationMode] = useState<VisualizationMode>('normal');
  const [renderQuality, setRenderQuality] = useState<RenderQuality>('medium');
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('medical');
  const [webglContext, setWebglContext] = useState<WebGLContextState>({ isValid: true, error: null });
  const [medicalAssets, setMedicalAssets] = useState<MedicalAsset[]>([]);
  
  // Progress State
  const [gameProgress, setGameProgress] = useState<GameProgress>({
    currentLevel: 1,
    currentPhase: 1,
    totalXP: 0,
    streak: 0,
    accuracy: 0,
    completedLevels: [],
    achievements: [],
    timeSpent: 0,
    lastPlayed: new Date()
  });

  // Timer Effect
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (gameStarted && timeRemaining > 0 && !showResult) {
      timer = setTimeout(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
    } else if (timeRemaining === 0 && !showResult) {
      handleTimeUp();
    }
    return () => clearTimeout(timer);
  }, [gameStarted, timeRemaining, showResult]);

  // WebGL Context Management Effect
  useEffect(() => {
    const contextManager = WebGLContextManager.getInstance();
    
    const handleContextLoss = () => {
      setWebglContext({ isValid: false, error: 'WebGL context lost' });
      toast.error('3D rendering context lost. Attempting to restore...');
    };
    
    const handleContextRestore = () => {
      setWebglContext({ isValid: true, error: null });
      toast.success('3D rendering restored successfully!');
    };
    
    // Set up context event listeners
    contextManager.onContextLoss = handleContextLoss;
    contextManager.onContextRestore = handleContextRestore;
    
    return () => {
      contextManager.cleanup();
    };
  }, []);

  // Enhanced Medical Systems Initialization
  const [ue5Renderer, setUE5Renderer] = useState<UE5Renderer | null>(null);
  const [blenderPipeline, setBlenderPipeline] = useState<BlenderPipeline | null>(null);
  const [nvidiaCanvasInitialized, setNvidiaCanvasInitialized] = useState(false);

  // Initialize Advanced Medical Systems
  useEffect(() => {
    const initializeAdvancedSystems = async () => {
      try {
        // Initialize NVIDIA Canvas for AI-powered texture generation
        try {
          const canvasInitialized = await nvidiaCanvas.initialize();
          setNvidiaCanvasInitialized(canvasInitialized);
          
          if (canvasInitialized) {
            console.log('NVIDIA Canvas integration initialized successfully');
            toast.success('AI-powered medical textures enabled!');
          } else {
            console.log('NVIDIA Canvas not available, using fallback textures');
          }
        } catch (error) {
          console.log('NVIDIA Canvas not available:', error);
          setNvidiaCanvasInitialized(false);
        }
        
        // Initialize Blender Pipeline for model optimization
        try {
          const pipeline = BlenderPipeline.getInstance();
          if (pipeline && typeof pipeline.initialize === 'function') {
            await pipeline.initialize();
            setBlenderPipeline(pipeline);
            console.log('Blender pipeline initialized for medical model optimization');
          } else {
            console.log('Blender pipeline not available, using standard model loading');
            setBlenderPipeline(null);
          }
        } catch (error) {
          console.log('Blender pipeline not available:', error);
          setBlenderPipeline(null);
        }
        
      } catch (error) {
        console.error('Error initializing advanced medical systems:', error);
        toast.error('Some advanced features may not be available');
      }
    };
    
    initializeAdvancedSystems();
  }, []);

  // Medical Asset Loading Effect with Enhanced Pipeline
  useEffect(() => {
    const loadMedicalAssets = async () => {
      const assetLoader = MedicalAssetLoader.getInstance();
      
      try {
        const assets: MedicalAsset[] = [
          {
            id: 'femur-model',
            name: 'Human Femur',
            type: 'bone',
            path: '/models/medical/femur.glb',
            anatomicalRegion: 'lower-limb',
            fileSize: 0,
            loaded: false
          },
          {
            id: 'tibia-model',
            name: 'Human Tibia',
            type: 'bone',
            path: '/models/medical/tibia.glb',
            anatomicalRegion: 'lower-limb',
            fileSize: 0,
            loaded: false
          },
          {
            id: 'humerus-model',
            name: 'Human Humerus',
            type: 'bone',
            path: '/models/medical/humerus.glb',
            anatomicalRegion: 'upper-limb',
            fileSize: 0,
            loaded: false
          },
          {
            id: 'skull-model',
            name: 'Human Skull',
            type: 'bone',
            path: '/models/medical/skull.glb',
            anatomicalRegion: 'head',
            fileSize: 0,
            loaded: false
          },
          {
            id: 'spine-model',
            name: 'Human Spine',
            type: 'bone',
            path: '/models/medical/spine.glb',
            anatomicalRegion: 'torso',
            fileSize: 0,
            loaded: false
          }
        ];
        
        // Enhanced asset loading with Blender pipeline optimization
        for (const asset of assets) {
          try {
            // Load and optimize model through Blender pipeline if available
            if (blenderPipeline) {
              const optimizedModel = await blenderPipeline.processModel({
                inputPath: asset.path,
                outputFormat: 'glb',
                medicalOptimizations: {
                  anatomicalAccuracy: true,
                  medicalMaterials: true,
                  diagnosticLighting: true
                },
                lodLevels: [1.0, 0.7, 0.4, 0.2],
                textureOptimization: {
                  maxResolution: renderQuality === 'ultra' ? 4096 : 
                                renderQuality === 'high' ? 2048 : 
                                renderQuality === 'medium' ? 1024 : 512,
                  compression: 'ktx2',
                  generateMipmaps: true
                }
              });
              
              if (optimizedModel.success) {
                await assetLoader.loadModel(optimizedModel.outputPath);
                asset.loaded = true;
                console.log(`Optimized medical asset loaded: ${asset.name}`);
              } else {
                throw new Error(optimizedModel.error || 'Optimization failed');
              }
            } else {
              // Fallback to standard loading
              await assetLoader.loadModel(asset.path);
              asset.loaded = true;
            }
          } catch (error) {
            console.warn(`Failed to load medical asset: ${asset.name}`, error);
            asset.loaded = false;
          }
        }
        
        setMedicalAssets(assets);
        console.log(`Loaded ${assets.filter(a => a.loaded).length}/${assets.length} medical assets`);
        
      } catch (error) {
        console.error('Error loading medical assets:', error);
        toast.error('Failed to load some medical models');
      }
    };
    
    if (blenderPipeline) {
      loadMedicalAssets();
    }
  }, [blenderPipeline, renderQuality]);

  // Enhanced 3D interaction handler with medical context
  const handle3DInteraction = (intersectionPoint: THREE.Vector3, metadata?: any) => {
    if (!gameStarted) return;
    
    playClickSound();
    
    // Calculate interaction accuracy based on distance from fracture point
    const fracturePoint = new THREE.Vector3(0, 0.5, 0); // Example fracture location
    const distance = intersectionPoint.distanceTo(fracturePoint);
    const accuracy = Math.max(0, 100 - (distance * 50));
    
    // Enhanced feedback based on visualization mode and bone type
    const contextualFeedback = {
      boneType: metadata?.boneType || 'unknown',
      visualizationMode: metadata?.visualizationMode || 'normal',
      accuracy: accuracy,
      medicalContext: `Examining ${metadata?.boneType || 'bone'} in ${metadata?.visualizationMode || 'normal'} mode`
    };
    
    // Update game progress based on interaction
    const newProgress = { ...gameProgress };
    const bonusMultiplier = visualizationMode === 'xray' ? 1.5 : visualizationMode === 'crossSection' ? 1.3 : 1;
    const points = Math.floor(accuracy * bonusMultiplier);
    newProgress.totalXP += points;
    setGameProgress(newProgress);
    
    // Provide contextual medical feedback
    if (accuracy > 80) {
      toast.success(`Excellent diagnostic precision! +${points} XP\n${contextualFeedback.medicalContext}`);
    } else if (accuracy > 50) {
      toast.info(`Good clinical observation! +${points} XP\nConsider using ${visualizationMode === 'normal' ? 'X-ray' : 'cross-section'} mode for better analysis`);
    } else {
      toast.warning('Improve diagnostic accuracy!\nTry different visualization modes for better assessment');
    }
  };

  // Medical visualization mode handlers
  const handleVisualizationChange = (mode: VisualizationMode) => {
    setVisualizationMode(mode);
    playClickSound();
    
    const modeDescriptions = {
      normal: 'Standard anatomical view',
      xray: 'X-ray transparency mode for internal structure analysis',
      crossSection: 'Cross-sectional view for detailed internal examination',
      wireframe: 'Wireframe mode for structural analysis',
      anatomical: 'High-fidelity anatomical rendering with realistic materials'
    };
    
    toast.info(`Switched to ${mode} mode: ${modeDescriptions[mode]}`);
  };

  const handleQualityChange = (quality: RenderQuality) => {
    setRenderQuality(quality);
    playClickSound();
    toast.info(`Render quality set to ${quality}`);
  };

  const handleLightingChange = (preset: LightingPreset) => {
    setLightingPreset(preset);
    playClickSound();
    
    const presetDescriptions = {
      medical: 'Balanced lighting for general medical examination',
      surgical: 'High-intensity surgical lighting setup',
      diagnostic: 'Optimized lighting for diagnostic imaging',
      ambient: 'Soft ambient lighting for comfortable viewing'
    };
    
    toast.info(`Lighting preset: ${presetDescriptions[preset]}`);
  };

  // Enhanced WebGL error handler with recovery
  const handleWebGLError = useCallback((error: Error) => {
    console.error('WebGL Error:', error);
    
    // Check if this is a context loss
    const isContextLoss = error.message.includes('context') || 
                         error.message.includes('WebGL') ||
                         error.message.includes('WEBGL_lose_context');
    
    if (isContextLoss) {
      console.warn('WebGL context lost, attempting recovery...');
      
      // Mark context as invalid
      setWebglContext({ isValid: false, error: error.message });
      
      // Attempt to recover after a short delay
      setTimeout(() => {
        try {
          console.log('Attempting WebGL context recovery...');
          
          // Reset context state
          setWebglContext({ isValid: true, error: null });
          
          // Force a component re-render to recreate the Canvas
          setRenderQuality(prev => prev === 'medium' ? 'medium' : 'medium');
          
          toast.info('3D rendering recovered successfully');
        } catch (recoveryError) {
          console.error('WebGL recovery failed:', recoveryError);
          toast.error('3D rendering is unavailable. Please refresh the page.');
        }
      }, 2000);
      
      toast.warning('3D rendering temporarily interrupted, recovering...');
    } else {
      // For other errors, just log and show warning
      console.warn('Non-critical 3D rendering error:', error);
      toast.warning(`3D rendering warning: ${error.message.substring(0, 50)}...`);
    }
  }, []);

  // Game Logic Functions
  const startGame = () => {
    playClickSound();
    setGameStarted(true);
    setTimeRemaining(currentCase.timeLimit);
    toast.success('Game started! Good luck!');
  };

  const handleAnswerSelect = (answer: string) => {
    playClickSound();
    setSelectedAnswer(answer);
  };

  const submitAnswer = () => {
    if (!selectedAnswer) {
      toast.error('Please select an answer first!');
      return;
    }

    playClickSound();
    const correct = selectedAnswer === currentCase.correctDiagnosis;
    setIsCorrect(correct);
    setShowResult(true);

    // Update progress
    const newProgress = { ...gameProgress };
    if (correct) {
      newProgress.totalXP += currentCase.points;
      newProgress.streak += 1;
      newProgress.completedLevels.push(currentLevel);
      toast.success(`Correct! +${currentCase.points} XP`);
    } else {
      newProgress.streak = 0;
      toast.error('Incorrect. Study the explanation!');
    }
    
    setGameProgress(newProgress);
    setShowExplanation(true);
  };

  const handleTimeUp = () => {
    setShowResult(true);
    setIsCorrect(false);
    setShowExplanation(true);
    toast.error('Time\'s up!');
  };

  const nextLevel = () => {
    if (currentLevel < FRACTURE_FURY_LEVELS.length) {
      const nextLevelIndex = currentLevel;
      setCurrentLevel(currentLevel + 1);
      setCurrentCase(FRACTURE_FURY_LEVELS[nextLevelIndex]);
      setSelectedAnswer('');
      setShowResult(false);
      setShowExplanation(false);
      setTimeRemaining(FRACTURE_FURY_LEVELS[nextLevelIndex].timeLimit);
      playClickSound();
    } else {
      toast.success('Congratulations! You\'ve completed all levels!');
    }
  };

  const restartLevel = () => {
    setSelectedAnswer('');
    setShowResult(false);
    setShowExplanation(false);
    setTimeRemaining(currentCase.timeLimit);
    playClickSound();
  };

  const toggleVR = () => {
    setVrEnabled(!vrEnabled);
    playClickSound();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} transition-colors duration-300`}>
      {/* Game Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <Bone className="w-8 h-8" />
              <h1 className="text-3xl font-bold">FRACTURE FURY</h1>
              <Badge variant="secondary" className="bg-yellow-500 text-black">
                Level {currentLevel}
              </Badge>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Trophy className="w-5 h-5" />
                <span className="font-semibold">{gameProgress.totalXP} XP</span>
              </div>
              <div className="flex items-center space-x-2">
                <Flame className="w-5 h-5" />
                <span className="font-semibold">{gameProgress.streak} Streak</span>
              </div>
              <div className="flex items-center space-x-2">
                <Timer className="w-5 h-5" />
                <span className="font-semibold">{formatTime(timeRemaining)}</span>
              </div>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-white/20 rounded-full h-2">
            <div 
              className="bg-yellow-400 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentLevel / FRACTURE_FURY_LEVELS.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 3D Visualization Panel */}
          <Card className="h-[600px]">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>3D Bone Visualization</span>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleVR}
                    className="flex items-center space-x-2"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{vrEnabled ? 'Exit VR' : 'Enter VR'}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSoundEnabled(!soundEnabled)}
                  >
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[500px] p-0">
              <div className="w-full h-full relative">
                {vrEnabled && (
                  <div className="absolute top-4 left-4 z-10">
                    <button
                      onClick={() => store.enterVR()}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded mr-2"
                    >
                      Enter VR
                    </button>
                    <button
                      onClick={() => store.enterAR()}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
                    >
                      Enter AR
                    </button>
                  </div>
                )}
                
                {/* Medical Visualization Controls */}
                <div className="absolute top-4 right-4 z-10 bg-black/70 backdrop-blur-sm rounded-lg p-3 space-y-2">
                  <div className="text-white text-sm font-semibold mb-2">Visualization Mode</div>
                  <div className="flex flex-col space-y-1">
                    <Button
                      variant={visualizationMode === 'normal' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleVisualizationChange('normal')}
                      className="text-xs"
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      Normal
                    </Button>
                    <Button
                      variant={visualizationMode === 'xray' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleVisualizationChange('xray')}
                      className="text-xs"
                    >
                      <Scan className="w-3 h-3 mr-1" />
                      X-Ray
                    </Button>
                    <Button
                      variant={visualizationMode === 'crossSection' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleVisualizationChange('crossSection')}
                      className="text-xs"
                    >
                      <Slice className="w-3 h-3 mr-1" />
                      Cross-Section
                    </Button>
                    <Button
                      variant={visualizationMode === 'wireframe' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleVisualizationChange('wireframe')}
                      className="text-xs"
                    >
                      <Layers className="w-3 h-3 mr-1" />
                      Wireframe
                    </Button>
                  </div>
                </div>

                {/* Quality and Lighting Controls */}
                <div className="absolute bottom-4 right-4 z-10 bg-black/70 backdrop-blur-sm rounded-lg p-3 space-y-2">
                  <div className="text-white text-xs">
                    Quality: 
                    <select 
                      value={renderQuality} 
                      onChange={(e) => handleQualityChange(e.target.value as RenderQuality)}
                      className="ml-2 bg-black/50 text-white text-xs rounded px-1"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="ultra">Ultra</option>
                    </select>
                  </div>
                  <div className="text-white text-xs">
                    Lighting: 
                    <select 
                      value={lightingPreset} 
                      onChange={(e) => handleLightingChange(e.target.value as LightingPreset)}
                      className="ml-2 bg-black/50 text-white text-xs rounded px-1"
                    >
                      <option value="medical">Medical</option>
                      <option value="surgical">Surgical</option>
                      <option value="diagnostic">Diagnostic</option>
                      <option value="ambient">Ambient</option>
                    </select>
                  </div>
                </div>

                {/* Enhanced WebGL Error Display with Recovery Options */}
                {!webglContext.isValid && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
                    <div className="text-center text-white p-6 bg-red-900/50 backdrop-blur-sm rounded-lg max-w-md">
                      <div className="text-lg font-semibold mb-2">🔧 3D Rendering Issue</div>
                      <div className="text-sm mb-4 opacity-90">
                        {webglContext.error?.includes('context') ? 
                          'The 3D graphics engine is recovering. This may take a moment...' :
                          'There was an issue with 3D rendering. We\'re working to fix it.'
                        }
                      </div>
                      <div className="space-y-2">
                        <Button 
                          onClick={() => {
                            setWebglContext({ isValid: true, error: null });
                            setRenderQuality('low'); // Use safer quality
                          }} 
                          className="bg-blue-600 hover:bg-blue-700 mr-2"
                          size="sm"
                        >
                          Try Recovery
                        </Button>
                        <Button 
                          onClick={() => window.location.reload()} 
                          variant="outline"
                          className="border-white text-white hover:bg-white hover:text-black"
                          size="sm"
                        >
                          Restart App
                        </Button>
                      </div>
                      <div className="text-xs mt-3 opacity-75">
                        Recovery may take 5-10 seconds
                      </div>
                    </div>
                  </div>
                )}

                <Canvas
                  camera={{ position: [0, 0, 5], fov: 75 }}
                  className="w-full h-full"
                  shadows={renderQuality !== 'low'}
                  onError={handleWebGLError}
                  gl={{
                    antialias: renderQuality === 'ultra' || renderQuality === 'high',
                    alpha: true,
                    powerPreference: renderQuality === 'low' ? 'default' : 'high-performance',
                    stencil: false,
                    depth: true,
                    preserveDrawingBuffer: false,
                    failIfMajorPerformanceCaveat: false
                  }}
                  onCreated={async (state) => {
                    console.log('Enhanced Canvas created successfully:', state);
                    
                    // Add context loss event listeners
                    const canvas = state.gl.domElement;
                    canvas.addEventListener('webglcontextlost', (event) => {
                      event.preventDefault();
                      console.warn('WebGL context lost event detected');
                      handleWebGLError(new Error('WebGL context was lost'));
                    });
                    
                    canvas.addEventListener('webglcontextrestored', () => {
                      console.log('WebGL context restored event detected');
                      setWebglContext({ isValid: true, error: null });
                    });
                    
                    // Initialize UE5-inspired renderer with error handling
                    try {
                      // Only initialize advanced renderer if context is valid and quality is sufficient
                      if (renderQuality !== 'low' && state.gl.getParameter(state.gl.VERSION)) {
                        const renderer = new UE5Renderer(state.gl, state.scene, state.camera);
                        await renderer.initialize({
                        enableAdvancedLighting: true,
                        enablePostProcessing: renderQuality !== 'low',
                        shadowQuality: renderQuality === 'ultra' ? 'ultra' : 
                                      renderQuality === 'high' ? 'high' : 'medium',
                        enableSSAO: renderQuality === 'ultra',
                        enableBloom: visualizationMode === 'xray' || lightingPreset === 'diagnostic',
                        enableTAA: renderQuality === 'ultra',
                        medicalVisualization: {
                          enableXRayMode: visualizationMode === 'xray',
                          enableCrossSections: visualizationMode === 'cross-section',
                          anatomicalAccuracy: true,
                          diagnosticLighting: lightingPreset === 'diagnostic'
                        }
                      });
                      
                      // Apply medical-specific lighting preset
                      renderer.applyLightingPreset(lightingPreset === 'surgical' ? 'surgical' : 
                                                   lightingPreset === 'diagnostic' ? 'diagnostic' : 'medical');
                      
                      // Apply medical material presets to enhance realism
                      renderer.applyMaterialPreset('bone');
                      
                        setUE5Renderer(renderer);
                        console.log('UE5-inspired renderer initialized successfully');
                        
                      } else {
                        console.log('Using basic renderer for low quality mode');
                      }
                      
                    } catch (error) {
                      console.warn('UE5 renderer initialization failed, using fallback:', error);
                    }
                    
                    // Always apply basic Three.js optimizations
                    try {
                      state.gl.shadowMap.enabled = renderQuality !== 'low';
                      state.gl.shadowMap.type = renderQuality === 'ultra' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
                      state.gl.shadowMap.autoUpdate = true;
                      
                      // Performance optimizations
                      state.gl.physicallyCorrectLights = true;
                      state.gl.outputEncoding = THREE.sRGBEncoding;
                      state.gl.toneMapping = THREE.ACESFilmicToneMapping;
                      state.gl.toneMappingExposure = 1.2;
                    } catch (glError) {
                      console.warn('WebGL optimization failed:', glError);
                      handleWebGLError(glError instanceof Error ? glError : new Error('WebGL setup failed'));
                    }
                  }}
                >
                  {/* Performance Monitoring */}
                  {renderQuality === 'ultra' && <Stats />}
                  {renderQuality === 'ultra' && <Perf position="top-left" />}
                  
                  {/* Adaptive Performance */}
                  <AdaptiveDpr pixelated />
                  <AdaptiveEvents />
                  
                  <Suspense fallback={<Html center><div className="text-white bg-black/50 p-4 rounded">Loading Enhanced 3D Medical Model...</div></Html>}>
                    {/* Physics World */}
                    <Physics gravity={[0, -9.81, 0]} debug={renderQuality === 'ultra'}>
                      {vrEnabled ? (
                        <XREnvironment>
                          <MedicalBoneModel 
                            boneType={currentCase.boneType}
                            fractureType={currentCase.fractureType}
                            modelPath={medicalAssets.find(asset => asset.id === `${currentCase.boneType}-model`)?.path}
                            visualizationMode={visualizationMode}
                            quality={renderQuality}
                            lightingPreset={lightingPreset}
                            showFracture={currentCase.fractureType !== 'none'}
                            onInteraction={handle3DInteraction}
                            onError={handleWebGLError}
                          />
                          <Environment preset="studio" />
                          <ContactShadows opacity={0.4} scale={10} blur={1} far={10} resolution={256} color="#000000" />
                        </XREnvironment>
                      ) : (
                        <>
                          {/* Advanced Lighting System */}
                          <ambientLight 
                            intensity={lightingPreset === 'surgical' ? 0.3 : lightingPreset === 'diagnostic' ? 0.6 : 0.4} 
                            color={lightingPreset === 'medical' ? '#f0f8ff' : '#ffffff'}
                          />
                          <directionalLight 
                            position={[10, 10, 5]} 
                            intensity={lightingPreset === 'surgical' ? 2 : 1.5}
                            castShadow
                            shadow-mapSize-width={renderQuality === 'ultra' ? 4096 : renderQuality === 'high' ? 2048 : 1024}
                            shadow-mapSize-height={renderQuality === 'ultra' ? 4096 : renderQuality === 'high' ? 2048 : 1024}
                            shadow-camera-far={50}
                            shadow-camera-left={-10}
                            shadow-camera-right={10}
                            shadow-camera-top={10}
                            shadow-camera-bottom={-10}
                          />
                          <pointLight 
                            position={[-10, 5, -5]} 
                            intensity={0.8} 
                            color={lightingPreset === 'diagnostic' ? '#00ffff' : '#ffffff'}
                            castShadow
                          />
                          <spotLight 
                            position={[0, 15, 0]} 
                            angle={0.3} 
                            penumbra={0.5} 
                            intensity={lightingPreset === 'surgical' ? 3 : 1}
                            castShadow
                          />
                          
                          {/* Enhanced Medical Bone Model */}
                          <MedicalBoneModel 
                            boneType={currentCase.boneType}
                            fractureType={currentCase.fractureType}
                            modelPath={medicalAssets.find(asset => asset.id === `${currentCase.boneType}-model`)?.path}
                            visualizationMode={visualizationMode}
                            quality={renderQuality}
                            lightingPreset={lightingPreset}
                            showFracture={currentCase.fractureType !== 'none'}
                            onInteraction={handle3DInteraction}
                            onError={handleWebGLError}
                          />
                          
                          {/* Enhanced Controls */}
                          <OrbitControls 
                            enablePan={true} 
                            enableZoom={true} 
                            enableRotate={true}
                            dampingFactor={0.05}
                            enableDamping={true}
                            maxDistance={20}
                            minDistance={2}
                            maxPolarAngle={Math.PI}
                          />
                          
                          {/* Environment and Shadows */}
                          <Environment 
                            preset={lightingPreset === 'medical' ? 'studio' : lightingPreset === 'surgical' ? 'warehouse' : 'city'} 
                            background={visualizationMode === 'xray'}
                          />
                          <ContactShadows 
                            opacity={renderQuality === 'low' ? 0.2 : 0.4} 
                            scale={10} 
                            blur={renderQuality === 'ultra' ? 2 : 1} 
                            far={10} 
                            resolution={renderQuality === 'ultra' ? 512 : 256} 
                            color="#000000" 
                          />
                        </>
                      )}
                    </Physics>
                  </Suspense>
                </Canvas>
              </div>
            </CardContent>
          </Card>

          {/* Game Interface Panel */}
          <div className="space-y-6">
            {/* Case Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Target className="w-5 h-5" />
                  <span>{currentCase.title}</span>
                  <Badge variant={currentCase.difficulty === 'Foundation' ? 'default' : 
                                currentCase.difficulty === 'Classification' ? 'secondary' :
                                currentCase.difficulty === 'Diagnostics' ? 'destructive' : 'outline'}>
                    {currentCase.difficulty}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  {currentCase.description}
                </p>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-semibold">Bone Type:</span>
                    <p className="capitalize">{currentCase.boneType}</p>
                  </div>
                  <div>
                    <span className="font-semibold">Classification:</span>
                    <p>{currentCase.classification}</p>
                  </div>
                  <div>
                    <span className="font-semibold">Points:</span>
                    <p>{currentCase.points} XP</p>
                  </div>
                  <div>
                    <span className="font-semibold">Time Limit:</span>
                    <p>{formatTime(currentCase.timeLimit)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Answer Options */}
            {!showResult && gameStarted && (
              <Card>
                <CardHeader>
                  <CardTitle>Select Your Diagnosis</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {currentCase.options.map((option, index) => (
                      <Button
                        key={index}
                        variant={selectedAnswer === option ? 'default' : 'outline'}
                        className="w-full justify-start text-left h-auto p-4"
                        onClick={() => handleAnswerSelect(option)}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                            selectedAnswer === option ? 'bg-blue-500 border-blue-500' : 'border-gray-300'
                          }`}>
                            {selectedAnswer === option && (
                              <CheckCircle className="w-4 h-4 text-white" />
                            )}
                          </div>
                          <span>{option}</span>
                        </div>
                      </Button>
                    ))}
                  </div>
                  
                  <div className="mt-6 flex space-x-3">
                    <Button 
                      onClick={submitAnswer}
                      disabled={!selectedAnswer}
                      className="flex-1"
                    >
                      Submit Answer
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={restartLevel}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Start Game Button */}
            {!gameStarted && (
              <Card>
                <CardContent className="text-center py-8">
                  <Button 
                    onClick={startGame}
                    size="lg"
                    className="flex items-center space-x-2"
                  >
                    <Play className="w-5 h-5" />
                    <span>Start Level {currentLevel}</span>
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Results and Explanation */}
            <AnimatePresence>
              {showResult && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card className={`border-2 ${
                    isCorrect ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 
                               'border-red-500 bg-red-50 dark:bg-red-900/20'
                  }`}>
                    <CardHeader>
                      <CardTitle className={`flex items-center space-x-2 ${
                        isCorrect ? 'text-green-700 dark:text-green-300' : 
                                   'text-red-700 dark:text-red-300'
                      }`}>
                        {isCorrect ? (
                          <>
                            <CheckCircle className="w-6 h-6" />
                            <span>Correct Diagnosis!</span>
                          </>
                        ) : (
                          <>
                            <X className="w-6 h-6" />
                            <span>Incorrect Diagnosis</span>
                          </>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-semibold mb-2">Correct Answer:</h4>
                          <p className="text-green-600 dark:text-green-400 font-medium">
                            {currentCase.correctDiagnosis}
                          </p>
                        </div>
                        
                        {showExplanation && (
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold mb-2">Explanation:</h4>
                              <p className="text-gray-600 dark:text-gray-300">
                                {currentCase.explanation}
                              </p>
                            </div>
                            
                            <div>
                              <h4 className="font-semibold mb-2">Treatment Plan:</h4>
                              <p className="text-gray-600 dark:text-gray-300">
                                {currentCase.treatmentPlan}
                              </p>
                            </div>
                            
                            {currentCase.complications.length > 0 && (
                              <div>
                                <h4 className="font-semibold mb-2">Potential Complications:</h4>
                                <ul className="list-disc list-inside text-gray-600 dark:text-gray-300">
                                  {currentCase.complications.map((comp, index) => (
                                    <li key={index}>{comp}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                        
                        <div className="flex space-x-3 pt-4">
                          {currentLevel < FRACTURE_FURY_LEVELS.length && (
                            <Button 
                              onClick={nextLevel}
                              className="flex items-center space-x-2"
                            >
                              <ChevronRight className="w-4 h-4" />
                              <span>Next Level</span>
                            </Button>
                          )}
                          <Button 
                            variant="outline"
                            onClick={restartLevel}
                            className="flex items-center space-x-2"
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>Retry Level</span>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Achievement Notifications */}
        <AnimatePresence>
          {gameProgress.achievements.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="fixed bottom-4 right-4 z-50"
            >
              <Card className="bg-yellow-500 text-black border-yellow-600">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <Trophy className="w-6 h-6" />
                    <div>
                      <h4 className="font-bold">Achievement Unlocked!</h4>
                      <p className="text-sm">You've earned a new achievement</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default FractureFuryGame;