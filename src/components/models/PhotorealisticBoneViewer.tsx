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
  Settings,
  Volume2,
  VolumeX
} from 'lucide-react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { BoneData } from './BonesCatalog';
import { EnhancedBoneData } from './UniversalBoneModel';
import { ENHANCED_BONE_DATABASE } from './EnhancedBoneData';
import UniversalBoneModel from './UniversalBoneModel';
import { useTheme } from '@/contexts/ThemeContext';
import { useSound } from '@/contexts/SoundContext';

// Performance monitoring component
const PerformanceMonitor: React.FC<{ onPerformanceChange: (fps: number) => void }> = memo(({ onPerformanceChange }) => {
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());

  useFrame(() => {
    frameCount.current++;
    const currentTime = performance.now();
    
    if (currentTime - lastTime.current >= 1000) {
      const fps = frameCount.current;
      onPerformanceChange(fps);
      frameCount.current = 0;
      lastTime.current = currentTime;
    }
  });

  return null;
});

PerformanceMonitor.displayName = 'PerformanceMonitor';

// Enhanced control panel
interface ControlPanelProps {
  boneData: EnhancedBoneData;
  boneId: string;
  showHotspots: Record<string, boolean>;
  showMuscles: boolean;
  showVascular: boolean;
  showLigaments: boolean;
  isRotating: boolean;
  currentTab: string;
  fps: number;
  onToggleHotspots: (type: string) => void;
  onToggleMuscles: () => void;
  onToggleVascular: () => void;
  onToggleLigaments: () => void;
  onToggleRotation: () => void;
  onTabChange: (tab: string) => void;
  onReset: () => void;
  getFractureClassification: (boneType: string) => any[];
  getImagingProtocol: (boneType: string) => any;
}

const ControlPanel: React.FC<ControlPanelProps> = memo(({
  boneData,
  boneId,
  showHotspots,
  showMuscles,
  showVascular,
  showLigaments,
  isRotating,
  currentTab,
  fps,
  onToggleHotspots,
  onToggleMuscles,
  onToggleVascular,
  onToggleLigaments,
  onToggleRotation,
  onTabChange,
  onReset,
  getFractureClassification,
  getImagingProtocol
}) => {
  const { theme } = useTheme();
  const { playClickSound, isSoundEnabled, toggleSound } = useSound();

  const handleButtonClick = (action: () => void) => {
    playClickSound();
    action();
  };

  return (
    <Card className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm shadow-xl border border-gray-200 dark:border-gray-700">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl text-blue-600 dark:text-blue-400 flex items-center">
            <BookOpen className="w-5 h-5 mr-2" />
            {boneData.name}
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="text-xs">
              {fps} FPS
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleButtonClick(toggleSound)}
            >
              {isSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </Button>
          </div>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {boneData.description}
        </p>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Tab Navigation */}
        <Tabs value={currentTab} onValueChange={onTabChange}>
          <TabsList className="grid w-full grid-cols-4 bg-gray-100 dark:bg-gray-800">
            <TabsTrigger value="anatomy" className="flex items-center space-x-1 text-xs">
              <BookOpen className="w-3 h-3" />
              <span>ANATOMY</span>
            </TabsTrigger>
            <TabsTrigger value="muscles" className="flex items-center space-x-1 text-xs">
              <Activity className="w-3 h-3" />
              <span>MUSCLES</span>
            </TabsTrigger>
            <TabsTrigger value="clinical" className="flex items-center space-x-1 text-xs">
              <Stethoscope className="w-3 h-3" />
              <span>CLINICAL</span>
            </TabsTrigger>
            <TabsTrigger value="education" className="flex items-center space-x-1 text-xs">
              <GraduationCap className="w-3 h-3" />
              <span>EDUCATION</span>
            </TabsTrigger>
          </TabsList>

          {/* Content based on selected tab */}
          <div className="mt-4 h-64 overflow-y-auto">
            <TabsContent value="anatomy" className="space-y-3 mt-0">
              {/* Toggle controls */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <Button
                  variant={showHotspots.anatomy ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleButtonClick(() => onToggleHotspots('anatomy'))}
                  className="text-xs"
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Bony Features
                </Button>
                <Button
                  variant={showVascular ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleButtonClick(onToggleVascular)}
                  className="text-xs"
                >
                  <Activity className="w-3 h-3 mr-1" />
                  Vascular
                </Button>
              </div>

              {/* Bony Sulci */}
              <div>
                <h4 className="font-semibold text-sm mb-2 text-blue-700 dark:text-blue-300">Bony Sulci & Grooves</h4>
                <div className="space-y-2">
                  {boneData.bonySulci?.map((sulcus, index) => (
                    <div key={index} className="p-2 bg-blue-50 dark:bg-blue-950/30 rounded text-xs">
                      <div className="font-medium text-blue-800 dark:text-blue-200">{sulcus.name}</div>
                      <div className="text-blue-600 dark:text-blue-300 mb-1">{sulcus.description}</div>
                      <div className="text-xs text-gray-600 dark:text-gray-400 italic">{sulcus.significance}</div>
                      {sulcus.clinicalNote && (
                        <div className="text-xs text-red-600 dark:text-red-400 mt-1">
                          <strong>Clinical:</strong> {sulcus.clinicalNote}
                        </div>
                      )}
                    </div>
                  )) || <p className="text-xs text-gray-500">No bony sulci data available</p>}
                </div>
              </div>

              {/* Vascular Grooves */}
              {boneData.vascularGrooves && boneData.vascularGrooves.length > 0 && (
                <div>
                  <h4 className="font-semibold text-sm mb-2 text-red-700 dark:text-red-300">Vascular Grooves</h4>
                  <div className="space-y-2">
                    {boneData.vascularGrooves.slice(0, 3).map((groove, index) => (
                      <div key={index} className="p-2 bg-red-50 dark:bg-red-950/30 rounded text-xs">
                        <div className="font-medium text-red-800 dark:text-red-200">{groove.name}</div>
                        <div className="text-red-600 dark:text-red-300 mb-1">{groove.description}</div>
                        {groove.vessel && (
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            <strong>Vessel:</strong> {groove.vessel}
                          </div>
                        )}
                        {groove.pathology && (
                          <div className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                            <strong>Pathology:</strong> {groove.pathology}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Shaft Features */}
              {boneData.shaftFeatures && (
                <div>
                  <h4 className="font-semibold text-sm mb-2 text-green-700 dark:text-green-300">Shaft Features</h4>
                  <div className="space-y-2">
                    {boneData.shaftFeatures.slice(0, 3).map((feature, index) => (
                      <div key={index} className="p-2 bg-green-50 dark:bg-green-950/30 rounded text-xs">
                        <div className="font-medium text-green-800 dark:text-green-200">{feature.name}</div>
                        <div className="text-green-600 dark:text-green-300">{feature.description}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="muscles" className="space-y-3 mt-0">
              <div className="flex items-center justify-between mb-4">
                <Button
                  variant={showMuscles ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleButtonClick(onToggleMuscles)}
                  className="text-xs"
                >
                  {showMuscles ? <Eye className="w-3 h-3 mr-1" /> : <EyeOff className="w-3 h-3 mr-1" />}
                  Show Muscles
                </Button>
                <Button
                  variant={showLigaments ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleButtonClick(onToggleLigaments)}
                  className="text-xs"
                >
                  Ligaments
                </Button>
              </div>

              <div>
                <h4 className="font-semibold text-sm mb-2 text-purple-700 dark:text-purple-300">Muscle Attachments</h4>
                <div className="space-y-2">
                  {boneData.muscularAttachments?.slice(0, 5).map((muscle, index) => (
                    <div key={index} className="p-2 bg-purple-50 dark:bg-purple-950/30 rounded text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-medium text-purple-800 dark:text-purple-200">{muscle.name}</div>
                        <Badge 
                          variant="outline" 
                          className={`text-xs ${muscle.type === 'origin' ? 'border-orange-500 text-orange-700' : 'border-purple-500 text-purple-700'}`}
                        >
                          {muscle.type}
                        </Badge>
                      </div>
                      <div className="text-purple-600 dark:text-purple-300 mb-1">{muscle.attachment}</div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">{muscle.function}</div>
                      {muscle.innervation && (
                        <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                          <strong>Innervation:</strong> {muscle.innervation}
                        </div>
                      )}
                    </div>
                  )) || <p className="text-xs text-gray-500">No muscle attachment data available</p>}
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="clinical" className="space-y-3 mt-0">
              <div>
                <h4 className="font-semibold text-sm mb-2 text-red-700 dark:text-red-300">Common Pathologies</h4>
                <div className="space-y-2">
                  {boneData.clinicalCorrelations?.slice(0, 3).map((condition, index) => (
                    <div key={index} className="p-2 bg-red-50 dark:bg-red-950/30 rounded text-xs">
                      <div className="font-medium text-red-800 dark:text-red-200">{condition.condition}</div>
                      <div className="text-red-600 dark:text-red-300 mb-1">{condition.description}</div>
                      {condition.mechanism && (
                        <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                          <strong>Mechanism:</strong> {condition.mechanism}
                        </div>
                      )}
                      {condition.complications && (
                        <div className="text-xs text-orange-600 dark:text-orange-400 mb-1">
                          <strong>Complications:</strong> {condition.complications}
                        </div>
                      )}
                      {condition.treatment && (
                        <div className="text-xs text-blue-600 dark:text-blue-400">
                          <strong>Treatment:</strong> {condition.treatment}
                        </div>
                      )}
                      {condition.prognosis && (
                        <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                          <strong>Prognosis:</strong> {condition.prognosis}
                        </div>
                      )}
                    </div>
                  )) || <p className="text-xs text-gray-500">No clinical correlation data available</p>}
                </div>
              </div>

              {/* Fracture Classifications */}
              <div>
                <h4 className="font-semibold text-sm mb-3 text-orange-700 dark:text-orange-300">Fracture Classifications</h4>
                <div className="space-y-3">
                  {getFractureClassification(boneId).map((fracture, index) => (
                    <div key={index} className="p-3 bg-orange-50 dark:bg-orange-950/30 rounded border-l-4 border-orange-400">
                      <div className="font-medium text-orange-800 dark:text-orange-200 mb-2">{fracture.type}</div>
                      <div className="grid grid-cols-1 gap-2 text-xs">
                        {fracture.location && (
                          <div><strong className="text-gray-700 dark:text-gray-300">Location:</strong> <span className="text-gray-600 dark:text-gray-400">{fracture.location}</span></div>
                        )}
                        {fracture.mechanism && (
                          <div><strong className="text-gray-700 dark:text-gray-300">Mechanism:</strong> <span className="text-gray-600 dark:text-gray-400">{fracture.mechanism}</span></div>
                        )}
                        {fracture.classification && (
                          <div><strong className="text-blue-700 dark:text-blue-300">Classification:</strong> <span className="text-blue-600 dark:text-blue-400">{fracture.classification}</span></div>
                        )}
                        {fracture.treatment && (
                          <div><strong className="text-green-700 dark:text-green-300">Treatment:</strong> <span className="text-green-600 dark:text-green-400">{fracture.treatment}</span></div>
                        )}
                        {fracture.complications && (
                          <div><strong className="text-red-700 dark:text-red-300">Complications:</strong> <span className="text-red-600 dark:text-red-400">{fracture.complications}</span></div>
                        )}
                        {fracture.prognosis && (
                          <div><strong className="text-purple-700 dark:text-purple-300">Prognosis:</strong> <span className="text-purple-600 dark:text-purple-400">{fracture.prognosis}</span></div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Imaging Protocol */}
              <div>
                <h4 className="font-semibold text-sm mb-2 text-blue-700 dark:text-blue-300">Imaging Protocol</h4>
                <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded">
                  {(() => {
                    const protocol = getImagingProtocol(boneId);
                    return (
                      <div className="space-y-2 text-xs">
                        {protocol.xray && (
                          <div>
                            <strong className="text-blue-800 dark:text-blue-200">X-ray Views:</strong>
                            <ul className="ml-3 mt-1 space-y-1">
                              {protocol.xray.map((view: string, idx: number) => (
                                <li key={idx} className="text-blue-600 dark:text-blue-400">• {view}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {protocol.ct && (
                          <div><strong className="text-blue-800 dark:text-blue-200">CT:</strong> <span className="text-blue-600 dark:text-blue-400">{protocol.ct}</span></div>
                        )}
                        {protocol.mri && (
                          <div><strong className="text-blue-800 dark:text-blue-200">MRI:</strong> <span className="text-blue-600 dark:text-blue-400">{protocol.mri}</span></div>
                        )}
                        {protocol.nuclear && (
                          <div><strong className="text-blue-800 dark:text-blue-200">Nuclear Medicine:</strong> <span className="text-blue-600 dark:text-blue-400">{protocol.nuclear}</span></div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Matrix Composition */}
              {boneData.matrixComposition && (
                <div>
                  <h4 className="font-semibold text-sm mb-2 text-orange-700 dark:text-orange-300">Matrix Composition</h4>
                  <div className="space-y-2">
                    <div className="p-2 bg-orange-50 dark:bg-orange-950/30 rounded text-xs">
                      <div className="font-medium text-orange-800 dark:text-orange-200">Compact Bone</div>
                      <div className="text-orange-600 dark:text-orange-300">{boneData.matrixComposition.compactBone}</div>
                    </div>
                    <div className="p-2 bg-orange-50 dark:bg-orange-950/30 rounded text-xs">
                      <div className="font-medium text-orange-800 dark:text-orange-200">Cancellous Bone</div>
                      <div className="text-orange-600 dark:text-orange-300">{boneData.matrixComposition.cancellous}</div>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="education" className="space-y-3 mt-0">
              <div>
                <h4 className="font-semibold text-sm mb-2 text-green-700 dark:text-green-300">Basic Anatomy</h4>
                <div className="space-y-2">
                  {boneData.educationalContent?.basicAnatomy?.slice(0, 3).map((point, index) => (
                    <div key={index} className="p-2 bg-green-50 dark:bg-green-950/30 rounded text-xs">
                      <div className="text-green-700 dark:text-green-300">{point}</div>
                    </div>
                  )) || <p className="text-xs text-gray-500">No educational content available</p>}
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-sm mb-2 text-blue-700 dark:text-blue-300">Clinical Relevance</h4>
                <div className="space-y-2">
                  {boneData.educationalContent?.clinicalRelevance?.slice(0, 2).map((point, index) => (
                    <div key={index} className="p-2 bg-blue-50 dark:bg-blue-950/30 rounded text-xs">
                      <div className="text-blue-700 dark:text-blue-300">{point}</div>
                    </div>
                  )) || <p className="text-xs text-gray-500">No clinical relevance data available</p>}
                </div>
              </div>

              {/* Biomechanics */}
              {boneData.biomechanics && (
                <div>
                  <h4 className="font-semibold text-sm mb-2 text-purple-700 dark:text-purple-300">Biomechanics</h4>
                  <div className="p-2 bg-purple-50 dark:bg-purple-950/30 rounded text-xs">
                    <div className="text-purple-700 dark:text-purple-300 mb-1">
                      <strong>Load Bearing:</strong> {boneData.biomechanics.loadBearing}
                    </div>
                    <div className="text-purple-700 dark:text-purple-300">
                      <strong>Stress Distribution:</strong> {boneData.biomechanics.stressDistribution}
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>
          </div>
        </Tabs>

        {/* Control buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-gray-700">
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleButtonClick(onToggleRotation)}
              className="text-xs"
            >
              {isRotating ? <Pause className="w-3 h-3 mr-1" /> : <Play className="w-3 h-3 mr-1" />}
              {isRotating ? 'Pause' : 'Rotate'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleButtonClick(onReset)}
              className="text-xs"
            >
              <RotateCcw className="w-3 h-3 mr-1" />
              Reset
            </Button>
          </div>
          
          <div className="flex space-x-1">
            <Button variant="ghost" size="sm" className="text-xs">
              <Download className="w-3 h-3" />
            </Button>
            <Button variant="ghost" size="sm" className="text-xs">
              <Share2 className="w-3 h-3" />
            </Button>
            <Button variant="ghost" size="sm" className="text-xs">
              <Maximize2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

ControlPanel.displayName = 'ControlPanel';

// Information panel for user guidance
const InformationPanel: React.FC = memo(() => {
  return (
    <Card className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm">
      <CardContent className="p-3">
        <h4 className="font-semibold text-sm mb-2 text-gray-800 dark:text-gray-200">Interactive Controls</h4>
        <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
          <div>• Click colored dots for anatomical information</div>
          <div>• Drag to rotate • Scroll to zoom • Right-click to pan</div>
          <div>• Use tabs to toggle muscle/vascular features</div>
          <div>• Press space to pause/resume rotation</div>
          <div>• Use control panel to customize display</div>
        </div>
      </CardContent>
    </Card>
  );
});

InformationPanel.displayName = 'InformationPanel';

// Enhanced AnatomicalHotspot component with Float animations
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

// Enhanced MuscleAttachment component with animations
interface MuscleAttachmentProps {
  position: [number, number, number];
  name: string;
  type: 'origin' | 'insertion';
  attachment: string;
  function: string;
  visible: boolean;
  innervation?: string;
}

const MuscleAttachment: React.FC<MuscleAttachmentProps> = memo(({ 
  position, 
  name, 
  type, 
  attachment,
  function: muscleFunction,
  visible,
  innervation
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
            {innervation && (
              <div className="text-xs text-green-300 mt-1">
                <strong>Innervation:</strong> {innervation}
              </div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
});

MuscleAttachment.displayName = 'MuscleAttachment';

// Main photorealistic bone viewer component
interface PhotorealisticBoneViewerProps {
  boneId: string;
  onBack?: () => void;
}

const PhotorealisticBoneViewer: React.FC<PhotorealisticBoneViewerProps> = memo(({ boneId, onBack }) => {
  const { theme } = useTheme();
  const { playClickSound } = useSound();
  
  // State management
  const [currentTab, setCurrentTab] = useState('anatomy');
  const [showHotspots, setShowHotspots] = useState({
    anatomy: true,
    vascular: false,
    clinical: false
  });
  const [showMuscles, setShowMuscles] = useState(false);
  const [showVascular, setShowVascular] = useState(false);
  const [showLigaments, setShowLigaments] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<any>(null);
  const [isRotating, setIsRotating] = useState(true);
  const [fps, setFps] = useState(60);
  const [modelScale, setModelScale] = useState(1);
  const [rotation, setRotation] = useState({ x: 0, y: 0, z: 0 });
  const [displayMode, setDisplayMode] = useState('normal');
  const [showLabels, setShowLabels] = useState(false);
  const [interactionMode, setInteractionMode] = useState('orbit');
  
  // Get enhanced bone data
  const boneData = useMemo(() => {
    const enhanced = ENHANCED_BONE_DATABASE[boneId];
    if (enhanced && 'bonySulci' in enhanced) {
      return enhanced as EnhancedBoneData;
    }
    
    // Fallback to basic data with empty enhanced features
    return {
      id: boneId,
      name: `Enhanced ${boneId}`,
      category: 'unknown',
      description: 'Detailed bone model with anatomical features',
      clinicalSignificance: 'Clinical significance varies by bone type',
      anatomicalDetails: 'Detailed anatomical information',
      position: [0, 0, 0],
      scale: [1, 1, 1],
      rotation: [0, 0, 0],
      color: '#f4f1e8',
      educationalLevel: 'intermediate',
      specialties: ['anatomy', 'orthopedics'],
      bonySulci: [],
      vascularGrooves: [],
      shaftFeatures: [],
      ligamentalAttachments: [],
      muscularAttachments: [],
      majorParts: [],
      clinicalCorrelations: [],
      educationalContent: {
        basicAnatomy: [],
        clinicalRelevance: [],
        developmentalAnatomy: []
      },
      matrixComposition: {
        compactBone: 'Dense cortical bone providing structural support',
        cancellous: 'Trabecular bone for shock absorption',
        medullary: 'Central cavity containing bone marrow',
        periosteum: 'Outer membrane with blood supply',
        endosteum: 'Inner lining for bone remodeling'
      },
      biomechanics: {
        loadBearing: 'Supports body weight and muscle forces',
        stressDistribution: 'Distributes mechanical stress efficiently',
        failurePattern: 'Fails under excessive loading or fatigue'
      }
    } as EnhancedBoneData;
  }, [boneId]);

  // Enhanced geometry generation for better visual fidelity
  const generateEnhancedGeometry = useMemo(() => {
    if (!boneId) return null;
    
    // Create base geometry with enhanced detail levels
    const baseGeometry = new THREE.SphereGeometry(
      boneId === 'femur' ? 0.8 : 0.6,
      boneId === 'femur' ? 48 : 32,
      boneId === 'femur' ? 24 : 16
    );
    
    // Apply anatomical modifications based on bone type
    if (boneId === 'femur') {
      // Femur-specific shape modifications
      const positions = baseGeometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        const y = positions[i + 1];
        // Create characteristic femur neck curvature
        if (y > 0.3) {
          positions[i] *= 0.7; // Narrow the neck
          positions[i + 2] *= 0.7;
        }
        // Enhance condyles at the bottom
        if (y < -0.3) {
          positions[i] *= 1.3;
          positions[i + 2] *= 1.1;
        }
      }
      baseGeometry.attributes.position.needsUpdate = true;
    }
    
    // Compute normals for proper lighting
    baseGeometry.computeVertexNormals();
    baseGeometry.computeTangents();
    
    return baseGeometry;
  }, [boneId]);

  // Enhanced material with subsurface scattering simulation
  const enhancedBoneMaterial = useMemo(() => {
    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xfdf6e3),
      roughness: 0.7,
      metalness: 0.0,
      transmission: 0.1, // Slight translucency
      thickness: 0.5,
      envMapIntensity: 0.4,
      clearcoat: 0.1,
      clearcoatRoughness: 0.8,
    });
    
    // Add subtle color variation based on bone type
    if (boneId === 'femur') {
      material.color.setHex(0xf5f0e8); // Slightly warmer for femur
    }
    
    return material;
  }, [boneId]);

  // Enhanced fracture classification system
  const getFractureClassification = (boneType: string) => {
    const classifications = {
      femur: [
        {
          type: "Neck Fractures",
          subcervical: "Below femoral head",
          transcervical: "Through femoral neck", 
          basicervical: "At base of femoral neck",
          mechanism: "Low-energy fall in elderly, high-energy trauma in young",
          classification: "Garden Classification (I-IV based on displacement)",
          complications: "Avascular necrosis, nonunion, hardware failure"
        },
        {
          type: "Intertrochanteric Fractures",
          location: "Between greater and lesser trochanters",
          mechanism: "Low-energy fall, osteoporotic bone",
          classification: "AO/OTA 31-A1 to 31-A3",
          treatment: "Intramedullary nailing (gamma nail, PFNA)",
          prognosis: "Generally good healing potential"
        },
        {
          type: "Subtrochanteric Fractures", 
          location: "5cm below lesser trochanter",
          mechanism: "High-energy trauma, pathological",
          classification: "Russell-Taylor classification",
          treatment: "Long intramedullary nail",
          complications: "Delayed union, implant failure"
        },
        {
          type: "Shaft Fractures",
          location: "Mid-diaphysis",
          mechanism: "High-energy trauma, motor vehicle accidents",
          classification: "AO/OTA 32-A, B, C",
          treatment: "Antegrade/retrograde intramedullary nailing",
          complications: "Fat embolism, compartment syndrome"
        },
        {
          type: "Distal Femur Fractures",
          location: "Supracondylar/intercondylar region",
          mechanism: "High-energy trauma, elderly osteoporotic",
          classification: "AO/OTA 33-A, B, C",
          treatment: "Locking plate fixation, retrograde nail",
          complications: "Knee stiffness, nonunion, infection"
        }
      ],
      // Add other bone types...
    };
    
    return classifications[boneType as keyof typeof classifications] || [];
  };

  // Enhanced clinical correlation with imaging
  const getImagingProtocol = (boneType: string) => {
    const protocols = {
      femur: {
        xray: ["AP pelvis", "Lateral hip", "AP/Lateral femur"],
        ct: "For complex fractures, preoperative planning",
        mri: "Occult fractures, avascular necrosis assessment",
        nuclear: "Stress fractures, infection evaluation"
      }
    };
    
    return protocols[boneType as keyof typeof protocols] || {};
  };

  // Event handlers
  const handleHotspotClick = (data: any) => {
    playClickSound();
    setSelectedHotspot(data);
  };

  const handleToggleHotspots = (type: string) => {
    setShowHotspots(prev => ({ ...prev, [type]: !prev[type] }));
  };

  const handleToggleMuscles = () => setShowMuscles(!showMuscles);
  const handleToggleVascular = () => setShowVascular(!showVascular);
  const handleToggleLigaments = () => setShowLigaments(!showLigaments);
  const handleToggleRotation = () => setIsRotating(!isRotating);
  const handleTabChange = (tab: string) => setCurrentTab(tab);
  const handleReset = () => {
    setRotation({ x: 0, y: 0, z: 0 });
    setModelScale(1);
    setShowHotspots({ anatomy: true, vascular: false, clinical: false });
    setShowMuscles(false);
    setShowVascular(false);
    setShowLigaments(false);
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'Space':
          event.preventDefault();
          setIsRotating(prev => !prev);
          break;
        case 'KeyR':
          handleReset();
          break;
        case 'KeyM':
          setShowMuscles(prev => !prev);
          break;
        case 'KeyV':
          setShowVascular(prev => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handleReset]);

  return (
    <div className="h-screen w-full bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 relative overflow-hidden">
      {/* Header */}
      <div className="absolute top-4 left-4 right-4 z-50 flex justify-between items-start">
        <div className="flex space-x-2">
          {onBack && (
            <Button variant="outline" onClick={onBack} className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm">
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          )}
          <Badge variant="outline" className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm">
            Medical Grade 3D Model
          </Badge>
        </div>

        <div className="flex space-x-2">
          <Button
            variant="outline"
            onClick={() => setIsRotating(!isRotating)}
            className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm"
            size="sm"
          >
            {isRotating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
          <Button
            variant="outline"
            onClick={handleReset}
            className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm"
            size="sm"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* 3D Canvas */}
      <Suspense fallback={
        <div className="flex items-center justify-center h-full">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Loading photorealistic bone model...</p>
            <p className="text-xs text-gray-500 dark:text-gray-500">Generating anatomical features...</p>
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
          
          <UniversalBoneModel
            boneData={boneData}
            showHotspots={showHotspots}
            showMuscles={showMuscles}
            showVascular={showVascular}
            showLigaments={showLigaments}
            onHotspotClick={handleHotspotClick}
          />
          
          {/* Enhanced Anatomical Hotspots */}
          {boneData.bonySulci?.map((sulcus, index) => (
            <AnatomicalHotspot
              key={`sulcus-${index}`}
              position={sulcus.position as [number, number, number]}
              title={sulcus.name}
              description={sulcus.description}
              significance={sulcus.significance || 'Anatomical feature'}
              type="bony"
              visible={showHotspots.anatomy}
              onClick={() => handleHotspotClick({ type: 'anatomy', data: sulcus })}
            />
          ))}
          
          {boneData.vascularGrooves?.map((groove, index) => (
            <AnatomicalHotspot
              key={`vascular-${index}`}
              position={groove.position as [number, number, number]}
              title={groove.name}
              description={groove.description}
              significance={groove.significance || 'Vascular feature'}
              type="vascular"
              visible={showVascular}
              onClick={() => handleHotspotClick({ type: 'vascular', data: groove })}
            />
          ))}
          
          {boneData.majorParts?.map((part, index) => (
            <AnatomicalHotspot
              key={`part-${index}`}
              position={part.position as [number, number, number]}
              title={part.name}
              description={part.description}
              significance={part.significance}
              type="clinical"
              visible={showHotspots.clinical}
              onClick={() => handleHotspotClick({ type: 'clinical', data: part })}
            />
          ))}
          
          {/* Enhanced Muscle Attachments */}
          {showMuscles && boneData.muscularAttachments?.map((muscle, index) => (
            <MuscleAttachment
              key={`muscle-${index}`}
              position={muscle.position as [number, number, number]}
              name={muscle.name}
              type={muscle.type as 'origin' | 'insertion'}
              attachment={muscle.attachment}
              function={muscle.function}
              visible={showMuscles}
              innervation={muscle.innervation}
            />
          ))}
          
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

          <PerformanceMonitor onPerformanceChange={setFps} />
        </Canvas>
      </Suspense>

      {/* Control Panel */}
      <div className="absolute left-4 top-20 w-96 z-40 max-h-[calc(100vh-6rem)] overflow-y-auto">
        <ControlPanel
          boneData={boneData}
          boneId={boneId}
          showHotspots={showHotspots}
          showMuscles={showMuscles}
          showVascular={showVascular}
          showLigaments={showLigaments}
          isRotating={isRotating}
          currentTab={currentTab}
          fps={fps}
          onToggleHotspots={handleToggleHotspots}
          onToggleMuscles={() => setShowMuscles(prev => !prev)}
          onToggleVascular={() => setShowVascular(prev => !prev)}
          onToggleLigaments={() => setShowLigaments(prev => !prev)}
          onToggleRotation={() => setIsRotating(prev => !prev)}
          onTabChange={handleTabChange}
          onReset={handleReset}
          getFractureClassification={getFractureClassification}
          getImagingProtocol={getImagingProtocol}
        />
      </div>

      {/* Information Panel */}
      <div className="absolute bottom-4 left-4 z-40">
        <InformationPanel />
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
            <Card className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm shadow-xl border border-gray-200 dark:border-gray-700">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg text-gray-900 dark:text-white">{selectedHotspot.data?.name}</CardTitle>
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
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">{selectedHotspot.data?.description}</p>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded">
                  <h5 className="font-medium text-sm mb-2 text-gray-900 dark:text-white">Significance</h5>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{selectedHotspot.data?.significance}</p>
                </div>
                {selectedHotspot.data?.clinicalNote && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/30 rounded mt-3">
                    <h5 className="font-medium text-sm mb-2 text-red-800 dark:text-red-200">Clinical Note</h5>
                    <p className="text-sm text-red-600 dark:text-red-300">{selectedHotspot.data.clinicalNote}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

PhotorealisticBoneViewer.displayName = 'PhotorealisticBoneViewer';

export default PhotorealisticBoneViewer;
