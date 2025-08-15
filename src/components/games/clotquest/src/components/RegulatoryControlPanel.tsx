import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Slider } from '../ui/slider';
import { Progress } from '../ui/progress';
import { 
  Shield, 
  AlertTriangle, 
  Activity, 
  TrendingDown, 
  TrendingUp,
  Zap,
  Target,
  Settings
} from 'lucide-react';
import GlassmorphicCard from '../enhanced/GlassmorphicCard';
import { useToast } from '../../hooks/use-toast';

interface Inhibitor {
  id: string;
  name: string;
  fullName: string;
  description: string;
  normalLevel: number;
  currentLevel: number;
  minLevel: number;
  maxLevel: number;
  targetFactors: string[];
  color: string;
  icon: React.ReactNode;
  isActive: boolean;
}

interface RegulatoryControlPanelProps {
  gameStarted: boolean;
  onInhibitorChange: (inhibitorId: string, level: number) => void;
  cascadeActivity: number;
  thrombinGeneration: number;
}

const RegulatoryControlPanel: React.FC<RegulatoryControlPanelProps> = ({
  gameStarted,
  onInhibitorChange,
  cascadeActivity,
  thrombinGeneration
}) => {
  const { toast } = useToast();
  const [inhibitors, setInhibitors] = useState<Inhibitor[]>([
    {
      id: 'tfpi',
      name: 'TFPI',
      fullName: 'Tissue Factor Pathway Inhibitor',
      description: 'Inhibits Factor VIIa-TF complex and Factor Xa',
      normalLevel: 100,
      currentLevel: 100,
      minLevel: 0,
      maxLevel: 200,
      targetFactors: ['Factor VIIa', 'Factor Xa'],
      color: '#ef4444',
      icon: <Shield className="h-4 w-4" />,
      isActive: true
    },
    {
      id: 'antithrombin',
      name: 'AT-III',
      fullName: 'Antithrombin III',
      description: 'Primary inhibitor of thrombin and Factor Xa',
      normalLevel: 100,
      currentLevel: 100,
      minLevel: 0,
      maxLevel: 200,
      targetFactors: ['Thrombin', 'Factor Xa', 'Factor IXa'],
      color: '#3b82f6',
      icon: <Target className="h-4 w-4" />,
      isActive: true
    },
    {
      id: 'protein_c',
      name: 'Protein C',
      fullName: 'Activated Protein C',
      description: 'Inactivates Factor Va and Factor VIIIa',
      normalLevel: 100,
      currentLevel: 100,
      minLevel: 0,
      maxLevel: 200,
      targetFactors: ['Factor Va', 'Factor VIIIa'],
      color: '#10b981',
      icon: <Activity className="h-4 w-4" />,
      isActive: true
    },
    {
      id: 'protein_s',
      name: 'Protein S',
      fullName: 'Protein S (Cofactor)',
      description: 'Cofactor for Protein C anticoagulant activity',
      normalLevel: 100,
      currentLevel: 100,
      minLevel: 0,
      maxLevel: 200,
      targetFactors: ['Enhances Protein C'],
      color: '#8b5cf6',
      icon: <Zap className="h-4 w-4" />,
      isActive: true
    }
  ]);

  const [feedbackLoopActive, setFeedbackLoopActive] = useState(false);
  const [autoRegulation, setAutoRegulation] = useState(false);

  const handleInhibitorLevelChange = (inhibitorId: string, newLevel: number[]) => {
    const level = newLevel[0];
    setInhibitors(prev => prev.map(inhibitor => 
      inhibitor.id === inhibitorId 
        ? { ...inhibitor, currentLevel: level }
        : inhibitor
    ));
    
    onInhibitorChange(inhibitorId, level);
    
    const inhibitor = inhibitors.find(i => i.id === inhibitorId);
    if (inhibitor) {
      const deviation = Math.abs(level - inhibitor.normalLevel);
      if (deviation > 50) {
        toast({
          title: `⚠️ ${inhibitor.name} Level Alert`,
          description: `${inhibitor.name} is ${level > inhibitor.normalLevel ? 'elevated' : 'decreased'} (${level}%)`,
          duration: 3000,
        });
      }
    }
  };

  const toggleInhibitor = (inhibitorId: string) => {
    setInhibitors(prev => prev.map(inhibitor => 
      inhibitor.id === inhibitorId 
        ? { ...inhibitor, isActive: !inhibitor.isActive }
        : inhibitor
    ));
    
    const inhibitor = inhibitors.find(i => i.id === inhibitorId);
    if (inhibitor) {
      toast({
        title: `${inhibitor.name} ${inhibitor.isActive ? 'Deactivated' : 'Activated'}`,
        description: `${inhibitor.fullName} regulation ${inhibitor.isActive ? 'disabled' : 'enabled'}`,
        duration: 2000,
      });
    }
  };

  const resetToNormal = () => {
    setInhibitors(prev => prev.map(inhibitor => ({
      ...inhibitor,
      currentLevel: inhibitor.normalLevel,
      isActive: true
    })));
    
    toast({
      title: "🔄 Regulatory System Reset",
      description: "All inhibitors restored to normal physiological levels",
      duration: 2000,
    });
  };

  const simulatePathology = (condition: string) => {
    switch (condition) {
      case 'thrombophilia':
        setInhibitors(prev => prev.map(inhibitor => {
          if (inhibitor.id === 'protein_c' || inhibitor.id === 'protein_s') {
            return { ...inhibitor, currentLevel: 50 };
          }
          return inhibitor;
        }));
        break;
      case 'dic':
        setInhibitors(prev => prev.map(inhibitor => ({
          ...inhibitor,
          currentLevel: inhibitor.normalLevel * 0.3
        })));
        break;
      case 'heparin_therapy':
        setInhibitors(prev => prev.map(inhibitor => 
          inhibitor.id === 'antithrombin' 
            ? { ...inhibitor, currentLevel: 300 }
            : inhibitor
        ));
        break;
    }
    
    toast({
      title: `🧬 ${condition.toUpperCase()} Simulation`,
      description: `Inhibitor levels adjusted to simulate ${condition}`,
      duration: 3000,
    });
  };

  // Auto-regulation based on cascade activity
  useEffect(() => {
    if (autoRegulation && gameStarted) {
      const timer = setInterval(() => {
        setInhibitors(prev => prev.map(inhibitor => {
          let adjustment = 0;
          
          // Increase inhibitors if cascade is too active
          if (cascadeActivity > 80) {
            adjustment = 5;
          } else if (cascadeActivity < 20) {
            adjustment = -3;
          }
          
          const newLevel = Math.max(
            inhibitor.minLevel,
            Math.min(inhibitor.maxLevel, inhibitor.currentLevel + adjustment)
          );
          
          return { ...inhibitor, currentLevel: newLevel };
        }));
      }, 2000);
      
      return () => clearInterval(timer);
    }
  }, [autoRegulation, cascadeActivity, gameStarted]);

  const getSystemStatus = () => {
    const totalInhibition = inhibitors.reduce((sum, inhibitor) => 
      sum + (inhibitor.isActive ? inhibitor.currentLevel : 0), 0
    ) / inhibitors.length;
    
    if (totalInhibition > 120) return { status: 'Hypercoagulable Risk', color: 'text-red-400' };
    if (totalInhibition < 80) return { status: 'Bleeding Risk', color: 'text-yellow-400' };
    return { status: 'Balanced', color: 'text-green-400' };
  };

  const systemStatus = getSystemStatus();

  return (
    <GlassmorphicCard intensity="medium" color="purple" className="w-full">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center">
            <Settings className="h-6 w-6 mr-2 text-purple-400" />
            Regulatory Control System
          </div>
          <div className="flex items-center space-x-2">
            <Badge className={`${systemStatus.color} bg-white/10`}>
              {systemStatus.status}
            </Badge>
            <Badge className="bg-blue-600">
              Activity: {cascadeActivity}%
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Control Buttons */}
        <div className="flex flex-wrap gap-2 mb-4">
          <Button
            size="sm"
            onClick={resetToNormal}
            className="bg-green-600 hover:bg-green-700"
            disabled={!gameStarted}
          >
            Reset to Normal
          </Button>
          <Button
            size="sm"
            onClick={() => setAutoRegulation(!autoRegulation)}
            className={`${autoRegulation ? 'bg-blue-600' : 'bg-gray-600'} hover:bg-blue-700`}
            disabled={!gameStarted}
          >
            Auto-Regulation {autoRegulation ? 'ON' : 'OFF'}
          </Button>
        </div>

        {/* Pathology Simulation */}
        <div className="space-y-2">
          <h4 className="text-white font-semibold text-sm">Pathology Simulation:</h4>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => simulatePathology('thrombophilia')}
              className="bg-red-600 hover:bg-red-700 text-xs"
              disabled={!gameStarted}
            >
              Thrombophilia
            </Button>
            <Button
              size="sm"
              onClick={() => simulatePathology('dic')}
              className="bg-orange-600 hover:bg-orange-700 text-xs"
              disabled={!gameStarted}
            >
              DIC
            </Button>
            <Button
              size="sm"
              onClick={() => simulatePathology('heparin_therapy')}
              className="bg-blue-600 hover:bg-blue-700 text-xs"
              disabled={!gameStarted}
            >
              Heparin Therapy
            </Button>
          </div>
        </div>

        {/* Inhibitor Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {inhibitors.map((inhibitor) => (
            <div key={inhibitor.id} className="bg-white/5 p-4 rounded-lg border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div style={{ color: inhibitor.color }}>
                    {inhibitor.icon}
                  </div>
                  <div>
                    <h4 className="text-white font-bold text-sm">{inhibitor.name}</h4>
                    <p className="text-white/60 text-xs">{inhibitor.fullName}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => toggleInhibitor(inhibitor.id)}
                  className={`${inhibitor.isActive ? 'bg-green-600' : 'bg-gray-600'} hover:bg-green-700`}
                  disabled={!gameStarted}
                >
                  {inhibitor.isActive ? 'ON' : 'OFF'}
                </Button>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-white/70">
                  <span>Level: {inhibitor.currentLevel}%</span>
                  <span>Normal: {inhibitor.normalLevel}%</span>
                </div>
                
                <Slider
                  value={[inhibitor.currentLevel]}
                  onValueChange={(value) => handleInhibitorLevelChange(inhibitor.id, value)}
                  max={inhibitor.maxLevel}
                  min={inhibitor.minLevel}
                  step={5}
                  className="w-full"
                  disabled={!gameStarted || !inhibitor.isActive}
                />
                
                <Progress 
                  value={(inhibitor.currentLevel / inhibitor.maxLevel) * 100} 
                  className="h-2"
                />
                
                <p className="text-white/60 text-xs">{inhibitor.description}</p>
                
                <div className="flex flex-wrap gap-1">
                  {inhibitor.targetFactors.map((target, index) => (
                    <Badge key={index} variant="outline" className="text-xs border-white/30 text-white/70">
                      {target}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Feedback Loop Indicator */}
        <div className="bg-white/5 p-3 rounded-lg border border-white/10">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white font-semibold text-sm">Feedback Loop Status</h4>
            <div className="flex items-center space-x-2">
              {cascadeActivity > 70 && (
                <TrendingUp className="h-4 w-4 text-red-400" />
              )}
              {cascadeActivity < 30 && (
                <TrendingDown className="h-4 w-4 text-blue-400" />
              )}
              {cascadeActivity >= 30 && cascadeActivity <= 70 && (
                <Activity className="h-4 w-4 text-green-400" />
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-white/60">Cascade Activity:</span>
              <div className="text-white font-bold">{cascadeActivity}%</div>
            </div>
            <div>
              <span className="text-white/60">Thrombin Generation:</span>
              <div className="text-white font-bold">{thrombinGeneration}%</div>
            </div>
          </div>
        </div>
      </CardContent>
    </GlassmorphicCard>
  );
};

export default RegulatoryControlPanel;