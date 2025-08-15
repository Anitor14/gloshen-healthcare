import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Switch } from '../ui/switch';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { 
  Shield, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  Settings,
  TrendingUp,
  TrendingDown,
  Zap
} from 'lucide-react';
import { Factor } from '../../types/cascadeTypes';

interface InhibitorState {
  id: string;
  name: string;
  level: number;
  isActive: boolean;
  effectiveness: number;
  description: string;
  icon: React.ReactNode;
  color: string;
}

interface RegulatoryControlPanelProps {
  factors: Factor[];
  onInhibitorChange: (inhibitorId: string, level: number, isActive: boolean) => void;
  gameStarted: boolean;
  className?: string;
}

const RegulatoryControlPanel: React.FC<RegulatoryControlPanelProps> = ({
  factors,
  onInhibitorChange,
  gameStarted,
  className = ''
}) => {
  const [inhibitors, setInhibitors] = useState<InhibitorState[]>([
    {
      id: 'tfpi',
      name: 'TFPI',
      level: 50,
      isActive: true,
      effectiveness: 85,
      description: 'Tissue Factor Pathway Inhibitor - regulates extrinsic pathway',
      icon: <Shield className="h-4 w-4" />,
      color: 'from-green-500 to-emerald-600'
    },
    {
      id: 'antithrombin',
      name: 'Antithrombin III',
      level: 60,
      isActive: true,
      effectiveness: 90,
      description: 'Primary inhibitor of thrombin and factor Xa',
      icon: <Activity className="h-4 w-4" />,
      color: 'from-blue-500 to-cyan-600'
    },
    {
      id: 'protein_c',
      name: 'Protein C/S',
      level: 45,
      isActive: true,
      effectiveness: 75,
      description: 'Anticoagulant system - inactivates factors Va and VIIIa',
      icon: <Zap className="h-4 w-4" />,
      color: 'from-purple-500 to-violet-600'
    }
  ]);

  const [cascadeActivity, setCascadeActivity] = useState(0);
  const [thrombinGeneration, setThrombinGeneration] = useState(0);
  const [systemStatus, setSystemStatus] = useState<'balanced' | 'hypercoagulable' | 'hypocoagulable'>('balanced');

  // Calculate cascade activity based on placed factors and inhibitor levels
  useEffect(() => {
    if (!gameStarted) return;

    const placedFactors = factors.filter(factor => factor.isPlaced);
    const baseActivity = (placedFactors.length / factors.length) * 100;
    
    // Apply inhibitor effects
    const inhibitorEffect = inhibitors.reduce((effect, inhibitor) => {
      if (!inhibitor.isActive) return effect;
      return effect * (1 - (inhibitor.level / 100) * (inhibitor.effectiveness / 100));
    }, 1);

    const finalActivity = baseActivity * inhibitorEffect;
    setCascadeActivity(Math.round(finalActivity));
    
    // Calculate thrombin generation (simplified model)
    const thrombinLevel = Math.max(0, finalActivity - 20); // Threshold effect
    setThrombinGeneration(Math.round(thrombinLevel));

    // Determine system status
    if (finalActivity > 70) {
      setSystemStatus('hypercoagulable');
    } else if (finalActivity < 30) {
      setSystemStatus('hypocoagulable');
    } else {
      setSystemStatus('balanced');
    }
  }, [factors, inhibitors, gameStarted]);

  const handleInhibitorLevelChange = (inhibitorId: string, newLevel: number[]) => {
    setInhibitors(prev => prev.map(inhibitor => 
      inhibitor.id === inhibitorId 
        ? { ...inhibitor, level: newLevel[0] }
        : inhibitor
    ));
    onInhibitorChange(inhibitorId, newLevel[0], true);
  };

  const handleInhibitorToggle = (inhibitorId: string, isActive: boolean) => {
    setInhibitors(prev => prev.map(inhibitor => 
      inhibitor.id === inhibitorId 
        ? { ...inhibitor, isActive }
        : inhibitor
    ));
    const inhibitor = inhibitors.find(i => i.id === inhibitorId);
    if (inhibitor) {
      onInhibitorChange(inhibitorId, inhibitor.level, isActive);
    }
  };

  const getStatusIcon = () => {
    switch (systemStatus) {
      case 'balanced':
        return <CheckCircle className="h-5 w-5 text-green-400" />;
      case 'hypercoagulable':
        return <AlertTriangle className="h-5 w-5 text-red-400" />;
      case 'hypocoagulable':
        return <XCircle className="h-5 w-5 text-yellow-400" />;
      default:
        return <Settings className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusColor = () => {
    switch (systemStatus) {
      case 'balanced':
        return 'text-green-400';
      case 'hypercoagulable':
        return 'text-red-400';
      case 'hypocoagulable':
        return 'text-yellow-400';
      default:
        return 'text-gray-400';
    }
  };

  if (!gameStarted) {
    return (
      <Card className={`glassmorphic-card bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl ${className}`}>
        <CardContent className="p-6 text-center">
          <Settings className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <h3 className="text-lg font-semibold text-white mb-2">Regulatory Control System</h3>
          <p className="text-gray-300 text-sm">Start the game to access inhibitor controls</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`glassmorphic-card bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl ${className}`}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-white">
          <Shield className="h-5 w-5" />
          Regulatory Control System
          <Badge 
            variant="outline" 
            className={`ml-auto ${getStatusColor()} border-current`}
          >
            {getStatusIcon()}
            {systemStatus.charAt(0).toUpperCase() + systemStatus.slice(1)}
          </Badge>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* System Status Overview */}
        <div className="grid grid-cols-2 gap-4">
          <div className="glassmorphic-card bg-white/5 p-3 rounded-lg border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-300">Cascade Activity</span>
              <TrendingUp className="h-4 w-4 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-white mb-1">{cascadeActivity}%</div>
            <Progress value={cascadeActivity} className="h-2" />
          </div>
          
          <div className="glassmorphic-card bg-white/5 p-3 rounded-lg border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-300">Thrombin Generation</span>
              <TrendingDown className="h-4 w-4 text-red-400" />
            </div>
            <div className="text-2xl font-bold text-white mb-1">{thrombinGeneration}%</div>
            <Progress value={thrombinGeneration} className="h-2" />
          </div>
        </div>

        {/* Inhibitor Controls */}
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Inhibitor Management</h4>
          
          {inhibitors.map((inhibitor) => (
            <div key={inhibitor.id} className="glassmorphic-card bg-white/5 p-4 rounded-lg border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-lg bg-gradient-to-r ${inhibitor.color}`}>
                    {inhibitor.icon}
                  </div>
                  <div>
                    <h5 className="font-semibold text-white">{inhibitor.name}</h5>
                    <p className="text-xs text-gray-400">{inhibitor.description}</p>
                  </div>
                </div>
                <Switch
                  checked={inhibitor.isActive}
                  onCheckedChange={(checked) => handleInhibitorToggle(inhibitor.id, checked)}
                />
              </div>
              
              {inhibitor.isActive && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">Activity Level</span>
                    <span className="text-sm font-semibold text-white">{inhibitor.level}%</span>
                  </div>
                  <Slider
                    value={[inhibitor.level]}
                    onValueChange={(value) => handleInhibitorLevelChange(inhibitor.id, value)}
                    max={100}
                    min={0}
                    step={5}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>Low</span>
                    <span>High</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Clinical Scenarios */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Pathological Conditions</h4>
          
          <div className="grid grid-cols-1 gap-2">
            <Button
              variant="outline"
              size="sm"
              className="justify-start text-left h-auto p-3 border-red-400/30 hover:bg-red-500/10"
              onClick={() => {
                // Simulate Factor V Leiden mutation
                handleInhibitorToggle('protein_c', false);
              }}
            >
              <AlertTriangle className="h-4 w-4 mr-2 text-red-400" />
              <div>
                <div className="font-semibold text-red-400">Factor V Leiden</div>
                <div className="text-xs text-gray-400">Protein C resistance</div>
              </div>
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="justify-start text-left h-auto p-3 border-yellow-400/30 hover:bg-yellow-500/10"
              onClick={() => {
                // Simulate Antithrombin deficiency
                setInhibitors(prev => prev.map(inhibitor => 
                  inhibitor.id === 'antithrombin' 
                    ? { ...inhibitor, level: 20, isActive: true }
                    : inhibitor
                ));
              }}
            >
              <XCircle className="h-4 w-4 mr-2 text-yellow-400" />
              <div>
                <div className="font-semibold text-yellow-400">AT III Deficiency</div>
                <div className="text-xs text-gray-400">Reduced antithrombin activity</div>
              </div>
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="justify-start text-left h-auto p-3 border-green-400/30 hover:bg-green-500/10"
              onClick={() => {
                // Reset to normal levels
                setInhibitors(prev => prev.map(inhibitor => ({
                  ...inhibitor,
                  level: inhibitor.id === 'tfpi' ? 50 : inhibitor.id === 'antithrombin' ? 60 : 45,
                  isActive: true
                })));
              }}
            >
              <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
              <div>
                <div className="font-semibold text-green-400">Normal Hemostasis</div>
                <div className="text-xs text-gray-400">Restore balanced state</div>
              </div>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RegulatoryControlPanel;