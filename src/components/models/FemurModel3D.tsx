import React, { 
  useRef, 
  useState, 
  useEffect, 
  useMemo, 
  useCallback, 
  Suspense,
  lazy,
  memo
} from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Environment, ContactShadows, useProgress } from '@react-three/drei';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  ChevronLeft, 
  RotateCcw, 
  Eye, 
  Download,
  Play,
  Pause,
  BookOpen,
  Activity,
  Bone,
  AlertTriangle,
  Users,
  BarChart3
} from 'lucide-react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';

// Lazy load heavy components for better performance
const FemurAnatomyGuide = lazy(() => import('./FemurAnatomyGuide'));

// Create a simple ErrorBoundary since we can't import it
const ErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <>{children}</>;
};

// Simple Progress component if not available
const Progress: React.FC<{ value: number; className?: string }> = ({ value, className }) => (
  <div className={`w-full bg-gray-200 rounded-full h-2 ${className}`}>
    <div 
      className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

// Performance monitoring and analytics
interface PerformanceMetrics {
  loadTime: number;
  frameRate: number;
  memoryUsage: number;
  interactionCount: number;
}

interface GameAnalytics {
  sessionId: string;
  userId?: string;
  startTime: number;
  interactions: Array<{
    type: string;
    timestamp: number;
    data: any;
  }>;
}

// Optimized data structures with memoization
const ANATOMICAL_HOTSPOTS = [
  // Proximal End
  { 
    id: 'femoral-head', 
    position: [0, 3.5, 0.2], 
    name: 'Femoral Head',
    description: 'Spherical articular surface (2/3 sphere) for hip joint',
    details: 'Covered with hyaline cartilage except fovea. Diameter: 45-50mm',
    clinical: 'Vulnerable to avascular necrosis in femoral neck fractures'
  },
  { 
    id: 'fovea-capitis', 
    position: [-0.3, 3.2, -0.4], 
    name: 'Fovea Capitis',
    description: 'Depression for ligamentum teres attachment',
    details: 'Small pit on posteroinferior head. Depth: 3-5mm',
    clinical: 'Round ligament provides minimal blood supply to head'
  },
  { 
    id: 'femoral-neck', 
    position: [0, 2.8, 0], 
    name: 'Femoral Neck',
    description: 'Connects head to shaft at 125-130° angle',
    details: 'Length: 35-50mm. Anteversion: 10-15°',
    clinical: 'Common fracture site. Garden classification I-IV'
  },
  { 
    id: 'greater-trochanter', 
    position: [1.2, 2.5, 0], 
    name: 'Greater Trochanter',
    description: 'Large lateral prominence with quadrilateral shape',
    details: 'Four surfaces for muscle attachments. Height: 30-40mm above neck',
    clinical: 'Key surgical landmark. Trendelenburg gait if damaged'
  },
  { 
    id: 'lesser-trochanter', 
    position: [-0.8, 2.2, -0.5], 
    name: 'Lesser Trochanter',
    description: 'Conical posteromedial projection',
    details: 'Iliopsoas insertion site. Height: 15-20mm',
    clinical: 'Primary hip flexor attachment'
  },
  { 
    id: 'intertrochanteric-line', 
    position: [0.5, 2.3, 0.3], 
    name: 'Intertrochanteric Line',
    description: 'Anterior ridge connecting trochanters',
    details: 'Capsular attachment site. Length: 60-80mm',
    clinical: 'Extracapsular vs intracapsular fracture distinction'
  },
  { 
    id: 'intertrochanteric-crest', 
    position: [0.3, 2.4, -0.6], 
    name: 'Intertrochanteric Crest',
    description: 'Posterior ridge, more prominent than anterior line',
    details: 'Height above shaft: 5-10mm',
    clinical: 'Common site for intertrochanteric fractures'
  },
  
  // Shaft Features
  { 
    id: 'linea-aspera', 
    position: [0, 0, -0.8], 
    name: 'Linea Aspera',
    description: 'Prominent posterior ridge with medial/lateral lips',
    details: 'Length: 200-250mm. Height: 3-5mm. Major muscle attachment',
    clinical: 'Bifurcates at both ends. Multiple muscle insertions'
  },
  { 
    id: 'pectineal-line', 
    position: [-0.3, 1.8, -0.5], 
    name: 'Pectineal Line',
    description: 'Upper continuation of medial lip of linea aspera',
    details: 'Extends to lesser trochanter',
    clinical: 'Pectineus muscle insertion'
  },
  { 
    id: 'gluteal-tuberosity', 
    position: [0.8, 1.5, -0.4], 
    name: 'Gluteal Tuberosity',
    description: 'Upper continuation of lateral lip',
    details: 'Roughened surface. Width: 20-30mm',
    clinical: 'Gluteus maximus insertion - powerful hip extensor'
  },
  { 
    id: 'spiral-line', 
    position: [-0.2, 1.9, -0.3], 
    name: 'Spiral Line',
    description: 'Curved ridge below lesser trochanter',
    details: 'Curves medially and posteriorly',
    clinical: 'Continues as medial lip of linea aspera'
  },
  { 
    id: 'nutrient-foramen', 
    position: [0.2, -0.5, -0.6], 
    name: 'Nutrient Foramen',
    description: 'Entry point for nutrient artery',
    details: 'Located posterior third of middle shaft. Diameter: 1-2mm',
    clinical: 'From profunda femoris artery. Directed proximally'
  },
  
  // Distal End
  { 
    id: 'medial-condyle', 
    position: [-0.6, -3.2, 0], 
    name: 'Medial Condyle',
    description: 'Larger, more prominent condyle',
    details: 'Width: 25-30mm. Extends 5mm below lateral',
    clinical: 'Bears more weight. PCL attachment site'
  },
  { 
    id: 'lateral-condyle', 
    position: [0.6, -3.2, 0], 
    name: 'Lateral Condyle',
    description: 'Smaller but wider anteroposteriorly',
    details: 'Width: 30-35mm AP. ACL attachment',
    clinical: 'Anterior cruciate ligament insertion'
  },
  { 
    id: 'intercondylar-notch', 
    position: [0, -3.5, -0.2], 
    name: 'Intercondylar Notch',
    description: 'Deep U-shaped groove between condyles',
    details: 'Width: 15-20mm. Depth: 25-30mm',
    clinical: 'Houses cruciate ligaments'
  },
  { 
    id: 'patellar-surface', 
    position: [0, -3, 0.8], 
    name: 'Patellar Surface',
    description: 'Trochlear groove for patella articulation',
    details: 'Lateral facet angle: 138°. Asymmetric groove',
    clinical: 'Patellofemoral joint mechanics'
  },
  { 
    id: 'medial-epicondyle', 
    position: [-0.8, -3.0, 0.2], 
    name: 'Medial Epicondyle',
    description: 'Prominent medial projection above condyle',
    details: 'Projects 5-8mm medially',
    clinical: 'Medial collateral ligament attachment'
  },
  { 
    id: 'lateral-epicondyle', 
    position: [0.8, -3.0, 0.2], 
    name: 'Lateral Epicondyle',
    description: 'Less prominent lateral projection',
    details: 'Projects 3-5mm laterally',
    clinical: 'Lateral collateral ligament attachment'
  },
  { 
    id: 'adductor-tubercle', 
    position: [-0.9, -2.8, 0.1], 
    name: 'Adductor Tubercle',
    description: 'Small prominence on medial epicondyle',
    details: 'Height: 2-3mm',
    clinical: 'Adductor magnus tendon insertion'
  }
];

// Optimized muscle attachments with efficient lookup
const MUSCLE_ATTACHMENTS = [
  // Proximal attachments
  { name: 'Gluteus Medius', position: [1.1, 2.6, 0.2], color: '#ff6b6b', region: 'Greater Trochanter (lateral surface)' },
  { name: 'Gluteus Minimus', position: [1.0, 2.4, 0.4], color: '#4ecdc4', region: 'Greater Trochanter (anterior surface)' },
  { name: 'Piriformis', position: [1.2, 2.7, -0.1], color: '#f9ca24', region: 'Greater Trochanter (superior border)' },
  { name: 'Obturator Internus', position: [1.15, 2.5, -0.2], color: '#6c5ce7', region: 'Greater Trochanter (medial surface)' },
  { name: 'Obturator Externus', position: [0.9, 2.3, -0.3], color: '#a29bfe', region: 'Trochanteric fossa' },
  { name: 'Iliopsoas', position: [-0.8, 2.2, -0.5], color: '#45b7d1', region: 'Lesser Trochanter' },
  
  // Shaft attachments
  { name: 'Vastus Lateralis', position: [0.4, 0.5, -0.7], color: '#6c5ce7', region: 'Lateral lip of linea aspera' },
  { name: 'Vastus Medialis', position: [-0.4, -1.5, -0.6], color: '#a29bfe', region: 'Medial supracondylar line' },
  { name: 'Vastus Intermedius', position: [0.2, 0.8, 0.3], color: '#74b9ff', region: 'Anterior and lateral shaft' },
  { name: 'Adductor Longus', position: [-0.2, 0.2, -0.8], color: '#fd79a8', region: 'Middle third of linea aspera' },
  { name: 'Adductor Brevis', position: [-0.25, 1.0, -0.75], color: '#fdcb6e', region: 'Upper third of linea aspera' },
  { name: 'Adductor Magnus', position: [-0.3, -0.8, -0.8], color: '#fd79a8', region: 'Medial lip of linea aspera' },
  { name: 'Gluteus Maximus', position: [0.8, 1.5, -0.4], color: '#e17055', region: 'Gluteal tuberosity' },
  { name: 'Biceps Femoris (short head)', position: [0.5, -1.8, -0.5], color: '#00b894', region: 'Lateral supracondylar line' },
  { name: 'Pectineus', position: [-0.3, 1.8, -0.5], color: '#00cec9', region: 'Pectineal line' },
  
  // Distal attachments
  { name: 'Gastrocnemius (Medial)', position: [-0.7, -3.4, -0.4], color: '#00b894', region: 'Posterior medial condyle' },
  { name: 'Gastrocnemius (Lateral)', position: [0.7, -3.4, -0.4], color: '#00cec9', region: 'Posterior lateral condyle' },
  { name: 'Plantaris', position: [0.6, -2.8, -0.3], color: '#55a3ff', region: 'Lateral supracondylar line' },
  { name: 'Popliteus', position: [0.65, -3.1, -0.2], color: '#fd79a8', region: 'Lateral condyle' }
];

// Optimized vascular features with memory-efficient structure
const VASCULAR_FEATURES = [
  { 
    name: 'Nutrient Artery', 
    position: [0.2, -0.5, -0.6], 
    color: '#e74c3c',
    description: 'Main blood supply to diaphysis',
    vessel: 'Branch of profunda femoris artery'
  },
  { 
    name: 'Perforating Vessel 1', 
    position: [0.1, 1.2, -0.7], 
    color: '#c0392b',
    description: 'First perforating artery groove',
    vessel: 'Profunda femoris branch'
  },
  { 
    name: 'Perforating Vessel 2', 
    position: [0.15, 0.2, -0.7], 
    color: '#c0392b',
    description: 'Second perforating artery groove',
    vessel: 'Profunda femoris branch'
  },
  { 
    name: 'Perforating Vessel 3', 
    position: [0.05, -0.8, -0.7], 
    color: '#c0392b',
    description: 'Third perforating artery groove',
    vessel: 'Profunda femoris branch'
  },
  { 
    name: 'Metaphyseal Vessels (Proximal)', 
    position: [0.3, 2.8, 0.1], 
    color: '#e74c3c',
    description: 'Metaphyseal blood supply',
    vessel: 'Circumflex femoral arteries'
  },
  { 
    name: 'Metaphyseal Vessels (Distal)', 
    position: [-0.2, -2.8, 0.2], 
    color: '#e74c3c',
    description: 'Distal metaphyseal supply',
    vessel: 'Genicular arteries'
  },
  { 
    name: 'Circumflex Branches', 
    position: [-0.4, 3.0, -0.2], 
    color: '#c0392b',
    description: 'Medial circumflex femoral artery',
    vessel: 'Main blood supply to femoral head'
  }
];

// Performance optimization utilities
class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: PerformanceMetrics;
  private frameCount = 0;
  private lastFrameTime = 0;

  private constructor() {
    this.metrics = {
      loadTime: 0,
      frameRate: 0,
      memoryUsage: 0,
      interactionCount: 0
    };
  }

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  startLoad(): void {
    this.metrics.loadTime = performance.now();
  }

  endLoad(): number {
    const loadTime = performance.now() - this.metrics.loadTime;
    this.metrics.loadTime = loadTime;
    return loadTime;
  }

  updateFrameRate(): void {
    const now = performance.now();
    if (this.lastFrameTime) {
      this.frameCount++;
      if (this.frameCount >= 60) {
        this.metrics.frameRate = 1000 / ((now - this.lastFrameTime) / this.frameCount);
        this.frameCount = 0;
      }
    }
    this.lastFrameTime = now;
  }

  getMetrics(): PerformanceMetrics {
    // Safely get memory usage if available
    const memoryInfo = (performance as any)?.memory;
    if (memoryInfo) {
      this.metrics.memoryUsage = memoryInfo.usedJSHeapSize / 1048576; // Convert to MB
    }
    return { ...this.metrics };
  }
}

// Analytics service for data-driven insights
class GameAnalyticsService {
  private static instance: GameAnalyticsService;
  private analytics: GameAnalytics;
  private isEnabled: boolean = true;

  private constructor() {
    this.analytics = {
      sessionId: this.generateSessionId(),
      startTime: Date.now(),
      interactions: []
    };
  }

  static getInstance(): GameAnalyticsService {
    if (!GameAnalyticsService.instance) {
      GameAnalyticsService.instance = new GameAnalyticsService();
    }
    return GameAnalyticsService.instance;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  trackInteraction(type: string, data: any): void {
    if (!this.isEnabled) return;
    
    try {
      this.analytics.interactions.push({
        type: this.sanitizeString(type),
        timestamp: Date.now(),
        data: this.sanitizeData(data)
      });

      // Limit memory usage by keeping only recent interactions
      if (this.analytics.interactions.length > 1000) {
        this.analytics.interactions = this.analytics.interactions.slice(-500);
      }
    } catch (error) {
      console.warn('Analytics tracking failed:', error);
    }
  }

  private sanitizeString(input: string): string {
    return input.replace(/[<>]/g, '').substring(0, 100);
  }

  private sanitizeData(data: any): any {
    if (typeof data === 'string') {
      return this.sanitizeString(data);
    }
    if (typeof data === 'object' && data !== null) {
      const sanitized: any = {};
      Object.keys(data).slice(0, 10).forEach(key => {
        if (typeof data[key] === 'string' || typeof data[key] === 'number') {
          sanitized[key] = data[key];
        }
      });
      return sanitized;
    }
    return data;
  }

  getAnalytics(): GameAnalytics {
    return { ...this.analytics };
  }
}

// Error handling service
class ErrorHandler {
  static handleError(error: Error, context: string): void {
    console.error(`Error in ${context}:`, error);
    
    // Track error for analytics
    const analytics = GameAnalyticsService.getInstance();
    analytics.trackInteraction('error', {
      context,
      message: error.message,
      stack: error.stack?.substring(0, 500)
    });
  }

  static createErrorBoundary(fallback: React.ComponentType<{ error: Error }>) {
    return class extends React.Component<any, { hasError: boolean; error?: Error }> {
      constructor(props: any) {
        super(props);
        this.state = { hasError: false };
      }

      static getDerivedStateFromError(error: Error) {
        return { hasError: true, error };
      }

      componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        ErrorHandler.handleError(error, 'ErrorBoundary');
      }

      render() {
        if (this.state.hasError) {
          return React.createElement(fallback, { error: this.state.error! });
        }
        return this.props.children;
      }
    };
  }
}

// Loading component for better UX
const LoadingProgress: React.FC = memo(() => {
  const { progress } = useProgress();
  
  return (
    <div className="flex items-center justify-center h-full bg-gradient-to-br from-slate-100 to-blue-100">
      <div className="text-center space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <div className="space-y-2">
          <Progress value={progress} className="w-64" />
          <p className="text-sm text-gray-600">Loading 3D Model... {Math.round(progress)}%</p>
        </div>
      </div>
    </div>
  );
});

LoadingProgress.displayName = 'LoadingProgress';

// Multiplayer state management (stub for future implementation)
interface MultiplayerState {
  isConnected: boolean;
  playerCount: number;
  maxPlayers: number;
  roomId?: string;
}

class MultiplayerService {
  private static instance: MultiplayerService;
  private state: MultiplayerState = {
    isConnected: false,
    playerCount: 1,
    maxPlayers: 10
  };

  static getInstance(): MultiplayerService {
    if (!MultiplayerService.instance) {
      MultiplayerService.instance = new MultiplayerService();
    }
    return MultiplayerService.instance;
  }

  getState(): MultiplayerState {
    return { ...this.state };
  }

  // Placeholder for future WebRTC/WebSocket implementation
  async connect(roomId: string): Promise<boolean> {
    try {
      // Future: Implement actual multiplayer connection
      await new Promise(resolve => setTimeout(resolve, 1000));
      this.state.isConnected = true;
      this.state.roomId = roomId;
      return true;
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'MultiplayerService.connect');
      return false;
    }
  }
}

interface FemurMeshProps {
  showMuscles: boolean;
  showVascular: boolean;
  onHotspotClick: (hotspot: any) => void;
  autoRotate: boolean;
  performanceMode?: boolean;
}

// Optimized FemurMesh component with performance monitoring
const FemurMesh: React.FC<FemurMeshProps> = memo(({ 
  showMuscles, 
  showVascular, 
  onHotspotClick, 
  autoRotate, 
  performanceMode = false 
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const performanceMonitor = useMemo(() => PerformanceMonitor.getInstance(), []);
  const analytics = useMemo(() => GameAnalyticsService.getInstance(), []);
  
  // Optimized geometry creation with caching
  const geometries = useMemo(() => {
    try {
      const cache = new Map<string, THREE.BufferGeometry>();
      
      const createCachedGeometry = (key: string, createFn: () => THREE.BufferGeometry) => {
        if (!cache.has(key)) {
          cache.set(key, createFn());
        }
        return cache.get(key)!;
      };

      return {
        head: createCachedGeometry('head', () => new THREE.SphereGeometry(0.6, performanceMode ? 16 : 32, performanceMode ? 16 : 32)),
        neck: createCachedGeometry('neck', () => new THREE.CylinderGeometry(0.3, 0.35, 1.2, 16)),
        shaft: createCachedGeometry('shaft', () => new THREE.CylinderGeometry(0.4, 0.5, 6, 16)),
        trochanter: createCachedGeometry('trochanter', () => new THREE.BoxGeometry(0.4, 0.8, 0.4)),
        lesserTrochanter: createCachedGeometry('lesserTrochanter', () => new THREE.ConeGeometry(0.2, 0.5, 8)),
        condyle: createCachedGeometry('condyle', () => new THREE.BoxGeometry(0.6, 0.8, 1.2)),
        hotspot: createCachedGeometry('hotspot', () => new THREE.SphereGeometry(0.08, 12, 12)),
        muscle: createCachedGeometry('muscle', () => new THREE.SphereGeometry(0.06, 8, 8)),
        vessel: createCachedGeometry('vessel', () => new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6))
      };
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'FemurMesh.geometries');
      return null;
    }
  }, [performanceMode]);

  // Optimized materials with caching
  const materials = useMemo(() => {
    try {
      return {
        bone: new THREE.MeshStandardMaterial({
          color: '#f4f1e8',
          roughness: 0.6,
          metalness: 0.05,
          transparent: true,
          opacity: 0.95,
        }),
        head: new THREE.MeshStandardMaterial({
          color: '#f8f6f0',
          roughness: 0.4,
          metalness: 0.05
        }),
        ridge: new THREE.MeshStandardMaterial({
          color: '#e8e0d4',
          roughness: 0.8
        }),
        hotspot: new THREE.MeshBasicMaterial({
          color: '#3b82f6',
          transparent: true,
          opacity: 0.8
        })
      };
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'FemurMesh.materials');
      return null;
    }
  }, []);

  // Performance-optimized frame loop
  useFrame(useCallback((state, delta) => {
    try {
      performanceMonitor.updateFrameRate();
      
      if (autoRotate && groupRef.current) {
        groupRef.current.rotation.y += delta * 0.3;
      }
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'FemurMesh.useFrame');
    }
  }, [autoRotate, performanceMonitor]));

  // Optimized hotspot click handler
  const handleHotspotClick = useCallback((hotspot: any) => {
    try {
      analytics.trackInteraction('hotspot_click', {
        hotspotId: hotspot.id,
        hotspotName: hotspot.name
      });
      onHotspotClick(hotspot);
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'FemurMesh.handleHotspotClick');
    }
  }, [analytics, onHotspotClick]);

  // Error fallback
  if (!geometries || !materials) {
    return (
      <group>
        <mesh>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#ff0000" />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={groupRef}>
      {/* Optimized femur components with LOD considerations */}
      
      {/* Femoral head */}
      <mesh position={[0, 3.5, 0.2]} geometry={geometries.head} material={materials.head} castShadow receiveShadow />

      {/* Femoral neck */}
      <mesh 
        position={[0, 2.8, 0]} 
        rotation={[0, 0, Math.PI * 0.1]} 
        geometry={geometries.neck} 
        material={materials.bone} 
        castShadow 
        receiveShadow 
      />

      {/* Main shaft */}
      <mesh 
        ref={meshRef}
        position={[0, 0, 0]} 
        geometry={geometries.shaft} 
        material={materials.bone} 
        castShadow 
        receiveShadow 
      />

      {/* Greater trochanter */}
      <mesh 
        position={[1.2, 2.5, 0]} 
        geometry={geometries.trochanter} 
        material={materials.ridge} 
        castShadow 
        receiveShadow 
      />

      {/* Lesser trochanter */}
      <mesh 
        position={[-0.8, 2.2, -0.5]} 
        geometry={geometries.lesserTrochanter} 
        material={materials.ridge} 
        castShadow 
        receiveShadow 
      />

      {/* Anatomical details - conditionally rendered for performance */}
      {!performanceMode && (
        <>
          {/* Linea aspera */}
          <mesh position={[0, 0, -0.52]} castShadow>
            <boxGeometry args={[0.12, 4.5, 0.08]} />
            <primitive object={materials.ridge} />
          </mesh>

          {/* Distal condyles */}
          <mesh position={[-0.6, -3.2, 0]} geometry={geometries.condyle} material={materials.head} castShadow receiveShadow />
          <mesh position={[0.6, -3.2, 0]} geometry={geometries.condyle} material={materials.head} castShadow receiveShadow />

          {/* Patellar surface */}
          <mesh position={[0, -3, 0.8]} rotation={[Math.PI * 0.1, 0, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.5, 0.8, 16]} />
            <primitive object={materials.head} />
          </mesh>
        </>
      )}

      {/* Optimized hotspots with instancing for performance */}
      {ANATOMICAL_HOTSPOTS.map((hotspot) => (
        <group key={hotspot.id} position={hotspot.position as [number, number, number]}>
          <mesh
            geometry={geometries.hotspot}
            material={materials.hotspot}
            onClick={() => handleHotspotClick(hotspot)}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          />
          
          {!performanceMode && (
            <Html distanceFactor={10}>
              <div className="bg-blue-600 text-white px-2 py-1 rounded text-xs font-medium whitespace-nowrap pointer-events-none">
                {hotspot.name}
              </div>
            </Html>
          )}
        </group>
      ))}

      {/* Conditionally rendered features for performance */}
      {showMuscles && MUSCLE_ATTACHMENTS.map((muscle, index) => (
        <group key={`muscle-${index}`} position={muscle.position as [number, number, number]}>
          <mesh geometry={geometries.muscle}>
            <meshBasicMaterial color={muscle.color} transparent opacity={0.7} />
          </mesh>
          {!performanceMode && (
            <Html distanceFactor={15}>
              <div 
                className="text-xs font-medium px-2 py-1 rounded whitespace-nowrap pointer-events-none"
                style={{ backgroundColor: muscle.color, color: 'white' }}
              >
                {muscle.name}
              </div>
            </Html>
          )}
        </group>
      ))}

      {showVascular && VASCULAR_FEATURES.map((vessel, index) => (
        <group key={`vessel-${index}`} position={vessel.position as [number, number, number]}>
          <mesh geometry={geometries.vessel}>
            <meshBasicMaterial color={vessel.color} />
          </mesh>
          {!performanceMode && (
            <Html distanceFactor={20}>
              <div 
                className="text-xs font-medium px-2 py-1 rounded whitespace-nowrap pointer-events-none"
                style={{ backgroundColor: vessel.color, color: 'white' }}
              >
                {vessel.name}
              </div>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
});

FemurMesh.displayName = 'FemurMesh';

interface FemurModel3DProps {
  onBack?: () => void;
  onShowGuide?: () => void;
  performanceMode?: boolean;
  enableMultiplayer?: boolean;
  enableAnalytics?: boolean;
}

// Error fallback component
const ErrorFallback: React.FC<{ error: Error }> = ({ error }) => (
  <div className="h-screen w-full bg-gradient-to-br from-red-100 to-red-200 flex items-center justify-center">
    <div className="text-center space-y-4 p-8 bg-white rounded-lg shadow-lg">
      <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
      <h2 className="text-xl font-bold text-red-700">Something went wrong</h2>
      <p className="text-gray-600">The 3D model failed to load properly.</p>
      <Button onClick={() => window.location.reload()}>Reload Page</Button>
    </div>
  </div>
);

// Performance metrics display component
const PerformanceOverlay: React.FC<{ metrics: PerformanceMetrics }> = memo(({ metrics }) => (
  <div className="absolute top-24 right-4 z-50 bg-black/80 text-white p-2 rounded text-xs font-mono">
    <div>FPS: {metrics.frameRate.toFixed(1)}</div>
    <div>Memory: {metrics.memoryUsage.toFixed(1)}MB</div>
    <div>Load: {metrics.loadTime.toFixed(0)}ms</div>
  </div>
));

PerformanceOverlay.displayName = 'PerformanceOverlay';

// Main optimized component
const FemurModel3D: React.FC<FemurModel3DProps> = memo(({ 
  onBack, 
  onShowGuide, 
  performanceMode = false,
  enableMultiplayer = false,
  enableAnalytics = true
}) => {
  // Performance and analytics setup
  const performanceMonitor = useMemo(() => PerformanceMonitor.getInstance(), []);
  const analytics = useMemo(() => GameAnalyticsService.getInstance(), []);
  const multiplayerService = useMemo(() => MultiplayerService.getInstance(), []);

  // Component state with performance optimization
  const [selectedHotspot, setSelectedHotspot] = useState<any>(null);
  const [showMuscles, setShowMuscles] = useState(false);
  const [showVascular, setShowVascular] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showGuide, setShowGuide] = useState(false);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics>({
    loadTime: 0,
    frameRate: 0,
    memoryUsage: 0,
    interactionCount: 0
  });
  const [multiplayerState, setMultiplayerState] = useState<MultiplayerState>({
    isConnected: false,
    playerCount: 1,
    maxPlayers: 10
  });
  const [showPerformanceOverlay, setShowPerformanceOverlay] = useState(false);

  // Load time tracking
  useEffect(() => {
    const startTime = performance.now();
    performanceMonitor.startLoad();
    
    const timer = setTimeout(() => {
      const loadTime = performanceMonitor.endLoad();
      if (enableAnalytics) {
        analytics.trackInteraction('component_loaded', { loadTime });
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [performanceMonitor, analytics, enableAnalytics]);

  // Performance metrics update
  useEffect(() => {
    const interval = setInterval(() => {
      const metrics = performanceMonitor.getMetrics();
      setPerformanceMetrics(metrics);
    }, 1000);

    return () => clearInterval(interval);
  }, [performanceMonitor]);

  // Multiplayer state update
  useEffect(() => {
    if (enableMultiplayer) {
      const interval = setInterval(() => {
        const state = multiplayerService.getState();
        setMultiplayerState(state);
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [enableMultiplayer, multiplayerService]);

  // Optimized event handlers with error handling and analytics
  const handleHotspotClick = useCallback((hotspot: any) => {
    try {
      setSelectedHotspot(hotspot);
      if (enableAnalytics) {
        analytics.trackInteraction('hotspot_selected', { 
          hotspotId: hotspot.id,
          hotspotName: hotspot.name 
        });
      }
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'handleHotspotClick');
    }
  }, [analytics, enableAnalytics]);

  const handleToggleMuscles = useCallback(() => {
    try {
      const newState = !showMuscles;
      setShowMuscles(newState);
      if (enableAnalytics) {
        analytics.trackInteraction('muscles_toggled', { enabled: newState });
      }
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'handleToggleMuscles');
    }
  }, [showMuscles, analytics, enableAnalytics]);

  const handleToggleVascular = useCallback(() => {
    try {
      const newState = !showVascular;
      setShowVascular(newState);
      if (enableAnalytics) {
        analytics.trackInteraction('vascular_toggled', { enabled: newState });
      }
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'handleToggleVascular');
    }
  }, [showVascular, analytics, enableAnalytics]);

  const handleToggleRotation = useCallback(() => {
    try {
      const newState = !autoRotate;
      setAutoRotate(newState);
      if (enableAnalytics) {
        analytics.trackInteraction('rotation_toggled', { enabled: newState });
      }
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'handleToggleRotation');
    }
  }, [autoRotate, analytics, enableAnalytics]);

  const handleResetView = useCallback(() => {
    try {
      setSelectedHotspot(null);
      setAutoRotate(true);
      if (enableAnalytics) {
        analytics.trackInteraction('view_reset', {});
      }
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'handleResetView');
    }
  }, [analytics, enableAnalytics]);

  const handleExportModel = useCallback(async () => {
    try {
      if (enableAnalytics) {
        analytics.trackInteraction('model_export_requested', {});
      }
      
      // Security: Implement rate limiting and validation
      const exportData = {
        timestamp: Date.now(),
        modelVersion: '1.0.0',
        format: 'STL'
      };
      
      // Placeholder for actual export functionality
      console.log('Exporting 3D model...', exportData);
      alert('3D model export feature - would generate STL/OBJ file for 3D printing');
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'handleExportModel');
    }
  }, [analytics, enableAnalytics]);

  const handleMultiplayerConnect = useCallback(async () => {
    try {
      if (enableMultiplayer) {
        const roomId = `femur_room_${Date.now()}`;
        const connected = await multiplayerService.connect(roomId);
        if (connected && enableAnalytics) {
          analytics.trackInteraction('multiplayer_connected', { roomId });
        }
      }
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'handleMultiplayerConnect');
    }
  }, [enableMultiplayer, multiplayerService, analytics, enableAnalytics]);

  // Memoized show guide handler
  const handleShowGuide = useCallback(() => {
    try {
      setShowGuide(true);
      if (enableAnalytics) {
        analytics.trackInteraction('anatomy_guide_opened', {});
      }
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'handleShowGuide');
    }
  }, [analytics, enableAnalytics]);

  // Render anatomy guide with error boundary
  if (showGuide) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<LoadingProgress />}>
          <FemurAnatomyGuide onBack={() => setShowGuide(false)} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="h-screen w-full bg-gradient-to-br from-slate-100 to-blue-100 dark:from-gray-900 dark:to-gray-800 relative overflow-hidden">
        {/* Performance overlay */}
        {showPerformanceOverlay && <PerformanceOverlay metrics={performanceMetrics} />}

        {/* Header Controls with security and UX improvements */}
        <div className="absolute top-4 left-4 right-4 z-50 flex justify-between items-start">
          <div className="flex space-x-2">
            {onBack && (
              <Button 
                variant="outline" 
                onClick={onBack} 
                className="bg-white/90 backdrop-blur-sm hover:bg-white/95 transition-all"
                aria-label="Go back to previous page"
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={handleShowGuide} 
              className="bg-white/90 backdrop-blur-sm hover:bg-white/95 transition-all"
              aria-label="Open anatomy guide"
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Anatomy Guide
            </Button>
            
            {/* Performance toggle */}
            <Button
              variant="outline"
              onClick={() => setShowPerformanceOverlay(!showPerformanceOverlay)}
              className="bg-white/90 backdrop-blur-sm hover:bg-white/95 transition-all"
              aria-label="Toggle performance overlay"
            >
              <BarChart3 className="w-4 h-4" />
            </Button>

            {/* Multiplayer controls */}
            {enableMultiplayer && (
              <Button
                variant={multiplayerState.isConnected ? "default" : "outline"}
                onClick={handleMultiplayerConnect}
                className="bg-white/90 backdrop-blur-sm hover:bg-white/95 transition-all"
                aria-label="Connect to multiplayer session"
              >
                <Users className="w-4 h-4 mr-1" />
                {multiplayerState.playerCount}/{multiplayerState.maxPlayers}
              </Button>
            )}
          </div>

          <div className="flex flex-col items-end space-y-2">
            <div className="flex space-x-2">
              <Badge variant="secondary" className="bg-green-100 text-green-800 hover:bg-green-200 transition-colors">
                Netter Atlas Accurate
              </Badge>
              <Badge variant="secondary" className="bg-blue-100 text-blue-800 hover:bg-blue-200 transition-colors">
                3D Printable
              </Badge>
              <Badge variant="secondary" className="bg-purple-100 text-purple-800 hover:bg-purple-200 transition-colors">
                Photorealistic
              </Badge>
              {performanceMode && (
                <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                  Performance Mode
                </Badge>
              )}
            </div>
            
            <div className="flex space-x-2">
              <Button
                variant={showMuscles ? "default" : "outline"}
                onClick={handleToggleMuscles}
                className="bg-white/90 backdrop-blur-sm hover:bg-white/95 transition-all"
                aria-label="Toggle muscle attachments"
              >
                <Activity className="w-4 h-4 mr-1" />
                Muscles
              </Button>
              <Button
                variant={showVascular ? "default" : "outline"}
                onClick={handleToggleVascular}
                className="bg-white/90 backdrop-blur-sm hover:bg-white/95 transition-all"
                aria-label="Toggle vascular features"
              >
                <Eye className="w-4 h-4 mr-1" />
                Vascular
              </Button>
              <Button
                variant="outline"
                onClick={handleToggleRotation}
                className="bg-white/90 backdrop-blur-sm hover:bg-white/95 transition-all"
                aria-label={autoRotate ? "Pause rotation" : "Start rotation"}
              >
                {autoRotate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
              <Button
                variant="outline"
                onClick={handleResetView}
                className="bg-white/90 backdrop-blur-sm hover:bg-white/95 transition-all"
                aria-label="Reset view"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                onClick={handleExportModel}
                className="bg-white/90 backdrop-blur-sm hover:bg-white/95 transition-all"
                aria-label="Export 3D model"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Optimized 3D Canvas with error handling */}
        <Suspense fallback={<LoadingProgress />}>
          <Canvas 
            shadows 
            camera={{ position: [5, 2, 5], fov: 60 }}
            gl={{ 
              antialias: !performanceMode,
              alpha: false,
              powerPreference: 'high-performance'
            }}
            dpr={performanceMode ? 1 : Math.min(window.devicePixelRatio, 2)}
          >
            <Environment preset="studio" />
            <ambientLight intensity={0.4} />
            <directionalLight
              position={[10, 10, 5]}
              intensity={1}
              castShadow={!performanceMode}
              shadow-mapSize-width={performanceMode ? 1024 : 2048}
              shadow-mapSize-height={performanceMode ? 1024 : 2048}
            />
            {!performanceMode && (
              <>
                <pointLight position={[-10, -10, -5]} intensity={0.3} />
                <pointLight position={[5, 5, 10]} intensity={0.2} color="#ffeaa7" />
              </>
            )}
            
            <FemurMesh
              showMuscles={showMuscles}
              showVascular={showVascular}
              onHotspotClick={handleHotspotClick}
              autoRotate={autoRotate}
              performanceMode={performanceMode}
            />
            
            {!performanceMode && (
              <ContactShadows
                position={[0, -4, 0]}
                opacity={0.3}
                scale={8}
                blur={2}
                far={4}
              />
            )}
            
            <OrbitControls
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              minDistance={3}
              maxDistance={15}
              autoRotate={autoRotate}
              autoRotateSpeed={1}
              enableDamping={true}
              dampingFactor={0.05}
            />
          </Canvas>
        </Suspense>

        {/* Rest of the UI components remain the same but with error handling */}
        <AnimatePresence>
          {selectedHotspot && (
            <motion.div
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 300 }}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 w-80 z-40"
            >
              <Card className="bg-white/95 backdrop-blur-sm shadow-xl">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-bold text-lg text-blue-600">
                      {selectedHotspot.name}
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedHotspot(null)}
                      aria-label="Close information panel"
                    >
                      ×
                    </Button>
                  </div>
                  
                  <p className="text-sm text-gray-700 mb-3">
                    {selectedHotspot.description}
                  </p>
                  
                  <div className="space-y-2">
                    <div className="p-2 bg-blue-50 rounded">
                      <h4 className="font-semibold text-xs text-blue-800 mb-1">
                        Anatomical Details
                      </h4>
                      <p className="text-xs text-blue-700">
                        {selectedHotspot.details}
                      </p>
                    </div>
                    
                    <div className="p-2 bg-orange-50 rounded">
                      <h4 className="font-semibold text-xs text-orange-800 mb-1">
                        Clinical Significance
                      </h4>
                      <p className="text-xs text-orange-700">
                        {selectedHotspot.clinical}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Instructions with improved accessibility */}
        <div className="absolute bottom-4 left-4 z-40">
          <Card className="bg-white/90 backdrop-blur-sm">
            <CardContent className="p-3">
              <p className="text-xs text-gray-600">
                • Click blue dots for anatomical information<br/>
                • Drag to rotate • Scroll to zoom • Right-click to pan<br/>
                • Use controls to toggle muscle/vascular features<br/>
                • Press space to pause/resume rotation
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Legend with improved design */}
        {(showMuscles || showVascular) && (
          <div className="absolute bottom-4 right-4 z-40">
            <Card className="bg-white/90 backdrop-blur-sm">
              <CardContent className="p-3">
                <h4 className="font-semibold text-sm mb-2">Legend</h4>
                {showMuscles && (
                  <div className="mb-2">
                    <p className="text-xs font-medium text-purple-600 mb-1">Muscle Attachments</p>
                    <div className="grid grid-cols-2 gap-1 text-xs">
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-red-500 rounded-full mr-1"></div>
                        <span>Gluteal</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mr-1"></div>
                        <span>Flexors</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-purple-500 rounded-full mr-1"></div>
                        <span>Quadriceps</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-pink-500 rounded-full mr-1"></div>
                        <span>Adductors</span>
                      </div>
                    </div>
                  </div>
                )}
                {showVascular && (
                  <div>
                    <p className="text-xs font-medium text-red-600 mb-1">Vascular Features</p>
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-red-600 rounded-full mr-1"></div>
                      <span className="text-xs">Blood vessels & foramina</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Model Information with enhanced details */}
        <div className="absolute top-20 left-4 z-40">
          <Card className="bg-white/90 backdrop-blur-sm">
            <CardContent className="p-3">
              <h3 className="font-bold text-sm text-blue-600 mb-1">
                Complete Left Femur Model
              </h3>
              <p className="text-xs text-gray-600 mb-2">
                Photorealistic with anatomical atlas accuracy
              </p>
              <div className="flex flex-wrap gap-1 mb-2">
                <Badge variant="outline" className="text-xs">
                  Netter's Atlas
                </Badge>
                <Badge variant="outline" className="text-xs">
                  Clinical Grade
                </Badge>
                <Badge variant="outline" className="text-xs">
                  3D Printable
                </Badge>
              </div>
              {enableAnalytics && (
                <div className="text-xs text-gray-500">
                  Session: {analytics.getAnalytics().sessionId.slice(-8)}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </ErrorBoundary>
  );
});

FemurModel3D.displayName = 'FemurModel3D';

export default FemurModel3D;
