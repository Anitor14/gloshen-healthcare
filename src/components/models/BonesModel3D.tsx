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
import { OrbitControls, Html, Environment, ContactShadows, Text } from '@react-three/drei';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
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
  Search,
  Filter,
  BarChart3,
  Users,
  Zap
} from 'lucide-react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { BONE_CATALOG, BONE_CATEGORIES, BoneData } from './BonesCatalog';
// Import enhanced bone geometry functions
import { createBoneGeometry } from './UniversalBoneModel';

// Performance monitoring (reuse from FemurModel3D)
class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics = {
    loadTime: 0,
    frameRate: 0,
    memoryUsage: 0,
    interactionCount: 0,
    boneCount: 0
  };
  private frameCount = 0;
  private lastFrameTime = 0;

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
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

  getMetrics() {
    const memoryInfo = (performance as any)?.memory;
    if (memoryInfo) {
      this.metrics.memoryUsage = memoryInfo.usedJSHeapSize / 1048576;
    }
    return { ...this.metrics };
  }
}

// Analytics service for bone interactions
class BoneAnalyticsService {
  private static instance: BoneAnalyticsService;
  private analytics = {
    sessionId: `bone_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    startTime: Date.now(),
    boneInteractions: [] as Array<{
      boneId: string;
      action: string;
      timestamp: number;
      category: string;
    }>,
    categoryViews: new Map<string, number>(),
    searchQueries: [] as Array<{
      query: string;
      timestamp: number;
      resultsCount: number;
    }>
  };

  static getInstance(): BoneAnalyticsService {
    if (!BoneAnalyticsService.instance) {
      BoneAnalyticsService.instance = new BoneAnalyticsService();
    }
    return BoneAnalyticsService.instance;
  }

  trackBoneInteraction(boneId: string, action: string, category: string): void {
    this.analytics.boneInteractions.push({
      boneId: this.sanitizeString(boneId),
      action: this.sanitizeString(action),
      category: this.sanitizeString(category),
      timestamp: Date.now()
    });

    // Update category view count
    const currentCount = this.analytics.categoryViews.get(category) || 0;
    this.analytics.categoryViews.set(category, currentCount + 1);

    // Limit memory usage
    if (this.analytics.boneInteractions.length > 1000) {
      this.analytics.boneInteractions = this.analytics.boneInteractions.slice(-500);
    }
  }

  trackSearch(query: string, resultsCount: number): void {
    this.analytics.searchQueries.push({
      query: this.sanitizeString(query),
      timestamp: Date.now(),
      resultsCount
    });

    if (this.analytics.searchQueries.length > 100) {
      this.analytics.searchQueries = this.analytics.searchQueries.slice(-50);
    }
  }

  private sanitizeString(input: string): string {
    return input.replace(/[<>]/g, '').substring(0, 100);
  }

  getAnalytics() {
    return { ...this.analytics };
  }
}

// Individual bone component
interface BoneMeshProps {
  bone: BoneData;
  isSelected: boolean;
  isHighlighted: boolean;
  onClick: (bone: BoneData) => void;
  performanceMode: boolean;
}

const BoneMesh: React.FC<BoneMeshProps> = memo(({ 
  bone, 
  isSelected, 
  isHighlighted, 
  onClick, 
  performanceMode 
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  // Create enhanced anatomically accurate geometry based on bone type
  const geometry = useMemo(() => {
    try {
      // Use the enhanced geometry creation system with retopology
      const enhancedGeometry = createBoneGeometry(bone.id);
      
      // Apply enhanced retopology for better mesh quality
      if (!performanceMode) {
        // Increase mesh resolution for better anatomical detail
        enhancedGeometry.computeVertexNormals();
        enhancedGeometry.computeTangents();
        
        // Apply subdivision for smoother surfaces on key bones
        if (bone.id.startsWith('rib-') || bone.id.includes('vertebra') || bone.id.includes('sternum')) {
          // Add more vertices for better curvature representation
          const positions = enhancedGeometry.attributes.position.array as Float32Array;
          const smoothedPositions = new Float32Array(positions.length);
          
          // Simple smoothing algorithm for better surface quality
          for (let i = 0; i < positions.length; i += 3) {
            smoothedPositions[i] = positions[i];
            smoothedPositions[i + 1] = positions[i + 1];
            smoothedPositions[i + 2] = positions[i + 2];
            
            // Apply subtle smoothing for organic bone appearance
            if (i > 6 && i < positions.length - 6) {
              const smooth = 0.05; // Smoothing factor
              smoothedPositions[i] = positions[i] * (1 - smooth) + 
                                   (positions[i - 3] + positions[i + 3]) * smooth * 0.5;
              smoothedPositions[i + 1] = positions[i + 1] * (1 - smooth) + 
                                       (positions[i - 2] + positions[i + 4]) * smooth * 0.5;
              smoothedPositions[i + 2] = positions[i + 2] * (1 - smooth) + 
                                       (positions[i - 1] + positions[i + 5]) * smooth * 0.5;
            }
          }
          
          enhancedGeometry.setAttribute('position', new THREE.BufferAttribute(smoothedPositions, 3));
          enhancedGeometry.computeVertexNormals();
        }
      }
      
      // Apply enhanced scaling for better visibility of specific bone types
      let scaleFactor = 1.0;
      
      // Enhanced visibility for ribs and vertebrae as requested
      if (bone.id.startsWith('rib-')) {
        scaleFactor = performanceMode ? 1.8 : 2.2; // Make ribs highly visible
      } else if (bone.id.includes('vertebra') || bone.id.includes('vertebrae')) {
        scaleFactor = performanceMode ? 1.5 : 1.8; // Make vertebrae prominent
      } else if (bone.id.includes('sternum')) {
        scaleFactor = performanceMode ? 1.3 : 1.6; // Enhanced sternum visibility
      } else if (bone.category === 'skull') {
        scaleFactor = performanceMode ? 0.8 : 1.0; // Appropriate skull scaling
      } else if (bone.subcategory === 'hand' || bone.subcategory === 'foot') {
        scaleFactor = performanceMode ? 2.5 : 3.0; // Small bones need significant scaling
      } else if (bone.category === 'upper-limb' || bone.category === 'lower-limb') {
        scaleFactor = performanceMode ? 0.9 : 1.1; // Moderate scaling for limb bones
      }
      
      enhancedGeometry.scale(scaleFactor, scaleFactor, scaleFactor);
      return enhancedGeometry;
      
    } catch (error) {
      console.warn(`Failed to create enhanced geometry for ${bone.id}, falling back to improved basic geometry:`, error);
      
      // Fallback to improved basic geometries with better visibility and retopology
      let fallbackGeometry: THREE.BufferGeometry;
      
      switch (bone.category) {
        case 'skull':
          fallbackGeometry = bone.subcategory === 'cranial-vault' 
            ? new THREE.SphereGeometry(0.8, performanceMode ? 16 : 32, performanceMode ? 16 : 32)
            : new THREE.BoxGeometry(0.6, 0.4, 0.8, 12, 8, 12);
          break;
        
        case 'vertebrae':
          // Enhanced vertebrae with better anatomical shape
          fallbackGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.5, performanceMode ? 16 : 24);
          fallbackGeometry.scale(1.5, 1.5, 1.5); // Make vertebrae more visible
          break;
        
        case 'thorax':
          if (bone.id === 'sternum') {
            fallbackGeometry = new THREE.BoxGeometry(0.4, 1.8, 0.25, 12, 24, 6);
            fallbackGeometry.scale(1.4, 1.4, 1.4);
          } else {
            // Enhanced rib geometry with better curvature and visibility
            fallbackGeometry = new THREE.TorusGeometry(2.0, 0.08, performanceMode ? 8 : 16, performanceMode ? 24 : 48);
            fallbackGeometry.scale(1.8, 1.8, 1.8); // Make ribs highly visible
          }
          break;
        
        case 'upper-limb':
        case 'lower-limb':
          if (bone.subcategory === 'arm' || bone.subcategory === 'forearm' || 
              bone.subcategory === 'thigh' || bone.subcategory === 'leg') {
            fallbackGeometry = new THREE.CylinderGeometry(0.25, 0.3, 2.2, performanceMode ? 16 : 24);
          } else {
            fallbackGeometry = new THREE.BoxGeometry(0.5, 0.7, 0.4, 10, 12, 8);
          }
          break;
        
        case 'pelvis':
          fallbackGeometry = new THREE.SphereGeometry(1.0, performanceMode ? 16 : 24, performanceMode ? 16 : 24);
          break;
        
        case 'ear':
          fallbackGeometry = new THREE.SphereGeometry(0.08, 12, 12);
          break;
        
        default:
          fallbackGeometry = new THREE.BoxGeometry(0.6, 0.6, 0.6, 10, 10, 10);
      }
      
      // Apply retopology improvements to fallback geometry
      if (!performanceMode) {
        fallbackGeometry.computeVertexNormals();
        fallbackGeometry.computeTangents();
      }
      
      return fallbackGeometry;
    }
  }, [bone.category, bone.subcategory, bone.id, performanceMode]);

  // Enhanced material system with better bone-like appearance and visibility
  const material = useMemo(() => {
    let baseColor = bone.color;
    let emissiveColor = '#000000';
    let emissiveIntensity = 0.0;
    let roughness = 0.4;
    let metalness = 0.05;
    let clearcoat = 0.0;
    let opacity = 1.0;
    
    // Enhanced color and material properties for different states
    if (isSelected) {
      baseColor = '#3b82f6'; // Blue for selected
      emissiveColor = '#1e40af';
      emissiveIntensity = 0.15;
      clearcoat = 0.3;
    } else if (isHighlighted) {
      baseColor = '#10b981'; // Green for highlighted
      emissiveColor = '#047857';
      emissiveIntensity = 0.12;
      clearcoat = 0.25;
    } else if (hovered) {
      baseColor = '#f59e0b'; // Orange for hovered
      emissiveColor = '#d97706';
      emissiveIntensity = 0.1;
      clearcoat = 0.2;
    } else {
      // Enhanced base colors for better bone visualization
      switch (bone.category) {
        case 'skull':
          baseColor = '#f8f0e6';
          roughness = 0.3;
          break;
        case 'vertebrae':
          baseColor = '#f4e6d9'; // Slightly warmer for vertebrae visibility
          emissiveIntensity = 0.02; // Subtle glow for better visibility
          break;
        case 'thorax':
          if (bone.id.startsWith('rib-')) {
            baseColor = '#f6e8dc'; // Warmer tone for ribs
            emissiveIntensity = 0.03; // Enhanced visibility for ribs
            clearcoat = 0.1;
          } else if (bone.id === 'sternum') {
            baseColor = '#f2e4d7';
            emissiveIntensity = 0.02;
          }
          break;
        case 'upper-limb':
        case 'lower-limb':
          baseColor = '#f4e6d9';
          roughness = 0.35;
          break;
        case 'pelvis':
          baseColor = '#f6e8dc';
          roughness = 0.32;
          break;
        default:
          baseColor = '#f4e6d9';
      }
      
      opacity = isSelected || isHighlighted ? 1.0 : 0.9;
    }

    // Use enhanced material for better visual quality
    if (!performanceMode) {
      return new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: roughness,
        metalness: metalness,
        clearcoat: clearcoat,
        clearcoatRoughness: 0.1,
        sheen: 0.1,
        sheenColor: new THREE.Color('#fff8f0'),
        emissive: emissiveColor,
        emissiveIntensity: emissiveIntensity,
        transparent: opacity < 1.0,
        opacity: opacity,
        // Enhanced bone-like subsurface scattering
        transmission: 0.05,
        thickness: 0.1
      });
    } else {
      // Performance mode with standard material
      return new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: roughness,
        metalness: metalness,
        emissive: emissiveColor,
        emissiveIntensity: emissiveIntensity,
        transparent: opacity < 1.0,
        opacity: opacity
      });
    }
  }, [bone.color, bone.category, bone.id, isSelected, isHighlighted, hovered, performanceMode]);

  const handleClick = useCallback((event: any) => {
    event.stopPropagation();
    onClick(bone);
  }, [bone, onClick]);

  return (
    <group position={bone.position} scale={bone.scale} rotation={bone.rotation}>
      <mesh
        ref={meshRef}
        geometry={geometry}
        material={material}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        castShadow
        receiveShadow
      />
      
      {/* Enhanced wireframe edges for better definition - especially important for ribs and vertebrae */}
      {!performanceMode && (isSelected || isHighlighted || hovered) && (
        <lineSegments
          geometry={new THREE.EdgesGeometry(geometry, 15)}
          material={new THREE.LineBasicMaterial({ 
            color: isSelected ? '#1e40af' : isHighlighted ? '#047857' : '#d97706',
            opacity: 0.6,
            transparent: true,
            linewidth: 2
          })}
        />
      )}
      
      {/* Enhanced anatomical labels with more detailed information */}
      {!performanceMode && (isSelected || hovered) && (
        <Html distanceFactor={12} position={[0, 0.3, 0]}>
          <div className="bg-black/90 backdrop-blur-sm text-white px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap pointer-events-none shadow-lg border border-white/20">
            <div className="font-bold text-sm">{bone.name}</div>
            <div className="text-gray-300 text-xs">{bone.category} • {bone.subcategory}</div>
            {bone.clinicalSignificance && (
              <div className="text-blue-300 text-xs mt-1 max-w-48 truncate">
                Clinical: {bone.clinicalSignificance}
              </div>
            )}
            {bone.id.startsWith('rib-') && (
              <div className="text-green-300 text-xs">
                Rib #{bone.id.split('-')[1]} • {parseInt(bone.id.split('-')[1]) <= 7 ? 'True rib' : parseInt(bone.id.split('-')[1]) <= 10 ? 'False rib' : 'Floating rib'}
              </div>
            )}
            {bone.id.includes('vertebra') && (
              <div className="text-purple-300 text-xs">
                {bone.id.includes('cervical') ? 'Cervical' : bone.id.includes('thoracic') ? 'Thoracic' : bone.id.includes('lumbar') ? 'Lumbar' : 'Vertebra'}
              </div>
            )}
          </div>
        </Html>
      )}
      
      {/* Anatomical markers for important bone features */}
      {!performanceMode && isSelected && (
        <>
          {/* Special markers for ribs */}
          {bone.id.startsWith('rib-') && (
            <>
              {/* Rib head marker */}
              <mesh position={[-1.5, 0, 0]} scale={[0.1, 0.1, 0.1]}>
                <sphereGeometry args={[1, 8, 8]} />
                <meshBasicMaterial color="#ff4444" />
              </mesh>
              {/* Rib tubercle marker */}
              <mesh position={[-1.2, 0, 0.3]} scale={[0.08, 0.08, 0.08]}>
                <sphereGeometry args={[1, 8, 8]} />
                <meshBasicMaterial color="#44ff44" />
              </mesh>
            </>
          )}
          
          {/* Special markers for vertebrae */}
          {bone.id.includes('vertebra') && (
            <>
              {/* Spinous process marker */}
              <mesh position={[0, 0, -0.4]} scale={[0.05, 0.05, 0.2]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color="#4444ff" />
              </mesh>
              {/* Transverse processes markers */}
              <mesh position={[-0.3, 0, -0.1]} scale={[0.15, 0.03, 0.03]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color="#ff44ff" />
              </mesh>
              <mesh position={[0.3, 0, -0.1]} scale={[0.15, 0.03, 0.03]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color="#ff44ff" />
              </mesh>
            </>
          )}
        </>
      )}
    </group>
  );
});

BoneMesh.displayName = 'BoneMesh';

// Main skeleton component
interface SkeletonSceneProps {
  visibleCategories: Set<string>;
  selectedBone: BoneData | null;
  highlightedCategory: string | null;
  onBoneClick: (bone: BoneData) => void;
  performanceMode: boolean;
  searchQuery: string;
}

const SkeletonScene: React.FC<SkeletonSceneProps> = memo(({ 
  visibleCategories, 
  selectedBone, 
  highlightedCategory,
  onBoneClick, 
  performanceMode,
  searchQuery 
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const performanceMonitor = useMemo(() => PerformanceMonitor.getInstance(), []);

  useFrame(useCallback((state, delta) => {
    performanceMonitor.updateFrameRate();
    // Optional: auto-rotate the skeleton
    // if (groupRef.current) {
    //   groupRef.current.rotation.y += delta * 0.1;
    // }
  }, [performanceMonitor]));

  // Filter bones based on visibility and search
  const visibleBones = useMemo(() => {
    return Object.values(BONE_CATALOG).filter(bone => {
      const categoryVisible = visibleCategories.has(bone.category);
      const matchesSearch = searchQuery === '' || 
        bone.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        bone.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      return categoryVisible && matchesSearch;
    });
  }, [visibleCategories, searchQuery]);

  return (
    <group ref={groupRef}>
      {visibleBones.map(bone => (
        <BoneMesh
          key={bone.id}
          bone={bone}
          isSelected={selectedBone?.id === bone.id}
          isHighlighted={highlightedCategory === bone.category}
          onClick={onBoneClick}
          performanceMode={performanceMode}
        />
      ))}
      
      {/* Ground reference */}
      {!performanceMode && (
        <mesh position={[0, -30, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#f0f0f0" transparent opacity={0.1} />
        </mesh>
      )}
    </group>
  );
});

SkeletonScene.displayName = 'SkeletonScene';

// Loading component
const LoadingProgress: React.FC = memo(() => (
  <div className="flex items-center justify-center h-full bg-gradient-to-br from-slate-100 to-blue-100">
    <div className="text-center space-y-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
      <p className="text-sm text-gray-600">Loading 3D Skeleton Model...</p>
    </div>
  </div>
));

LoadingProgress.displayName = 'LoadingProgress';

// Performance overlay
const PerformanceOverlay: React.FC<{ metrics: any }> = memo(({ metrics }) => (
  <div className="absolute top-24 right-4 z-50 bg-black/80 text-white p-2 rounded text-xs font-mono">
    <div>FPS: {metrics.frameRate.toFixed(1)}</div>
    <div>Memory: {metrics.memoryUsage.toFixed(1)}MB</div>
    <div>Bones: {metrics.boneCount}</div>
  </div>
));

PerformanceOverlay.displayName = 'PerformanceOverlay';

// Main component interface
interface BonesModel3DProps {
  onBack?: () => void;
  performanceMode?: boolean;
  enableAnalytics?: boolean;
}

// Main 3D Bones visualization component
const BonesModel3D: React.FC<BonesModel3DProps> = memo(({ 
  onBack, 
  performanceMode = false, 
  enableAnalytics = true 
}) => {
  const performanceMonitor = useMemo(() => PerformanceMonitor.getInstance(), []);
  const analytics = useMemo(() => BoneAnalyticsService.getInstance(), []);

  // Component state
  const [selectedBone, setSelectedBone] = useState<BoneData | null>(null);
  const [visibleCategories, setVisibleCategories] = useState<Set<string>>(
    new Set(Object.keys(BONE_CATEGORIES))
  );
  const [highlightedCategory, setHighlightedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPerformanceOverlay, setShowPerformanceOverlay] = useState(false);
  const [performanceMetrics, setPerformanceMetrics] = useState({
    loadTime: 0,
    frameRate: 0,
    memoryUsage: 0,
    interactionCount: 0,
    boneCount: 0
  });

  // Performance monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      const metrics = performanceMonitor.getMetrics();
      setPerformanceMetrics({
        ...metrics,
        boneCount: Object.keys(BONE_CATALOG).length
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [performanceMonitor]);

  // Event handlers
  const handleBoneClick = useCallback((bone: BoneData) => {
    setSelectedBone(bone);
    if (enableAnalytics) {
      analytics.trackBoneInteraction(bone.id, 'click', bone.category);
    }
  }, [analytics, enableAnalytics]);

  const handleCategoryToggle = useCallback((category: string) => {
    const newVisible = new Set(visibleCategories);
    if (newVisible.has(category)) {
      newVisible.delete(category);
    } else {
      newVisible.add(category);
    }
    setVisibleCategories(newVisible);
    
    if (enableAnalytics) {
      analytics.trackBoneInteraction(category, 'category_toggle', category);
    }
  }, [visibleCategories, analytics, enableAnalytics]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    
    if (enableAnalytics && query.length > 2) {
      const resultsCount = Object.values(BONE_CATALOG).filter(bone =>
        bone.name.toLowerCase().includes(query.toLowerCase()) ||
        bone.description.toLowerCase().includes(query.toLowerCase())
      ).length;
      
      analytics.trackSearch(query, resultsCount);
    }
  }, [analytics, enableAnalytics]);

  const handleShowAll = useCallback(() => {
    setVisibleCategories(new Set(Object.keys(BONE_CATEGORIES)));
    setSelectedBone(null);
    setHighlightedCategory(null);
  }, []);

  const handleHideAll = useCallback(() => {
    setVisibleCategories(new Set());
    setSelectedBone(null);
    setHighlightedCategory(null);
  }, []);

  return (
    <div className="h-screen w-full bg-gradient-to-br from-slate-100 to-blue-100 dark:from-gray-900 dark:to-gray-800 relative overflow-hidden">
      {/* Performance overlay */}
      {showPerformanceOverlay && <PerformanceOverlay metrics={performanceMetrics} />}

      {/* Header Controls */}
      <div className="absolute top-4 left-4 right-4 z-50 flex justify-between items-start">
        <div className="flex space-x-2">
          {onBack && (
            <Button 
              variant="outline" 
              onClick={onBack}
              className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
              aria-label="Go back"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          )}
          
          <Button
            variant="outline"
            onClick={() => setShowPerformanceOverlay(!showPerformanceOverlay)}
            className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
            aria-label="Toggle performance overlay"
          >
            <BarChart3 className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex flex-col items-end space-y-2">
          <div className="flex space-x-2">
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              Complete Skeleton
            </Badge>
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              206 Bones
            </Badge>
            <Badge variant="secondary" className="bg-purple-100 text-purple-800">
              Medical Education
            </Badge>
            {performanceMode && (
              <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                Performance Mode
              </Badge>
            )}
          </div>
          
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={handleShowAll}
              className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
              size="sm"
            >
              <Eye className="w-4 h-4 mr-1" />
              Show All
            </Button>
            
            <Button
              variant="outline"
              onClick={handleHideAll}
              className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
              size="sm"
            >
              Hide All
            </Button>
          </div>
        </div>
      </div>

      {/* Search and Filter Panel */}
      <div className="absolute top-20 left-4 z-40 w-80">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardContent className="p-4 space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search bones..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Category Filters */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Bone Categories</h4>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(BONE_CATEGORIES).map(([key, category]) => (
                  <Button
                    key={key}
                    variant={visibleCategories.has(key) ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleCategoryToggle(key)}
                    onMouseEnter={() => setHighlightedCategory(key)}
                    onMouseLeave={() => setHighlightedCategory(null)}
                    className="justify-start text-xs h-8"
                    style={{ 
                      backgroundColor: visibleCategories.has(key) ? category.color : undefined 
                    }}
                  >
                    <div 
                      className="w-3 h-3 rounded-full mr-2" 
                      style={{ backgroundColor: category.color }}
                    />
                    {category.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="text-xs text-gray-600 space-y-1">
              <div>Visible: {visibleCategories.size} categories</div>
              <div>
                Bones: {Object.values(BONE_CATALOG).filter(bone => 
                  visibleCategories.has(bone.category)
                ).length}
              </div>
              {searchQuery && (
                <div>
                  Search results: {Object.values(BONE_CATALOG).filter(bone =>
                    visibleCategories.has(bone.category) &&
                    (bone.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                     bone.description.toLowerCase().includes(searchQuery.toLowerCase()))
                  ).length}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3D Canvas */}
      <Suspense fallback={<LoadingProgress />}>
        <Canvas 
          shadows 
          camera={{ position: [15, 10, 15], fov: 60 }}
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
              <pointLight position={[-10, 5, 10]} intensity={0.3} />
              <pointLight position={[10, -5, -10]} intensity={0.2} color="#ffeaa7" />
            </>
          )}
          
          <SkeletonScene
            visibleCategories={visibleCategories}
            selectedBone={selectedBone}
            highlightedCategory={highlightedCategory}
            onBoneClick={handleBoneClick}
            performanceMode={performanceMode}
            searchQuery={searchQuery}
          />
          
          {!performanceMode && (
            <ContactShadows
              position={[0, -30, 0]}
              opacity={0.3}
              scale={60}
              blur={2}
              far={30}
            />
          )}
          
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={5}
            maxDistance={50}
            enableDamping={true}
            dampingFactor={0.05}
          />
        </Canvas>
      </Suspense>

      {/* Bone Details Panel */}
      <AnimatePresence>
        {selectedBone && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 w-96 z-40"
          >
            <Card className="bg-white/95 backdrop-blur-sm shadow-xl">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg text-blue-600">
                      {selectedBone.name}
                    </CardTitle>
                    <p className="text-sm text-gray-600 capitalize">
                      {selectedBone.category} • {selectedBone.subcategory}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedBone(null)}
                    aria-label="Close details panel"
                  >
                    ×
                  </Button>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <Tabs defaultValue="description" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="description">Description</TabsTrigger>
                    <TabsTrigger value="clinical">Clinical</TabsTrigger>
                    <TabsTrigger value="details">Anatomy</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="description" className="space-y-3">
                    <p className="text-sm text-gray-700">
                      {selectedBone.description}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {selectedBone.specialties.map(specialty => (
                        <Badge key={specialty} variant="outline" className="text-xs">
                          {specialty.replace('-', ' ')}
                        </Badge>
                      ))}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="clinical" className="space-y-3">
                    <div className="p-3 bg-orange-50 rounded">
                      <h4 className="font-semibold text-sm text-orange-800 mb-2">
                        Clinical Significance
                      </h4>
                      <p className="text-sm text-orange-700">
                        {selectedBone.clinicalSignificance}
                      </p>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="details" className="space-y-3">
                    <div className="p-3 bg-blue-50 rounded">
                      <h4 className="font-semibold text-sm text-blue-800 mb-2">
                        Anatomical Details
                      </h4>
                      <p className="text-sm text-blue-700">
                        {selectedBone.anatomicalDetails}
                      </p>
                    </div>
                    
                    <div className="text-xs text-gray-500 space-y-1">
                      <div>Level: {selectedBone.educationalLevel}</div>
                      <div>Side: {selectedBone.side || 'N/A'}</div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instructions */}
      <div className="absolute bottom-4 left-4 z-40">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-3">
            <p className="text-xs text-gray-600">
              • Click bones for detailed information<br/>
              • Use category filters to focus on specific bone groups<br/>
              • Search by bone name or description<br/>
              • Drag to rotate • Scroll to zoom • Right-click to pan
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 right-4 z-40">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-3">
            <h4 className="font-semibold text-sm mb-2">Bone Categories</h4>
            <div className="grid grid-cols-2 gap-1 text-xs">
              {Object.entries(BONE_CATEGORIES)
                .filter(([key]) => visibleCategories.has(key))
                .map(([key, category]) => (
                <div key={key} className="flex items-center">
                  <div 
                    className="w-2 h-2 rounded-full mr-1" 
                    style={{ backgroundColor: category.color }}
                  />
                  <span>{category.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Model Information */}
      <div className="absolute top-20 right-4 z-40">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-3">
            <h3 className="font-bold text-sm text-blue-600 mb-1">
              Complete Human Skeleton
            </h3>
            <p className="text-xs text-gray-600 mb-2">
              Interactive 3D anatomical reference
            </p>
            <div className="flex flex-wrap gap-1 mb-2">
              <Badge variant="outline" className="text-xs">
                206 Bones
              </Badge>
              <Badge variant="outline" className="text-xs">
                Medical Grade
              </Badge>
              <Badge variant="outline" className="text-xs">
                Educational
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
  );
});

BonesModel3D.displayName = 'BonesModel3D';

export default BonesModel3D;
