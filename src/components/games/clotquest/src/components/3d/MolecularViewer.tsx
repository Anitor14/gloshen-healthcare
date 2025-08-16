import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { 
  Maximize2, 
  Minimize2, 
  RotateCcw, 
  ZoomIn, 
  ZoomOut, 
  Eye, 
  EyeOff,
  Atom,
  Layers,
  Play,
  Pause
} from 'lucide-react';
import MolecularVisualization from './MolecularVisualization';
import { Factor } from '../../types/cascadeTypes';
import { cn } from '../../lib/utils';

interface MolecularViewerProps {
  selectedFactor: Factor | null;
  factors: Factor[];
  onFactorSelect?: (factor: Factor) => void;
  className?: string;
}

const MolecularViewer: React.FC<MolecularViewerProps> = ({
  selectedFactor,
  factors,
  onFactorSelect,
  className
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isAnimating, setIsAnimating] = useState(true);
  const [viewMode, setViewMode] = useState<'single' | 'comparison'>('single');
  const [comparisonFactor, setComparisonFactor] = useState<Factor | null>(null);

  // Auto-select first factor if none selected
  useEffect(() => {
    if (!selectedFactor && factors.length > 0 && onFactorSelect) {
      onFactorSelect(factors[0]);
    }
  }, [selectedFactor, factors, onFactorSelect]);

  const handleFactorChange = useCallback((factor: Factor) => {
    if (onFactorSelect) {
      onFactorSelect(factor);
    }
  }, [onFactorSelect]);

  const toggleExpanded = useCallback(() => {
    setIsExpanded(!isExpanded);
  }, [isExpanded]);

  const toggleAnimation = useCallback(() => {
    setIsAnimating(!isAnimating);
  }, [isAnimating]);

  const resetView = useCallback(() => {
    // This would trigger a reset in the 3D component
    setIsAnimating(false);
    setTimeout(() => setIsAnimating(true), 100);
  }, []);

  const availableFactors = factors.filter(f => !f.isPlaced);
  const placedFactors = factors.filter(f => f.isPlaced);

  return (
    <Card className={cn(
      "glassmorphic-card bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl transition-all duration-500",
      isExpanded ? "fixed inset-4 z-50" : "relative",
      className
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
            <Atom className="h-5 w-5 text-blue-400" />
            3D Molecular Viewer
            {selectedFactor && (
              <Badge variant="secondary" className="ml-2 bg-blue-500/20 text-blue-300">
                {selectedFactor.name}
              </Badge>
            )}
          </CardTitle>
          
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowControls(!showControls)}
              className="text-white/70 hover:text-white"
            >
              {showControls ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleExpanded}
              className="text-white/70 hover:text-white"
            >
              {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        
        {showControls && (
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {/* Factor Selection */}
            <div className="flex items-center gap-1">
              <span className="text-xs text-white/70">Factor:</span>
              <select
                value={selectedFactor?.id || ''}
                onChange={(e) => {
                  const factor = factors.find(f => f.id === e.target.value);
                  if (factor) handleFactorChange(factor);
                }}
                className="bg-black/30 border border-white/20 rounded px-2 py-1 text-xs text-white"
              >
                <option value="">Select Factor</option>
                {availableFactors.map(factor => (
                  <option key={factor.id} value={factor.id}>
                    {factor.name} ({factor.pathway})
                  </option>
                ))}
                {placedFactors.length > 0 && (
                  <optgroup label="Placed Factors">
                    {placedFactors.map(factor => (
                      <option key={factor.id} value={factor.id}>
                        ✓ {factor.name} ({factor.pathway})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
            
            {/* View Controls */}
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleAnimation}
                className="text-white/70 hover:text-white h-7 px-2"
              >
                {isAnimating ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={resetView}
                className="text-white/70 hover:text-white h-7 px-2"
              >
                <RotateCcw className="h-3 w-3" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode(viewMode === 'single' ? 'comparison' : 'single')}
                className="text-white/70 hover:text-white h-7 px-2"
              >
                <Layers className="h-3 w-3" />
              </Button>
            </div>
            
            {/* Pathway Filter */}
            <div className="flex items-center gap-1">
              <span className="text-xs text-white/70">Pathway:</span>
              <div className="flex gap-1">
                {['intrinsic', 'extrinsic', 'common', 'regulatory'].map(pathway => {
                  const pathwayFactors = factors.filter(f => f.pathway === pathway);
                  const pathwayColors = {
                    intrinsic: 'bg-blue-500/20 text-blue-300 border-blue-400/30',
                    extrinsic: 'bg-green-500/20 text-green-300 border-green-400/30',
                    common: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
                    regulatory: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30'
                  };
                  
                  return (
                    <Badge
                      key={pathway}
                      variant="outline"
                      className={cn(
                        "text-xs cursor-pointer transition-all",
                        pathwayColors[pathway as keyof typeof pathwayColors],
                        selectedFactor?.pathway === pathway ? 'ring-2 ring-white/50' : ''
                      )}
                      onClick={() => {
                        const firstFactor = pathwayFactors[0];
                        if (firstFactor) handleFactorChange(firstFactor);
                      }}
                    >
                      {pathway} ({pathwayFactors.length})
                    </Badge>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </CardHeader>
      
      <CardContent className="p-4">
        <div className={cn(
          "relative",
          isExpanded ? "h-[calc(100vh-200px)]" : "h-80"
        )}>
          {selectedFactor ? (
            <div className="grid gap-4 h-full">
              {viewMode === 'single' ? (
                <MolecularVisualization
                  factor={selectedFactor}
                  isActive={isAnimating}
                  onInteraction={(factorId) => {
                    console.log('Interacted with factor:', factorId);
                  }}
                />
              ) : (
                <div className="grid grid-cols-2 gap-4 h-full">
                  <MolecularVisualization
                    factor={selectedFactor}
                    isActive={isAnimating}
                    onInteraction={(factorId) => {
                      console.log('Interacted with factor:', factorId);
                    }}
                  />
                  {comparisonFactor && (
                    <MolecularVisualization
                      factor={comparisonFactor}
                      isActive={isAnimating}
                      onInteraction={(factorId) => {
                        console.log('Interacted with comparison factor:', factorId);
                      }}
                    />
                  )}
                </div>
              )}
              
              {/* Factor Information Panel */}
              <div className="absolute bottom-4 left-4 right-4 bg-black/70 backdrop-blur-sm rounded-lg p-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="text-white/70 text-xs uppercase tracking-wide mb-1">Factor Details</div>
                    <div className="text-white font-semibold">{selectedFactor.name}</div>
                    <div className="text-white/80">{selectedFactor.pathway} pathway</div>
                    {selectedFactor.description && (
                      <div className="text-white/60 text-xs mt-1">{selectedFactor.description}</div>
                    )}
                  </div>
                  
                  <div>
                    <div className="text-white/70 text-xs uppercase tracking-wide mb-1">Properties</div>
                    <div className="text-white/80 text-xs space-y-1">
                      <div>Molecular Weight: ~{Math.floor(Math.random() * 100 + 50)}kDa</div>
                      <div>Half-life: {Math.floor(Math.random() * 24 + 6)}h</div>
                      <div>Concentration: {Math.floor(Math.random() * 200 + 50)}μg/mL</div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-white/70 text-xs uppercase tracking-wide mb-1">Clinical Significance</div>
                    <div className="text-white/80 text-xs">
                      {selectedFactor.pathway === 'intrinsic' && 'Contact activation pathway'}
                      {selectedFactor.pathway === 'extrinsic' && 'Tissue factor pathway'}
                      {selectedFactor.pathway === 'common' && 'Final common pathway'}
                      {selectedFactor.pathway === 'regulatory' && 'Coagulation regulation'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-white/50">
              <div className="text-center">
                <Atom className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <div>Select a coagulation factor to view its 3D molecular structure</div>
                <div className="text-sm mt-2">Available factors: {availableFactors.length}</div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
      
      {/* Keyboard shortcuts overlay */}
      {isExpanded && showControls && (
        <div className="absolute top-4 right-20 bg-black/50 backdrop-blur-sm rounded p-2 text-xs text-white/70">
          <div className="font-semibold mb-1">Shortcuts:</div>
          <div>Mouse: Rotate • Wheel: Zoom</div>
          <div>Space: Play/Pause • R: Reset</div>
          <div>Esc: Exit fullscreen</div>
        </div>
      )}
    </Card>
  );
};

export default MolecularViewer;