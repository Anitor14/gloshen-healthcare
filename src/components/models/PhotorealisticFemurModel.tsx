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
  Float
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
  Share2
} from 'lucide-react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';

// Detailed anatomical data for the femur
const FEMUR_ANATOMICAL_DATA = {
  bonySulci: [
    {
      name: 'Spiral Line',
      description: 'Continuation of linea aspera curving around the posterior shaft',
      position: [-0.1, 0.3, -0.4],
      significance: 'Attachment site for adductor muscles and intermuscular septum'
    },
    {
      name: 'Gluteal Tuberosity Groove',
      description: 'Rough area for gluteus maximus attachment',
      position: [0.2, 1.2, -0.3],
      significance: 'Primary attachment site for gluteus maximus muscle'
    },
    {
      name: 'Nutrient Foramen Groove',
      description: 'Channel for nutrient artery in mid-shaft',
      position: [0, 0, -0.2],
      significance: 'Primary blood supply to the diaphysis'
    },
    {
      name: 'Intercondylar Groove',
      description: 'Posterior depression between condyles',
      position: [0, -1.8, -0.3],
      significance: 'Attachment site for posterior cruciate ligament'
    }
  ],
  vascularGrooves: [
    {
      name: 'Nutrient Foramen',
      description: 'Main arterial entry point at mid-shaft posteromedial',
      position: [0.1, 0, -0.2],
      vessel: 'Nutrient artery from profunda femoris',
      significance: 'Primary blood supply to cortical bone'
    },
    {
      name: 'Perforating Vessel Grooves',
      description: 'Multiple channels along linea aspera',
      position: [0, 0.5, -0.4],
      vessel: 'Perforating arteries from profunda femoris',
      significance: 'Secondary blood supply to shaft'
    },
    {
      name: 'Metaphyseal Vascular Channels',
      description: 'Near proximal and distal epiphyses',
      position: [0, 1.5, 0],
      vessel: 'Metaphyseal arteries',
      significance: 'Blood supply to growing bone'
    }
  ],
  shaftFeatures: [
    {
      name: 'Linea Aspera',
      description: 'Prominent posterior ridge with medial and lateral lips',
      position: [0, 0, -0.4],
      significance: 'Major muscle attachment site - thigh adductors and extensors'
    },
    {
      name: 'Pectineal Line',
      description: 'Upper medial continuation of linea aspera',
      position: [-0.2, 0.8, -0.3],
      significance: 'Attachment for pectineus muscle'
    },
    {
      name: 'Gluteal Tuberosity',
      description: 'Upper lateral continuation of linea aspera',
      position: [0.3, 1.0, -0.2],
      significance: 'Gluteus maximus insertion'
    },
    {
      name: 'Medial Supracondylar Line',
      description: 'Lower medial continuation toward medial condyle',
      position: [-0.2, -1.0, -0.2],
      significance: 'Vastus medialis attachment'
    },
    {
      name: 'Lateral Supracondylar Line',
      description: 'Lower lateral continuation toward lateral condyle',
      position: [0.2, -1.0, -0.2],
      significance: 'Short head of biceps femoris attachment'
    }
  ],
  ligamentalAttachments: [
    {
      name: 'Ligamentum Teres',
      description: 'Round ligament of hip',
      position: [0.1, 1.8, 0.1],
      attachment: 'Fovea of femoral head',
      function: 'Stabilizes hip joint, carries artery to femoral head'
    },
    {
      name: 'Joint Capsule',
      description: 'Hip joint capsular attachment',
      position: [0, 1.5, 0],
      attachment: 'Around femoral neck',
      function: 'Maintains synovial fluid, provides stability'
    },
    {
      name: 'Posterior Cruciate Ligament',
      description: 'PCL attachment to intercondylar area',
      position: [0, -1.8, -0.2],
      attachment: 'Posterior intercondylar area',
      function: 'Prevents posterior displacement of tibia'
    }
  ],
  muscularAttachments: [
    {
      name: 'Gluteus Maximus',
      position: [0.3, 1.1, -0.2],
      type: 'insertion',
      attachment: 'Gluteal tuberosity',
      function: 'Hip extension and external rotation'
    },
    {
      name: 'Adductor Magnus',
      position: [-0.1, 0.5, -0.4],
      type: 'insertion',
      attachment: 'Medial lip of linea aspera',
      function: 'Hip adduction and extension'
    },
    {
      name: 'Vastus Lateralis',
      position: [0.2, 0.3, -0.3],
      type: 'origin',
      attachment: 'Lateral lip of linea aspera',
      function: 'Knee extension'
    },
    {
      name: 'Vastus Medialis',
      position: [-0.2, -0.8, -0.2],
      type: 'origin',
      attachment: 'Medial supracondylar line',
      function: 'Knee extension, patellar stabilization'
    },
    {
      name: 'Vastus Intermedius',
      position: [0, 0.5, 0.2],
      type: 'origin',
      attachment: 'Anterior and lateral shaft',
      function: 'Knee extension'
    },
    {
      name: 'Biceps Femoris (Short Head)',
      position: [0.2, -1.0, -0.2],
      type: 'origin',
      attachment: 'Lateral supracondylar line',
      function: 'Knee flexion'
    },
    {
      name: 'Gastrocnemius Medial Head',
      position: [-0.2, -1.7, -0.2],
      type: 'origin',
      attachment: 'Posterior medial condyle',
      function: 'Knee flexion, plantar flexion'
    },
    {
      name: 'Gastrocnemius Lateral Head',
      position: [0.2, -1.7, -0.2],
      type: 'origin',
      attachment: 'Posterior lateral condyle',
      function: 'Knee flexion, plantar flexion'
    }
  ],
  majorParts: [
    {
      name: 'Femoral Head',
      description: 'Spherical articular surface with fovea',
      position: [0, 1.8, 0],
      significance: 'Articulates with acetabulum, weight-bearing surface'
    },
    {
      name: 'Femoral Neck',
      description: 'Connects head to shaft at 125° angle',
      position: [0, 1.5, 0],
      significance: 'Common fracture site, vascular watershed area'
    },
    {
      name: 'Greater Trochanter',
      description: 'Large lateral projection',
      position: [0.4, 1.3, 0],
      significance: 'Hip abductor muscle attachments'
    },
    {
      name: 'Lesser Trochanter',
      description: 'Smaller posteromedial projection',
      position: [-0.2, 1.1, -0.2],
      significance: 'Iliopsoas muscle insertion'
    },
    {
      name: 'Intertrochanteric Line',
      description: 'Anterior ridge between trochanters',
      position: [0.1, 1.2, 0.2],
      significance: 'Hip joint capsule attachment'
    },
    {
      name: 'Intertrochanteric Crest',
      description: 'Posterior ridge between trochanters',
      position: [0.1, 1.2, -0.3],
      significance: 'Quadratus femoris muscle attachment'
    },
    {
      name: 'Medial Condyle',
      description: 'Larger, more prominent condyle',
      position: [-0.3, -1.8, 0],
      significance: 'Knee joint articulation, weight-bearing'
    },
    {
      name: 'Lateral Condyle',
      description: 'Smaller, more prominent anteriorly',
      position: [0.3, -1.8, 0],
      significance: 'Knee joint articulation, fibular collateral ligament'
    },
    {
      name: 'Intercondylar Notch',
      description: 'Depression between condyles posteriorly',
      position: [0, -1.8, -0.2],
      significance: 'Cruciate ligament attachments'
    },
    {
      name: 'Patellar Surface',
      description: 'Trochlear groove for patella',
      position: [0, -1.6, 0.3],
      significance: 'Patellofemoral joint articulation'
    }
  ]
};

// Clinical correlations
const FEMUR_CLINICAL_DATA = {
  commonFractures: [
    {
      type: 'Femoral Neck Fracture',
      description: 'Intracapsular fracture common in elderly',
      mechanism: 'Low-energy fall in osteoporotic bone',
      complications: 'Avascular necrosis, nonunion',
      treatment: 'Hemiarthroplasty or total hip replacement'
    },
    {
      type: 'Intertrochanteric Fracture',
      description: 'Extracapsular fracture between trochanters',
      mechanism: 'Fall on greater trochanter',
      complications: 'Malunion, coxa vara',
      treatment: 'Sliding hip screw or intramedullary nail'
    },
    {
      type: 'Femoral Shaft Fracture',
      description: 'High-energy trauma to mid-shaft',
      mechanism: 'Motor vehicle accident, sports injury',
      complications: 'Fat embolism, compartment syndrome',
      treatment: 'Intramedullary nailing'
    },
    {
      type: 'Supracondylar Fracture',
      description: 'Fracture above condyles',
      mechanism: 'High-energy trauma',
      complications: 'Vascular injury, knee stiffness',
      treatment: 'Plate fixation or intramedullary nail'
    }
  ],
  pathology: [
    {
      condition: 'Avascular Necrosis',
      description: 'Death of bone tissue due to poor blood supply',
      riskFactors: 'Steroid use, alcohol, trauma',
      presentation: 'Hip pain, limited range of motion',
      imaging: 'MRI shows early changes, X-ray shows late changes'
    },
    {
      condition: 'Osteoarthritis',
      description: 'Degenerative joint disease affecting hip',
      riskFactors: 'Age, obesity, genetics, trauma',
      presentation: 'Groin pain, stiffness, limp',
      treatment: 'Conservative vs. total hip replacement'
    }
  ]
};

// Educational content structure
const FEMUR_EDUCATIONAL_CONTENT = {
  basicAnatomy: [
    'The femur is the longest and strongest bone in the human body',
    'It extends from the hip to the knee and bears the full weight of the body',
    'The bone has a slight anterior bow and medial angulation at the neck',
    'It consists of a proximal end (head and neck), shaft, and distal end (condyles)'
  ],
  clinicalRelevance: [
    'Hip fractures are a leading cause of morbidity in the elderly',
    'The femoral neck is a watershed area with poor blood supply',
    'Understanding muscle attachments is crucial for rehabilitation',
    'Proper reduction and fixation prevent complications'
  ],
  developmentalAnatomy: [
    'The femur develops from multiple ossification centers',
    'Primary center appears at 7 weeks of gestation',
    'Secondary centers appear from birth to 4 years',
    'Fusion is complete by 18-20 years of age'
  ]
};

// Hotspot component for anatomical features
interface AnatomicalHotspotProps {
  position: [number, number, number];
  title: string;
  description: string;
  significance: string;
  type: 'bony' | 'vascular' | 'muscular' | 'ligamental' | 'clinical';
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
    clinical: '#8b5cf6'   // Purple
  };

  useFrame((state) => {
    if (meshRef.current && visible) {
      meshRef.current.scale.setScalar(hovered ? 1.3 : 1);
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 3) * 0.05;
    }
  });

  if (!visible) return null;

  return (
    <group position={position}>
      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.2}>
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
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial 
            color={colors[type]} 
            emissive={colors[type]}
            emissiveIntensity={hovered ? 0.4 : 0.2}
            transparent
            opacity={0.9}
          />
        </mesh>
      </Float>
      
      {hovered && (
        <Html distanceFactor={8}>
          <div className="bg-black/90 text-white p-3 rounded-lg max-w-64 text-sm pointer-events-none shadow-xl">
            <div className="font-semibold text-blue-300 mb-1">{title}</div>
            <div className="text-gray-200 mb-2">{description}</div>
            <div className="text-xs text-gray-400 italic">{significance}</div>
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
  visible: boolean;
}

const MuscleAttachment: React.FC<MuscleAttachmentProps> = memo(({ 
  position, 
  name, 
  type, 
  attachment,
  function: muscleFunction,
  visible 
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const color = type === 'origin' ? '#f59e0b' : '#8b5cf6'; // Orange for origin, Purple for insertion

  useFrame((state) => {
    if (meshRef.current && visible) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 2;
      meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime) * 0.2;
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
        <boxGeometry args={[0.15, 0.05, 0.15]} />
        <meshStandardMaterial 
          color={color}
          emissive={color}
          emissiveIntensity={0.3}
          transparent
          opacity={0.8}
        />
      </mesh>
      
      {hovered && (
        <Html distanceFactor={10}>
          <div className="bg-black/90 text-white p-2 rounded max-w-56 text-xs pointer-events-none">
            <div className="font-semibold text-yellow-300">{name}</div>
            <div className="text-gray-300 mb-1">{attachment}</div>
            <div className="text-xs text-gray-400">{muscleFunction}</div>
            <div className="text-xs text-blue-300 mt-1">({type})</div>
          </div>
        </Html>
      )}
    </group>
  );
});

MuscleAttachment.displayName = 'MuscleAttachment';

// Photorealistic Femur 3D Model
const PhotorealisticFemur: React.FC<{
  showHotspots: Record<string, boolean>;
  showMuscles: boolean;
  onHotspotClick: (data: any) => void;
}> = memo(({ showHotspots, showMuscles, onHotspotClick }) => {
  const groupRef = useRef<THREE.Group>(null);
  const femurRef = useRef<THREE.Mesh>(null);

  // Create detailed femur geometry
  const femurGeometry = useMemo(() => {
    // Create a more detailed femur shape using CSG-like operations
    const geometry = new THREE.CylinderGeometry(0.3, 0.35, 4, 32, 32);
    
    // Modify vertices to create femur-like shape
    const positions = geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i];
      const y = positions[i + 1];
      const z = positions[i + 2];
      
      // Create femur head (proximal end)
      if (y > 1.5) {
        const headRadius = 0.4;
        const neckRadius = 0.2;
        const t = (y - 1.5) / 0.5;
        const radius = THREE.MathUtils.lerp(neckRadius, headRadius, t);
        positions[i] = x * radius / 0.3;
        positions[i + 2] = z * radius / 0.3;
        
        // Create neck angulation
        positions[i] += 0.3 * t;
      }
      
      // Create condyles (distal end)
      if (y < -1.5) {
        const t = Math.abs(y + 1.5) / 0.5;
        const condyleWidth = THREE.MathUtils.lerp(0.35, 0.6, t);
        positions[i] = x * condyleWidth / 0.35;
        
        // Create intercondylar notch
        if (z < 0 && Math.abs(x) < 0.2) {
          positions[i + 2] = z - 0.2 * t;
        }
      }
      
      // Create linea aspera (posterior ridge)
      if (Math.abs(y) < 1.5 && z < 0) {
        positions[i + 2] = z - 0.1 * (1 - Math.abs(x) * 2);
      }
    }
    
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    return geometry;
  }, []);

  // Realistic bone material
  const femurMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#f4f1e8',
      roughness: 0.8,
      metalness: 0.1,
      bumpScale: 0.02,
      transparent: false,
      side: THREE.DoubleSide
    });
  }, []);

  useFrame((state, delta) => {
    if (groupRef.current) {
      // Optional: slow rotation
      // groupRef.current.rotation.y += delta * 0.1;
    }
  });

  return (
    <group ref={groupRef} scale={[1.2, 1.2, 1.2]}>
      {/* Main femur bone */}
      <mesh 
        ref={femurRef}
        geometry={femurGeometry} 
        material={femurMaterial}
        castShadow
        receiveShadow
        position={[0, 0, 0]}
      />
      
      {/* Anatomical hotspots */}
      {FEMUR_ANATOMICAL_DATA.bonySulci.map((sulcus, index) => (
        showHotspots.anatomy && (
          <AnatomicalHotspot
            key={`sulcus-${index}`}
            position={sulcus.position as [number, number, number]}
            title={sulcus.name}
            description={sulcus.description}
            significance={sulcus.significance}
            type="bony"
            visible={showHotspots.anatomy}
            onClick={() => onHotspotClick({ type: 'anatomy', data: sulcus })}
          />
        )
      ))}
      
      {FEMUR_ANATOMICAL_DATA.vascularGrooves.map((groove, index) => (
        showHotspots.vascular && (
          <AnatomicalHotspot
            key={`vascular-${index}`}
            position={groove.position as [number, number, number]}
            title={groove.name}
            description={groove.description}
            significance={groove.significance}
            type="vascular"
            visible={showHotspots.vascular}
            onClick={() => onHotspotClick({ type: 'vascular', data: groove })}
          />
        )
      ))}
      
      {FEMUR_ANATOMICAL_DATA.majorParts.map((part, index) => (
        showHotspots.clinical && (
          <AnatomicalHotspot
            key={`part-${index}`}
            position={part.position as [number, number, number]}
            title={part.name}
            description={part.description}
            significance={part.significance}
            type="clinical"
            visible={showHotspots.clinical}
            onClick={() => onHotspotClick({ type: 'clinical', data: part })}
          />
        )
      ))}
      
      {/* Muscle attachments */}
      {showMuscles && FEMUR_ANATOMICAL_DATA.muscularAttachments.map((muscle, index) => (
        <MuscleAttachment
          key={`muscle-${index}`}
          position={muscle.position as [number, number, number]}
          name={muscle.name}
          type={muscle.type as 'origin' | 'insertion'}
          attachment={muscle.attachment}
          function={muscle.function}
          visible={showMuscles}
        />
      ))}
    </group>
  );
});

PhotorealisticFemur.displayName = 'PhotorealisticFemur';

// Main component interface
interface PhotorealisticFemurModelProps {
  onBack?: () => void;
}

const PhotorealisticFemurModel: React.FC<PhotorealisticFemurModelProps> = memo(({ onBack }) => {
  const [currentTab, setCurrentTab] = useState('anatomy');
  const [showHotspots, setShowHotspots] = useState({
    anatomy: true,
    vascular: false,
    clinical: false
  });
  const [showMuscles, setShowMuscles] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<any>(null);
  const [isRotating, setIsRotating] = useState(true);

  const handleHotspotClick = useCallback((data: any) => {
    setSelectedHotspot(data);
  }, []);

  const handleTabChange = useCallback((tab: string) => {
    setCurrentTab(tab);
    
    // Update hotspot visibility based on tab
    setShowHotspots({
      anatomy: tab === 'anatomy',
      vascular: tab === 'anatomy',
      clinical: tab === 'clinical'
    });
    
    setShowMuscles(tab === 'muscles');
  }, []);

  return (
    <div className="h-screen w-full bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 relative overflow-hidden">
      {/* Header */}
      <div className="absolute top-4 left-4 right-4 z-50 flex justify-between items-start">
        <div className="flex space-x-2">
          {onBack && (
            <Button variant="outline" onClick={onBack} className="bg-white/90 backdrop-blur-sm">
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          )}
        </div>

        <div className="flex space-x-2">
          <Button
            variant="outline"
            onClick={() => setIsRotating(!isRotating)}
            className="bg-white/90 backdrop-blur-sm"
            size="sm"
          >
            {isRotating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-40">
        <Tabs value={currentTab} onValueChange={handleTabChange} className="w-auto">
          <TabsList className="bg-white/90 backdrop-blur-sm">
            <TabsTrigger value="anatomy" className="flex items-center space-x-2">
              <BookOpen className="w-4 h-4" />
              <span>ANATOMY</span>
            </TabsTrigger>
            <TabsTrigger value="muscles" className="flex items-center space-x-2">
              <Activity className="w-4 h-4" />
              <span>MUSCLES</span>
            </TabsTrigger>
            <TabsTrigger value="clinical" className="flex items-center space-x-2">
              <Stethoscope className="w-4 h-4" />
              <span>CLINICAL</span>
            </TabsTrigger>
            <TabsTrigger value="education" className="flex items-center space-x-2">
              <GraduationCap className="w-4 h-4" />
              <span>EDUCATION</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* 3D Canvas */}
      <Suspense fallback={
        <div className="flex items-center justify-center h-full">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-600">Loading photorealistic femur model...</p>
          </div>
        </div>
      }>
        <Canvas 
          shadows 
          camera={{ position: [3, 2, 3], fov: 60 }}
          gl={{ 
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance'
          }}
        >
          <Environment preset="studio" />
          <ambientLight intensity={0.4} />
          <directionalLight
            position={[10, 10, 5]}
            intensity={1.2}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />
          <pointLight position={[-10, 5, 10]} intensity={0.4} />
          <pointLight position={[10, -5, -10]} intensity={0.3} color="#ffeaa7" />
          
          <PhotorealisticFemur
            showHotspots={showHotspots}
            showMuscles={showMuscles}
            onHotspotClick={handleHotspotClick}
          />
          
          <ContactShadows
            position={[0, -2.5, 0]}
            opacity={0.4}
            scale={8}
            blur={2}
            far={4}
          />
          
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={2}
            maxDistance={8}
            enableDamping={true}
            dampingFactor={0.05}
            autoRotate={isRotating}
            autoRotateSpeed={1}
          />
        </Canvas>
      </Suspense>

      {/* Content Panel */}
      <div className="absolute left-4 top-32 w-96 z-40">
        <Card className="bg-white/95 backdrop-blur-sm shadow-xl">
          <CardHeader>
            <CardTitle className="text-xl text-blue-600 flex items-center">
              <BookOpen className="w-5 h-5 mr-2" />
              Femur - Anatomical Guide
            </CardTitle>
            <p className="text-sm text-gray-600">
              Photorealistic 3D model with clinical correlations
            </p>
          </CardHeader>
          
          <CardContent>
            <Tabs value={currentTab} onValueChange={handleTabChange}>
              <TabsContent value="anatomy" className="space-y-4">
                <div>
                  <h4 className="font-semibold text-sm mb-2">Bony Sulci & Grooves</h4>
                  <div className="space-y-2">
                    {FEMUR_ANATOMICAL_DATA.bonySulci.map((sulcus, index) => (
                      <div key={index} className="p-2 bg-blue-50 rounded text-xs">
                        <div className="font-medium text-blue-800">{sulcus.name}</div>
                        <div className="text-blue-600">{sulcus.description}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="muscles" className="space-y-4">
                <div>
                  <h4 className="font-semibold text-sm mb-2">Muscle Attachments</h4>
                  <div className="space-y-2">
                    {FEMUR_ANATOMICAL_DATA.muscularAttachments.map((muscle, index) => (
                      <div key={index} className="p-2 bg-green-50 rounded text-xs">
                        <div className="font-medium text-green-800">{muscle.name}</div>
                        <div className="text-green-600">{muscle.attachment}</div>
                        <div className="text-xs text-gray-600 italic">{muscle.function}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="clinical" className="space-y-4">
                <div>
                  <h4 className="font-semibold text-sm mb-2">Common Fractures</h4>
                  <div className="space-y-2">
                    {FEMUR_CLINICAL_DATA.commonFractures.map((fracture, index) => (
                      <div key={index} className="p-2 bg-red-50 rounded text-xs">
                        <div className="font-medium text-red-800">{fracture.type}</div>
                        <div className="text-red-600">{fracture.description}</div>
                        <div className="text-xs text-gray-600 mt-1">
                          <strong>Treatment:</strong> {fracture.treatment}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="education" className="space-y-4">
                <div>
                  <h4 className="font-semibold text-sm mb-2">Key Learning Points</h4>
                  <div className="space-y-2">
                    {FEMUR_EDUCATIONAL_CONTENT.basicAnatomy.map((point, index) => (
                      <div key={index} className="p-2 bg-purple-50 rounded text-xs">
                        <div className="text-purple-700">{point}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Information Panel */}
      <div className="absolute bottom-4 left-4 z-40">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-3">
            <h4 className="font-semibold text-sm mb-2">Interactive Controls</h4>
            <div className="text-xs text-gray-600 space-y-1">
              <div>• Click blue dots for anatomical information</div>
              <div>• Drag to rotate • Scroll to zoom • Right-click to pan</div>
              <div>• Use tabs to toggle muscle/vascular features</div>
              <div>• Press space to pause/resume rotation</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Selected Hotspot Details */}
      <AnimatePresence>
        {selectedHotspot && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 w-80 z-40"
          >
            <Card className="bg-white/95 backdrop-blur-sm shadow-xl">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{selectedHotspot.data.name}</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedHotspot(null)}
                  >
                    ×
                  </Button>
                </div>
                <Badge variant="outline" className="w-fit">
                  {selectedHotspot.type}
                </Badge>
              </CardHeader>
              
              <CardContent>
                <p className="text-sm text-gray-700 mb-3">{selectedHotspot.data.description}</p>
                <div className="p-3 bg-gray-50 rounded">
                  <h5 className="font-medium text-sm mb-2">Clinical Significance</h5>
                  <p className="text-sm text-gray-600">{selectedHotspot.data.significance}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

PhotorealisticFemurModel.displayName = 'PhotorealisticFemurModel';

export default PhotorealisticFemurModel;
