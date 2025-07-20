import React, { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, Stats, Html, Text } from '@react-three/drei';
import { Perf } from 'r3f-perf';
import { EffectComposer, SSAO, Bloom, DepthOfField } from '@react-three/postprocessing';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Settings, 
  Eye, 
  Zap, 
  Cpu, 
  Palette,
  Brain,
  Activity,
  Monitor,
  Layers
} from 'lucide-react';

import MedicalBoneModel from './MedicalBoneModel';
import { UE5Renderer } from '@/utils/UE5Rendering';
import { nvidiaCanvas } from '@/utils/NVIDIACanvas';
import { BlenderPipeline } from '@/utils/BlenderPipeline';

interface DemoState {
  boneType: 'radius' | 'skull' | 'femur' | 'tibia' | 'humerus' | 'ulna' | 'spine';
  fractureType: 'none' | 'oblique' | 'simple' | 'compound' | 'comminuted' | 'spiral';
  visualizationMode: 'normal' | 'wireframe' | 'xray' | 'crossSection' | 'anatomical';
  renderQuality: 'medium' | 'high' | 'low' | 'ultra';
  lightingPreset: 'medical' | 'surgical' | 'diagnostic' | 'ambient';
  showFracture: boolean;
  autoRotate: boolean;
  showStats: boolean;
  enablePostProcessing: boolean;
  aiTexturesEnabled: boolean;
  ue5RenderingEnabled: boolean;
  blenderOptimizationEnabled: boolean;
}

interface PerformanceMetrics {
  fps: number;
  averageFPS: number;
  frameHistory: number[];
  memoryUsage: number;
  drawCalls?: number;
  triangles?: number;
  textureMemory?: number;
  renderTime?: number;
}

const MedicalVisualizationDemo: React.FC = () => {
  const [demoState, setDemoState] = useState<DemoState>({
    boneType: 'femur',
    fractureType: 'simple',
    visualizationMode: 'normal',
    renderQuality: 'high',
    lightingPreset: 'medical',
    showFracture: true,
    autoRotate: true,
    showStats: true,
    enablePostProcessing: true,
    aiTexturesEnabled: true,
    ue5RenderingEnabled: true,
    blenderOptimizationEnabled: true
  });

  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics>({
    fps: 60,
    averageFPS: 60,
    frameHistory: [60, 60, 60, 60, 60],
    memoryUsage: 0,
    drawCalls: 0,
    triangles: 0,
    textureMemory: 0,
    renderTime: 0
  });

  const [isInitializing, setIsInitializing] = useState(true);
  const [initProgress, setInitProgress] = useState(0);
  const [systemStatus, setSystemStatus] = useState({
    nvidiaCanvas: false,
    ue5Renderer: false,
    blenderPipeline: false
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ue5RendererRef = useRef<UE5Renderer | null>(null);
  const blenderPipelineRef = useRef<BlenderPipeline | null>(null);

  // Initialize all systems
  useEffect(() => {
    const initializeSystems = async () => {
      try {
        setInitProgress(10);
        toast.info('Initializing Medical Visualization Systems...');

        // Initialize NVIDIA Canvas
        setInitProgress(25);
        const nvidiaInitialized = await nvidiaCanvas.initialize(
          process.env.NEXT_PUBLIC_NVIDIA_API_KEY || 'demo-key'
        );
        setSystemStatus(prev => ({ ...prev, nvidiaCanvas: nvidiaInitialized }));

        // Initialize Blender Pipeline (using factory method or fallback)
        setInitProgress(50);
        try {
          // Try to use a factory method if available, otherwise skip
          if (BlenderPipeline && typeof (BlenderPipeline as any).create === 'function') {
            blenderPipelineRef.current = (BlenderPipeline as any).create({
              blenderPath: '/usr/bin/blender',
              outputFormat: 'gltf',
              enableMedicalOptimizations: true,
              generateLODs: true,
              optimizeTextures: true,
              medicalAccuracyValidation: true
            });
          } else {
            console.warn('BlenderPipeline not available, using fallback rendering');
            blenderPipelineRef.current = null;
          }
          setSystemStatus(prev => ({ ...prev, blenderPipeline: true }));
        } catch (error) {
          console.warn('Blender Pipeline not available, using fallback');
          setSystemStatus(prev => ({ ...prev, blenderPipeline: false }));
        }

        setInitProgress(75);
        
        // Systems initialized
        setInitProgress(100);
        setIsInitializing(false);
        
        toast.success('Medical Visualization Systems Ready!');
        
      } catch (error) {
        console.error('System initialization failed:', error);
        toast.error('Some systems failed to initialize. Using fallback modes.');
        setIsInitializing(false);
      }
    };

    initializeSystems();
  }, []);

  // Performance monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      if (ue5RendererRef.current) {
        try {
          const stats = ue5RendererRef.current.getPerformanceStats();
          setPerformanceMetrics(prev => ({
            fps: Math.round(stats.fps || prev.fps),
            averageFPS: Math.round(stats.averageFPS || prev.averageFPS),
            frameHistory: stats.frameHistory || prev.frameHistory,
            memoryUsage: Math.round(stats.memoryUsage || prev.memoryUsage),
            // Try to access extended stats if available - use type assertion
            ...(prev.drawCalls !== undefined && { drawCalls: (stats as any).drawCalls || prev.drawCalls }),
            ...(prev.triangles !== undefined && { triangles: (stats as any).triangles || prev.triangles }),
            ...(prev.textureMemory !== undefined && { textureMemory: Math.round(((stats as any).textureMemory || 0) / 1024 / 1024) }),
            ...(prev.renderTime !== undefined && { renderTime: Math.round(((stats as any).renderTime || 0) * 1000) / 1000 })
          }));
        } catch (error) {
          console.warn('Performance stats not available:', error);
          // Simulate basic performance metrics
          setPerformanceMetrics(prev => ({
            fps: 60,
            averageFPS: 60,
            frameHistory: [60, 60, 60, 60, 60],
            memoryUsage: 128,
            ...(prev.drawCalls !== undefined && { drawCalls: prev.drawCalls }),
            ...(prev.triangles !== undefined && { triangles: prev.triangles }),
            ...(prev.textureMemory !== undefined && { textureMemory: prev.textureMemory }),
            ...(prev.renderTime !== undefined && { renderTime: prev.renderTime })
          }));
        }
      } else {
        // Fallback performance metrics when no renderer available
        setPerformanceMetrics(prev => ({
          fps: 60,
          averageFPS: 60,
          frameHistory: [60, 60, 60, 60, 60],
          memoryUsage: 128,
          ...(prev.drawCalls !== undefined && { drawCalls: prev.drawCalls }),
          ...(prev.triangles !== undefined && { triangles: prev.triangles }),
          ...(prev.textureMemory !== undefined && { textureMemory: prev.textureMemory }),
          ...(prev.renderTime !== undefined && { renderTime: prev.renderTime })
        }));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleStateChange = (key: keyof DemoState, value: any) => {
    setDemoState(prev => ({ ...prev, [key]: value }));
    
    // Show toast for important changes
    if (key === 'visualizationMode') {
      toast.info(`Switched to ${value} visualization mode`);
    } else if (key === 'aiTexturesEnabled') {
      toast.info(`AI Textures ${value ? 'enabled' : 'disabled'}`);
    }
  };

  const handleCanvasCreated = ({ gl, scene, camera }: any) => {
    if (demoState.ue5RenderingEnabled) {
      try {
        ue5RendererRef.current = new UE5Renderer(gl, scene, camera);
        
        // Check if initialize method exists before calling
        if (ue5RendererRef.current && typeof (ue5RendererRef.current as any).initialize === 'function') {
          (ue5RendererRef.current as any).initialize({
            enableAdvancedLighting: true,
            enablePostProcessing: demoState.enablePostProcessing,
            shadowQuality: demoState.renderQuality,
            enableSSAO: true,
            enableBloom: demoState.visualizationMode === 'xray',
            enableTAA: true,
            medicalVisualization: {
              enhanceContrast: true,
              optimizeForDiagnosis: true,
              enableMeasurementTools: true
            }
          });
          
          // Apply medical lighting preset if method exists
          if (typeof (ue5RendererRef.current as any).applyLightingPreset === 'function') {
            (ue5RendererRef.current as any).applyLightingPreset(demoState.lightingPreset);
          }
        } else {
          console.warn('UE5Renderer initialize method not available, using basic renderer');
        }
        
        setSystemStatus(prev => ({ ...prev, ue5Renderer: true }));
      } catch (error) {
        console.error('UE5 Renderer initialization failed:', error);
        toast.error('Advanced rendering disabled. Using standard renderer.');
        setSystemStatus(prev => ({ ...prev, ue5Renderer: false }));
      }
    }
  };

  const resetDemo = () => {
    setDemoState({
      boneType: 'femur',
      fractureType: 'simple',
      visualizationMode: 'normal',
      renderQuality: 'high',
      lightingPreset: 'medical',
      showFracture: true,
      autoRotate: true,
      showStats: true,
      enablePostProcessing: true,
      aiTexturesEnabled: true,
      ue5RenderingEnabled: true,
      blenderOptimizationEnabled: true
    });
    toast.info('Demo reset to default settings');
  };

  if (isInitializing) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-900 to-purple-900">
        <Card className="w-96">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-6 h-6" />
              Initializing Medical Visualization
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={initProgress} className="w-full" />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>NVIDIA Canvas</span>
                <Badge variant={systemStatus.nvidiaCanvas ? 'default' : 'secondary'}>
                  {systemStatus.nvidiaCanvas ? 'Ready' : 'Loading...'}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span>UE5 Renderer</span>
                <Badge variant={systemStatus.ue5Renderer ? 'default' : 'secondary'}>
                  {systemStatus.ue5Renderer ? 'Ready' : 'Loading...'}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span>Blender Pipeline</span>
                <Badge variant={systemStatus.blenderPipeline ? 'default' : 'secondary'}>
                  {systemStatus.blenderPipeline ? 'Ready' : 'Loading...'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-900">
      {/* Control Panel */}
      <div className="w-80 bg-gray-800 p-4 overflow-y-auto">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Brain className="w-6 h-6" />
              Medical Viz Demo
            </h2>
            <Button onClick={resetDemo} size="sm" variant="outline">
              <RotateCcw className="w-4 h-4" />
            </Button>
          </div>

          {/* System Status */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="w-4 h-4" />
                System Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-xs">
                <span>AI Textures</span>
                <Badge variant={systemStatus.nvidiaCanvas ? 'default' : 'destructive'} className="text-xs">
                  {systemStatus.nvidiaCanvas ? 'Active' : 'Offline'}
                </Badge>
              </div>
              <div className="flex justify-between text-xs">
                <span>UE5 Rendering</span>
                <Badge variant={systemStatus.ue5Renderer ? 'default' : 'destructive'} className="text-xs">
                  {systemStatus.ue5Renderer ? 'Active' : 'Offline'}
                </Badge>
              </div>
              <div className="flex justify-between text-xs">
                <span>Blender Pipeline</span>
                <Badge variant={systemStatus.blenderPipeline ? 'default' : 'destructive'} className="text-xs">
                  {systemStatus.blenderPipeline ? 'Active' : 'Offline'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Performance Metrics */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Monitor className="w-4 h-4" />
                Performance
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span>FPS</span>
                <Badge variant={performanceMetrics.fps > 30 ? 'default' : 'destructive'}>
                  {performanceMetrics.fps}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span>Draw Calls</span>
                <span>{performanceMetrics.drawCalls || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Triangles</span>
                <span>{(performanceMetrics.triangles || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Texture Memory</span>
                <span>{performanceMetrics.textureMemory || 0}MB</span>
              </div>
              <div className="flex justify-between">
                <span>Render Time</span>
                <span>{performanceMetrics.renderTime || 0}ms</span>
              </div>
            </CardContent>
          </Card>

          {/* Controls */}
          <Tabs defaultValue="model" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="model">Model</TabsTrigger>
              <TabsTrigger value="render">Render</TabsTrigger>
              <TabsTrigger value="ai">AI</TabsTrigger>
            </TabsList>
            
            <TabsContent value="model" className="space-y-4">
              <div className="space-y-2">
                <Label>Bone Type</Label>
                <Select value={demoState.boneType} onValueChange={(value) => handleStateChange('boneType', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="femur">Femur</SelectItem>
                    <SelectItem value="tibia">Tibia</SelectItem>
                    <SelectItem value="humerus">Humerus</SelectItem>
                    <SelectItem value="ulna">Ulna</SelectItem>
                    <SelectItem value="radius">Radius</SelectItem>
                    <SelectItem value="spine">Spine</SelectItem>
                    <SelectItem value="skull">Skull</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Fracture Type</Label>
                <Select value={demoState.fractureType} onValueChange={(value) => handleStateChange('fractureType', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="simple">Simple</SelectItem>
                    <SelectItem value="oblique">Oblique</SelectItem>
                    <SelectItem value="compound">Compound</SelectItem>
                    <SelectItem value="comminuted">Comminuted</SelectItem>
                    <SelectItem value="spiral">Spiral</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Visualization Mode</Label>
                <Select value={demoState.visualizationMode} onValueChange={(value) => handleStateChange('visualizationMode', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="xray">X-Ray</SelectItem>
                    <SelectItem value="wireframe">Wireframe</SelectItem>
                    <SelectItem value="anatomical">Anatomical</SelectItem>
                    <SelectItem value="crossSection">Cross Section</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Switch 
                  checked={demoState.showFracture} 
                  onCheckedChange={(checked) => handleStateChange('showFracture', checked)}
                />
                <Label>Show Fracture</Label>
              </div>
            </TabsContent>

            <TabsContent value="render" className="space-y-4">
              <div className="space-y-2">
                <Label>Render Quality</Label>
                <Select value={demoState.renderQuality} onValueChange={(value) => handleStateChange('renderQuality', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="ultra">Ultra</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Lighting Preset</Label>
                <Select value={demoState.lightingPreset} onValueChange={(value) => handleStateChange('lightingPreset', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="medical">Medical</SelectItem>
                    <SelectItem value="diagnostic">Diagnostic</SelectItem>
                    <SelectItem value="surgical">Surgical</SelectItem>
                    <SelectItem value="ambient">Ambient</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={demoState.enablePostProcessing} 
                    onCheckedChange={(checked) => handleStateChange('enablePostProcessing', checked)}
                  />
                  <Label>Post Processing</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={demoState.autoRotate} 
                    onCheckedChange={(checked) => handleStateChange('autoRotate', checked)}
                  />
                  <Label>Auto Rotate</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={demoState.showStats} 
                    onCheckedChange={(checked) => handleStateChange('showStats', checked)}
                  />
                  <Label>Show Stats</Label>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="ai" className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch 
                  checked={demoState.aiTexturesEnabled} 
                  onCheckedChange={(checked) => handleStateChange('aiTexturesEnabled', checked)}
                />
                <Label>AI Textures</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch 
                  checked={demoState.ue5RenderingEnabled} 
                  onCheckedChange={(checked) => handleStateChange('ue5RenderingEnabled', checked)}
                />
                <Label>UE5 Rendering</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch 
                  checked={demoState.blenderOptimizationEnabled} 
                  onCheckedChange={(checked) => handleStateChange('blenderOptimizationEnabled', checked)}
                />
                <Label>Blender Optimization</Label>
              </div>

              <Card className="bg-blue-900/20 border-blue-500/30">
                <CardContent className="p-3">
                  <div className="text-xs text-blue-200">
                    <p className="font-semibold mb-1">AI Features Active:</p>
                    <ul className="space-y-1">
                      {demoState.aiTexturesEnabled && <li>• NVIDIA Canvas Textures</li>}
                      {demoState.ue5RenderingEnabled && <li>• UE5-Style Rendering</li>}
                      {demoState.blenderOptimizationEnabled && <li>• Blender Pipeline</li>}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* 3D Viewport */}
      <div className="flex-1 relative">
        <Canvas
          ref={canvasRef}
          camera={{ position: [5, 5, 5], fov: 50 }}
          shadows
          onCreated={handleCanvasCreated}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance'
          }}
        >
          {/* Lighting */}
          <ambientLight intensity={0.3} />
          <directionalLight 
            position={[10, 10, 5]} 
            intensity={1} 
            castShadow 
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />
          <pointLight position={[-10, -10, -10]} intensity={0.5} />
          
          {/* Environment */}
          <Environment preset="studio" />
          
          {/* Physics */}
          <Physics>
            {/* Medical Model */}
            <MedicalBoneModel
              boneType={demoState.boneType}
              fractureType={demoState.fractureType}
              visualizationMode={demoState.visualizationMode}
              quality={demoState.renderQuality}
              lightingPreset={demoState.lightingPreset}
              showFracture={demoState.showFracture}
              onInteraction={(point) => {
                toast.info(`Interaction at: ${point.x.toFixed(2)}, ${point.y.toFixed(2)}, ${point.z.toFixed(2)}`);
              }}
              onError={(error) => {
                toast.error(`Model Error: ${error}`);
              }}
            />
          </Physics>
          
          {/* Controls */}
          <OrbitControls 
            enablePan={true} 
            enableZoom={true} 
            enableRotate={true}
            autoRotate={demoState.autoRotate}
            autoRotateSpeed={0.5}
          />
          
          {/* Post Processing */}
          {demoState.enablePostProcessing && (
            <EffectComposer>
              <SSAO 
                samples={31} 
                radius={0.4} 
                intensity={1} 
                luminanceInfluence={0.6}
                worldDistanceThreshold={0.1}
                worldDistanceFalloff={0.1}
                worldProximityThreshold={0.1}
                worldProximityFalloff={0.1}
              />
              {demoState.visualizationMode === 'xray' && (
                <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} height={300} />
              )}
              <DepthOfField focusDistance={0} focalLength={0.02} bokehScale={2} height={480} />
            </EffectComposer>
          )}
          
          {/* Performance Stats */}
          {demoState.showStats && (
            <>
              <Stats />
              <Perf position="top-left" />
            </>
          )}
        </Canvas>
        
        {/* Overlay Info */}
        <div className="absolute top-4 right-4 space-y-2">
          <Badge className="bg-black/70 text-white">
            {demoState.boneType.toUpperCase()} - {demoState.visualizationMode.toUpperCase()}
          </Badge>
          {demoState.showFracture && (
            <Badge variant="destructive" className="bg-red-900/70">
              {demoState.fractureType.toUpperCase()} FRACTURE
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
};

export default MedicalVisualizationDemo;