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
  Box,
  Sphere,
  Cylinder,
  Torus,
  Plane
} from '@react-three/drei';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronLeft, RotateCcw, Eye, EyeOff, Play, Pause } from 'lucide-react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { BoneData, EDUCATIONAL_HOTSPOTS, MUSCLE_ATTACHMENTS, CLINICAL_CORRELATIONS } from './BonesCatalog';
import PhotorealisticBoneViewer from './PhotorealisticBoneViewer';
import { ENHANCED_BONE_DATABASE } from './EnhancedBoneData';

// Educational hotspot component
interface HotspotProps {
  position: [number, number, number];
  title: string;
  description: string;
  type: 'anatomy' | 'clinical' | 'function';
  visible: boolean;
  onClick: () => void;
}

const EducationalHotspot: React.FC<HotspotProps> = memo(({ 
  position, 
  title, 
  description, 
  type, 
  visible,
  onClick 
}) => {
  const [hovered, setHovered] = useState(false);
  const meshRef = useRef<THREE.Mesh>(null);

  const colors = {
    anatomy: '#3b82f6',    // Blue
    clinical: '#ef4444',   // Red
    function: '#10b981'    // Green
  };

  useFrame((state) => {
    if (meshRef.current && visible) {
      meshRef.current.scale.setScalar(hovered ? 1.2 : 1);
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2) * 0.1;
    }
  });

  if (!visible) return null;

  return (
    <group position={position}>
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
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshStandardMaterial 
          color={colors[type]} 
          emissive={colors[type]}
          emissiveIntensity={hovered ? 0.3 : 0.1}
          transparent
          opacity={0.8}
        />
      </mesh>
      
      {hovered && (
        <Html distanceFactor={10}>
          <div className="bg-black/90 text-white p-2 rounded max-w-48 text-xs pointer-events-none">
            <div className="font-semibold">{title}</div>
            <div className="mt-1 text-gray-300">{description}</div>
          </div>
        </Html>
      )}
    </group>
  );
});

EducationalHotspot.displayName = 'EducationalHotspot';

// Muscle attachment visualization
interface MuscleAttachmentProps {
  position: [number, number, number];
  name: string;
  type: 'origin' | 'insertion';
  visible: boolean;
}

const MuscleAttachment: React.FC<MuscleAttachmentProps> = memo(({ 
  position, 
  name, 
  type, 
  visible 
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const color = type === 'origin' ? '#f59e0b' : '#8b5cf6'; // Orange for origin, Purple for insertion

  useFrame((state) => {
    if (meshRef.current && visible) {
      meshRef.current.rotation.y = state.clock.elapsedTime;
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
        <boxGeometry args={[0.2, 0.05, 0.2]} />
        <meshStandardMaterial 
          color={color}
          transparent
          opacity={0.7}
        />
      </mesh>
      
      {hovered && (
        <Html distanceFactor={8}>
          <div className="bg-black/90 text-white p-1 rounded text-xs pointer-events-none whitespace-nowrap">
            <span className="font-semibold">{name}</span>
            <span className="ml-1 text-gray-300">({type})</span>
          </div>
        </Html>
      )}
    </group>
  );
});

MuscleAttachment.displayName = 'MuscleAttachment';

// Detailed bone geometry based on type
const createDetailedBoneGeometry = (bone: BoneData, detailLevel: 'low' | 'medium' | 'high' = 'medium'): THREE.BufferGeometry => {
  const segments = detailLevel === 'high' ? 32 : detailLevel === 'medium' ? 16 : 8;
  
  switch (bone.category) {
    case 'skull':
      if (bone.subcategory === 'cranial-vault') {
        // More detailed skull shape
        const geometry = new THREE.SphereGeometry(1.2, segments, segments);
        // Flatten slightly for more realistic skull shape
        const positions = geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < positions.length; i += 3) {
          const y = positions[i + 1];
          if (y < 0) positions[i + 1] = y * 0.8; // Flatten bottom
        }
        geometry.attributes.position.needsUpdate = true;
        return geometry;
      } else {
        // Facial bones - more angular
        return new THREE.BoxGeometry(0.8, 0.6, 1.0);
      }
    
    case 'vertebrae':
      // Vertebra-like shape with central body and processes
      const vertebraGroup = new THREE.Group();
      
      // Central body (cylindrical)
      const body = new THREE.CylinderGeometry(0.4, 0.4, 0.3, segments);
      
      // Add spinous process (backward projection)
      const spinousProcess = new THREE.BoxGeometry(0.1, 0.3, 0.6);
      spinousProcess.translate(0, 0, -0.3);
      
      // Combine geometries
      const mergedGeometry = new THREE.BufferGeometry();
      // Note: In a real implementation, you'd use BufferGeometryUtils.mergeGeometries
      return body; // Simplified for now
    
    case 'upper-limb':
    case 'lower-limb':
      if (bone.subcategory === 'arm' || bone.subcategory === 'forearm' || 
          bone.subcategory === 'thigh' || bone.subcategory === 'leg') {
        // Long bones with expanded ends
        const shaft = new THREE.CylinderGeometry(0.15, 0.15, 2.5, segments);
        return shaft;
      } else if (bone.subcategory === 'hand' || bone.subcategory === 'foot') {
        // Smaller bones
        return new THREE.BoxGeometry(0.3, 0.15, 0.8);
      }
      return new THREE.BoxGeometry(0.5, 0.8, 0.4);
    
    case 'thorax':
      if (bone.id === 'sternum') {
        return new THREE.BoxGeometry(0.4, 2.0, 0.2);
      } else {
        // Ribs - curved
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-2, 0, 0),
          new THREE.Vector3(0, 0, -1),
          new THREE.Vector3(2, 0, 0)
        );
        return new THREE.TubeGeometry(curve, segments, 0.08, 8, false);
      }
    
    case 'pelvis':
      // Pelvic bone shape
      return new THREE.SphereGeometry(1.0, segments, segments * 0.6);
    
    case 'ear':
      return new THREE.SphereGeometry(0.08, 6, 6);
    
    default:
      return new THREE.BoxGeometry(0.6, 0.6, 0.6);
  }
};

// Main detailed bone component
interface DetailedBoneProps {
  bone: BoneData;
  showHotspots: boolean;
  showMuscleAttachments: boolean;
  showLabels: boolean;
  detailLevel: 'low' | 'medium' | 'high';
  onHotspotClick: (hotspot: any) => void;
}

const DetailedBone: React.FC<DetailedBoneProps> = memo(({ 
  bone, 
  showHotspots, 
  showMuscleAttachments, 
  showLabels,
  detailLevel,
  onHotspotClick 
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const [animationSpeed, setAnimationSpeed] = useState(1);

  // Create detailed geometry
  const geometry = useMemo(() => createDetailedBoneGeometry(bone, detailLevel), [bone, detailLevel]);

  // Enhanced material with bone-like properties
  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: bone.color,
      roughness: 0.8,
      metalness: 0.1,
      normalScale: new THREE.Vector2(0.5, 0.5),
      transparent: false,
      opacity: 1.0
    });
  }, [bone.color]);

  // Get educational content for this bone
  const hotspots = useMemo(() => {
    return EDUCATIONAL_HOTSPOTS[bone.id] || [];
  }, [bone.id]);

  const muscleAttachments = useMemo(() => {
    return MUSCLE_ATTACHMENTS[bone.id] || [];
  }, [bone.id]);

  // Animation
  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.2 * animationSpeed;
    }
  });

  return (
    <group ref={groupRef} scale={[2, 2, 2]}>
      {/* Main bone mesh */}
      <mesh 
        geometry={geometry} 
        material={material}
        castShadow
        receiveShadow
      />
      
      {/* Bone label */}
      {showLabels && (
        <Html distanceFactor={20} position={[0, 2, 0]}>
          <div className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full shadow-lg pointer-events-none">
            <h3 className="font-bold text-blue-600 text-center">{bone.name}</h3>
            <p className="text-xs text-gray-600 text-center capitalize">
              {bone.category} • {bone.subcategory}
            </p>
          </div>
        </Html>
      )}
      
      {/* Educational hotspots */}
      {hotspots.map((hotspot, index) => (
        <EducationalHotspot
          key={`hotspot-${index}`}
          position={hotspot.position}
          title={hotspot.title}
          description={hotspot.description}
          type={hotspot.type}
          visible={showHotspots}
          onClick={() => onHotspotClick(hotspot)}
        />
      ))}
      
      {/* Muscle attachments */}
      {muscleAttachments.map((attachment, index) => (
        <MuscleAttachment
          key={`muscle-${index}`}
          position={attachment.position}
          name={attachment.muscle}
          type={attachment.type}
          visible={showMuscleAttachments}
        />
      ))}
    </group>
  );
});

DetailedBone.displayName = 'DetailedBone';

// Individual bone viewer component
interface IndividualBoneViewerProps {
  bone: BoneData;
  onBack?: () => void;
  performanceMode?: boolean;
}

const IndividualBoneViewer: React.FC<IndividualBoneViewerProps> = memo(({ 
  bone, 
  onBack, 
  performanceMode = false 
}) => {
  // Check if bone has enhanced photorealistic data
  const hasEnhancedData = useMemo(() => {
    const enhanced = ENHANCED_BONE_DATABASE[bone.id];
    return enhanced && 'bonySulci' in enhanced;
  }, [bone.id]);

  // If bone has enhanced data, use PhotorealisticBoneViewer
  if (hasEnhancedData) {
    return (
      <PhotorealisticBoneViewer
        boneId={bone.id}
        onBack={onBack}
      />
    );
  }

  // Otherwise, use the original viewer
  const [showHotspots, setShowHotspots] = useState(true);
  const [showMuscleAttachments, setShowMuscleAttachments] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [selectedHotspot, setSelectedHotspot] = useState<any>(null);
  const [isRotating, setIsRotating] = useState(true);

  const detailLevel = performanceMode ? 'low' : 'high';

  const handleHotspotClick = useCallback((hotspot: any) => {
    setSelectedHotspot(hotspot);
  }, []);

  const clinicalCorrelations = useMemo(() => {
    return CLINICAL_CORRELATIONS[bone.id] || [];
  }, [bone.id]);

  return (
    <div className="h-screen w-full bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 relative overflow-hidden">
      {/* Header Controls */}
      <div className="absolute top-4 left-4 right-4 z-50 flex justify-between items-start">
        <div className="flex space-x-2">
          {onBack && (
            <Button 
              variant="outline" 
              onClick={onBack}
              className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back to Skeleton
            </Button>
          )}
        </div>

        <div className="flex space-x-2">
          <Button
            variant={showHotspots ? "default" : "outline"}
            onClick={() => setShowHotspots(!showHotspots)}
            className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
            size="sm"
          >
            Educational Hotspots
          </Button>
          
          <Button
            variant={showMuscleAttachments ? "default" : "outline"}
            onClick={() => setShowMuscleAttachments(!showMuscleAttachments)}
            className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
            size="sm"
          >
            Muscle Attachments
          </Button>
          
          <Button
            variant="outline"
            onClick={() => setIsRotating(!isRotating)}
            className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
            size="sm"
          >
            {isRotating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* 3D Canvas */}
      <Suspense fallback={
        <div className="flex items-center justify-center h-full">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-600">Loading detailed bone model...</p>
          </div>
        </div>
      }>
        <Canvas 
          shadows 
          camera={{ position: [5, 3, 5], fov: 60 }}
          gl={{ 
            antialias: !performanceMode,
            alpha: false,
            powerPreference: 'high-performance'
          }}
        >
          <Environment preset="studio" />
          <ambientLight intensity={0.6} />
          <directionalLight
            position={[10, 10, 5]}
            intensity={1.2}
            castShadow={!performanceMode}
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />
          <pointLight position={[-10, 5, 10]} intensity={0.4} />
          <pointLight position={[10, -5, -10]} intensity={0.3} color="#ffeaa7" />
          
          <DetailedBone
            bone={bone}
            showHotspots={showHotspots}
            showMuscleAttachments={showMuscleAttachments}
            showLabels={showLabels}
            detailLevel={detailLevel}
            onHotspotClick={handleHotspotClick}
          />
          
          {!performanceMode && (
            <ContactShadows
              position={[0, -3, 0]}
              opacity={0.4}
              scale={10}
              blur={2}
              far={4}
            />
          )}
          
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={2}
            maxDistance={15}
            enableDamping={true}
            dampingFactor={0.05}
            autoRotate={isRotating}
            autoRotateSpeed={2}
          />
        </Canvas>
      </Suspense>

      {/* Bone Information Panel */}
      <div className="absolute left-4 top-24 w-80 z-40">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl text-blue-600">{bone.name}</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Badge style={{ backgroundColor: bone.color, color: 'white' }}>
                {bone.category}
              </Badge>
              <Badge variant="outline">{bone.subcategory}</Badge>
              <Badge variant="outline">{bone.educationalLevel}</Badge>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold text-sm mb-2">Description</h4>
              <p className="text-sm text-gray-700">{bone.description}</p>
            </div>
            
            <div>
              <h4 className="font-semibold text-sm mb-2">Anatomical Details</h4>
              <p className="text-sm text-gray-700">{bone.anatomicalDetails}</p>
            </div>
            
            <div>
              <h4 className="font-semibold text-sm mb-2">Clinical Significance</h4>
              <p className="text-sm text-gray-700">{bone.clinicalSignificance}</p>
            </div>
            
            {clinicalCorrelations.length > 0 && (
              <div>
                <h4 className="font-semibold text-sm mb-2">Clinical Correlations</h4>
                <div className="space-y-2">
                  {clinicalCorrelations.map((correlation, index) => (
                    <div key={index} className="p-2 bg-red-50 rounded text-sm">
                      <div className="font-medium text-red-800">{correlation.condition}</div>
                      <div className="text-red-600">{correlation.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div className="flex flex-wrap gap-1">
              {bone.specialties.map(specialty => (
                <Badge key={specialty} variant="outline" className="text-xs">
                  {specialty.replace('-', ' ')}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Hotspot Details Panel */}
      <AnimatePresence>
        {selectedHotspot && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 w-96 z-40"
          >
            <Card className="bg-white/95 backdrop-blur-sm shadow-xl">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{selectedHotspot.title}</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedHotspot(null)}
                  >
                    ×
                  </Button>
                </div>
                <Badge 
                  variant="outline"
                  className={`w-fit ${
                    selectedHotspot.type === 'anatomy' ? 'border-blue-500 text-blue-700' :
                    selectedHotspot.type === 'clinical' ? 'border-red-500 text-red-700' :
                    'border-green-500 text-green-700'
                  }`}
                >
                  {selectedHotspot.type}
                </Badge>
              </CardHeader>
              
              <CardContent>
                <p className="text-sm text-gray-700">{selectedHotspot.description}</p>
                
                {selectedHotspot.details && (
                  <div className="mt-4 p-3 bg-gray-50 rounded">
                    <h5 className="font-medium text-sm mb-2">Additional Details</h5>
                    <p className="text-sm text-gray-600">{selectedHotspot.details}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls Legend */}
      <div className="absolute bottom-4 left-4 z-40">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-3">
            <h4 className="font-semibold text-sm mb-2">Controls</h4>
            <div className="text-xs text-gray-600 space-y-1">
              <div>• Drag to rotate • Scroll to zoom • Right-click to pan</div>
              <div>• Click hotspots for detailed information</div>
              <div>• Toggle features with top controls</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Feature Legend */}
      <div className="absolute bottom-4 right-4 z-40">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-3">
            <h4 className="font-semibold text-sm mb-2">Features</h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
                <span>Anatomy Points</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-red-500 mr-2"></div>
                <span>Clinical Points</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                <span>Function Points</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-sm bg-orange-500 mr-2"></div>
                <span>Muscle Origins</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-sm bg-purple-500 mr-2"></div>
                <span>Muscle Insertions</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
});

IndividualBoneViewer.displayName = 'IndividualBoneViewer';

export default IndividualBoneViewer;
