import React, { 
  useState, 
  useCallback, 
  useMemo, 
  useEffect,
  Suspense,
  memo 
} from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { 
  ArrowLeft,
  Search, 
  Filter,
  BarChart3,
  Users,
  Bone,
  Eye,
  BookOpen,
  Activity,
  Settings,
  Download,
  Share2,
  Maximize2,
  RotateCcw,
  Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BONE_CATALOG, BONE_CATEGORIES, BoneData } from './BonesCatalog';
import BonesModel3D from './BonesModel3D';
import IndividualBoneViewer from './IndividualBoneViewer';

// Analytics and performance monitoring (imported from existing implementations)
class UnifiedAnalyticsService {
  private static instance: UnifiedAnalyticsService;
  private sessionData = {
    sessionId: `unified_bones_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    startTime: Date.now(),
    viewMode: 'overview' as 'overview' | 'individual',
    interactions: [] as Array<{
      action: string;
      target: string;
      timestamp: number;
      metadata?: any;
    }>,
    educationalProgress: {
      bonesViewed: new Set<string>(),
      hotspotsExplored: new Set<string>(),
      categoriesExplored: new Set<string>(),
      timeSpentPerBone: new Map<string, number>(),
    },
    performance: {
      loadTimes: [] as number[],
      frameRates: [] as number[],
      memoryUsage: [] as number[],
    }
  };

  static getInstance(): UnifiedAnalyticsService {
    if (!UnifiedAnalyticsService.instance) {
      UnifiedAnalyticsService.instance = new UnifiedAnalyticsService();
    }
    return UnifiedAnalyticsService.instance;
  }

  trackInteraction(action: string, target: string, metadata?: any): void {
    this.sessionData.interactions.push({
      action: this.sanitize(action),
      target: this.sanitize(target),
      timestamp: Date.now(),
      metadata: metadata ? this.sanitizeMetadata(metadata) : undefined
    });

    // Limit memory usage
    if (this.sessionData.interactions.length > 500) {
      this.sessionData.interactions = this.sessionData.interactions.slice(-250);
    }
  }

  trackBoneViewed(boneId: string): void {
    this.sessionData.educationalProgress.bonesViewed.add(boneId);
    this.trackInteraction('bone_viewed', boneId);
  }

  trackCategoryExplored(category: string): void {
    this.sessionData.educationalProgress.categoriesExplored.add(category);
    this.trackInteraction('category_explored', category);
  }

  updateViewMode(mode: 'overview' | 'individual'): void {
    this.sessionData.viewMode = mode;
    this.trackInteraction('view_mode_changed', mode);
  }

  private sanitize(input: string): string {
    return input.replace(/[<>]/g, '').substring(0, 100);
  }

  private sanitizeMetadata(metadata: any): any {
    if (typeof metadata === 'string') {
      return this.sanitize(metadata);
    }
    if (typeof metadata === 'object' && metadata !== null) {
      const sanitized: any = {};
      Object.keys(metadata).slice(0, 10).forEach(key => {
        const sanitizedKey = this.sanitize(key);
        const value = metadata[key];
        if (typeof value === 'string') {
          sanitized[sanitizedKey] = this.sanitize(value);
        } else if (typeof value === 'number') {
          sanitized[sanitizedKey] = value;
        }
      });
      return sanitized;
    }
    return metadata;
  }

  getProgressReport() {
    const totalBones = Object.keys(BONE_CATALOG).length;
    const totalCategories = Object.keys(BONE_CATEGORIES).length;
    
    return {
      sessionDuration: Date.now() - this.sessionData.startTime,
      bonesViewedCount: this.sessionData.educationalProgress.bonesViewed.size,
      bonesViewedPercentage: (this.sessionData.educationalProgress.bonesViewed.size / totalBones) * 100,
      categoriesExploredCount: this.sessionData.educationalProgress.categoriesExplored.size,
      categoriesExploredPercentage: (this.sessionData.educationalProgress.categoriesExplored.size / totalCategories) * 100,
      totalInteractions: this.sessionData.interactions.length,
      sessionId: this.sessionData.sessionId.slice(-8),
      viewMode: this.sessionData.viewMode
    };
  }

  exportSessionData() {
    return {
      ...this.sessionData,
      educationalProgress: {
        ...this.sessionData.educationalProgress,
        bonesViewed: Array.from(this.sessionData.educationalProgress.bonesViewed),
        hotspotsExplored: Array.from(this.sessionData.educationalProgress.hotspotsExplored),
        categoriesExplored: Array.from(this.sessionData.educationalProgress.categoriesExplored),
        timeSpentPerBone: Object.fromEntries(this.sessionData.educationalProgress.timeSpentPerBone),
      }
    };
  }
}

// Quick stats component
interface QuickStatsProps {
  totalBones: number;
  visibleBones: number;
  selectedCategories: number;
  searchResults: number;
  progress: any;
}

const QuickStats: React.FC<QuickStatsProps> = memo(({ 
  totalBones, 
  visibleBones, 
  selectedCategories, 
  searchResults, 
  progress 
}) => (
  <Card className="bg-white/95 backdrop-blur-sm">
    <CardHeader className="pb-2">
      <CardTitle className="text-sm flex items-center">
        <BarChart3 className="w-4 h-4 mr-2" />
        Session Statistics
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-2">
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-blue-50 p-2 rounded">
          <div className="font-semibold text-blue-800">{totalBones}</div>
          <div className="text-blue-600">Total Bones</div>
        </div>
        <div className="bg-green-50 p-2 rounded">
          <div className="font-semibold text-green-800">{visibleBones}</div>
          <div className="text-green-600">Visible</div>
        </div>
        <div className="bg-purple-50 p-2 rounded">
          <div className="font-semibold text-purple-800">{selectedCategories}</div>
          <div className="text-purple-600">Categories</div>
        </div>
        <div className="bg-orange-50 p-2 rounded">
          <div className="font-semibold text-orange-800">{progress.bonesViewedCount}</div>
          <div className="text-orange-600">Explored</div>
        </div>
      </div>
      
      <div className="space-y-1">
        <div className="text-xs text-gray-600">Learning Progress</div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${Math.min(progress.bonesViewedPercentage, 100)}%` }}
          />
        </div>
        <div className="text-xs text-gray-500">
          {progress.bonesViewedPercentage.toFixed(1)}% Complete
        </div>
      </div>
      
      <div className="text-xs text-gray-500 space-y-1">
        <div>Session: {Math.floor(progress.sessionDuration / 60000)}m</div>
        <div>Interactions: {progress.totalInteractions}</div>
        <div>Mode: {progress.viewMode}</div>
      </div>
    </CardContent>
  </Card>
));

QuickStats.displayName = 'QuickStats';

// Educational progress component
const EducationalProgress: React.FC<{ progress: any }> = memo(({ progress }) => (
  <Card className="bg-white/95 backdrop-blur-sm">
    <CardHeader className="pb-2">
      <CardTitle className="text-sm flex items-center">
        <BookOpen className="w-4 h-4 mr-2" />
        Learning Progress
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-3">
      <div>
        <div className="flex justify-between text-xs mb-1">
          <span>Bones Explored</span>
          <span>{progress.bonesViewedCount}/{Object.keys(BONE_CATALOG).length}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress.bonesViewedPercentage}%` }}
          />
        </div>
      </div>
      
      <div>
        <div className="flex justify-between text-xs mb-1">
          <span>Categories Explored</span>
          <span>{progress.categoriesExploredCount}/{Object.keys(BONE_CATEGORIES).length}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-green-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress.categoriesExploredPercentage}%` }}
          />
        </div>
      </div>
      
      <div className="text-xs text-gray-600">
        <div>Session Duration: {Math.floor(progress.sessionDuration / 60000)} minutes</div>
        <div>Total Interactions: {progress.totalInteractions}</div>
      </div>
    </CardContent>
  </Card>
));

EducationalProgress.displayName = 'EducationalProgress';

// Main unified interface
interface ThreeDModelBonesProps {
  onBack?: () => void;
  onHome?: () => void;
  initialPerformanceMode?: boolean;
  enableAnalytics?: boolean;
}
const ThreeDModelBones: React.FC<ThreeDModelBonesProps> = memo(({ 
  onBack, 
  onHome,
  initialPerformanceMode = false, 
  enableAnalytics = true 
}) => {
  const analytics = useMemo(() => UnifiedAnalyticsService.getInstance(), []);
  
  // Core state
  const [viewMode, setViewMode] = useState<'overview' | 'individual'>('overview');
  const [selectedBone, setSelectedBone] = useState<BoneData | null>(null);
  const [performanceMode, setPerformanceMode] = useState(initialPerformanceMode);
  const [showSidebar, setShowSidebar] = useState(true);
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCategories, setVisibleCategories] = useState<Set<string>>(
    new Set(Object.keys(BONE_CATEGORIES))
  );
  
  // Analytics state
  const [progressReport, setProgressReport] = useState(analytics.getProgressReport());

  // Update analytics view mode when component state changes
  useEffect(() => {
    analytics.updateViewMode(viewMode);
  }, [viewMode, analytics]);

  // Update progress report periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setProgressReport(analytics.getProgressReport());
    }, 2000);

    return () => clearInterval(interval);
  }, [analytics]);

  // Calculate visible bones for stats
  const visibleBones = useMemo(() => {
    return Object.values(BONE_CATALOG).filter(bone => {
      const categoryVisible = visibleCategories.has(bone.category);
      const matchesSearch = searchQuery === '' || 
        bone.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        bone.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      return categoryVisible && matchesSearch;
    });
  }, [visibleCategories, searchQuery]);

  // Event handlers
  const handleBoneSelect = useCallback((bone: BoneData) => {
    setSelectedBone(bone);
    setViewMode('individual');
    
    if (enableAnalytics) {
      analytics.trackBoneViewed(bone.id);
      analytics.trackInteraction('bone_selected', bone.id, {
        category: bone.category,
        subcategory: bone.subcategory
      });
    }
  }, [analytics, enableAnalytics]);

  const handleBackToOverview = useCallback(() => {
    setViewMode('overview');
    setSelectedBone(null);
    
    if (enableAnalytics) {
      analytics.trackInteraction('back_to_overview', 'navigation');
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
      analytics.trackCategoryExplored(category);
      analytics.trackInteraction('category_toggle', category);
    }
  }, [visibleCategories, analytics, enableAnalytics]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    
    if (enableAnalytics && query.length > 2) {
      analytics.trackInteraction('search', query, {
        resultsCount: visibleBones.length
      });
    }
  }, [analytics, enableAnalytics, visibleBones.length]);

  const handleExportProgress = useCallback(() => {
    const data = analytics.exportSessionData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bones-learning-session-${progressReport.sessionId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    if (enableAnalytics) {
      analytics.trackInteraction('export_progress', 'download');
    }
  }, [analytics, progressReport.sessionId, enableAnalytics]);

  return (
    <div className="h-screen w-full bg-gradient-to-br from-slate-100 to-blue-100 dark:from-gray-900 dark:to-gray-800 relative overflow-hidden">
      {/* Main Header */}
      <div className="absolute top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-sm border-b border-gray-200 shadow-sm">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-4">
            {onBack && (
              <Button 
                variant="outline" 
                onClick={onBack}
                className="flex items-center"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            )}
            
            <div className="flex items-center space-x-2">
              <Bone className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-900">3D MODEL BONES</h1>
            </div>
            
            <div className="flex space-x-2">
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                Complete Human Skeleton
              </Badge>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                206 Bones
              </Badge>
              <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                Medical Education Platform
              </Badge>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Button
              variant={viewMode === 'overview' ? 'default' : 'outline'}
              onClick={() => setViewMode('overview')}
              size="sm"
            >
              <Eye className="w-4 h-4 mr-1" />
              Overview
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setShowSidebar(!showSidebar)}
              size="sm"
            >
              <Settings className="w-4 h-4" />
            </Button>
            
            <Button
              variant="outline"
              onClick={handleExportProgress}
              size="sm"
            >
              <Download className="w-4 h-4" />
            </Button>
            
            {onHome && (
              <Button
                variant="outline"
                onClick={onHome}
                size="sm"
              >
                <Home className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <AnimatePresence>
        {showSidebar && (
          <motion.div
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="absolute left-0 top-16 bottom-0 w-80 z-40 bg-white/95 backdrop-blur-sm border-r border-gray-200 shadow-lg overflow-y-auto"
          >
            <div className="p-4 space-y-4">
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

              {/* Featured Photorealistic Models */}
              <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center text-blue-700">
                    <Bone className="w-4 h-4 mr-2" />
                    Featured: Photorealistic Models
                  </CardTitle>
                  <p className="text-xs text-blue-600">Medical-grade 3D models with anatomical atlas accuracy</p>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => {
                      handleBoneSelect(BONE_CATALOG['femur-right']);
                      analytics.trackInteraction('featured_model_selected', 'femur-right');
                    }}
                    className="w-full justify-between bg-blue-600 hover:bg-blue-700"
                  >
                    <div className="flex items-center">
                      <Bone className="w-3 h-3 mr-2" />
                      <span>Enhanced Femur</span>
                    </div>
                    <Badge variant="secondary" className="bg-white text-blue-700 text-xs">
                      NEW
                    </Badge>
                  </Button>
                  
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => {
                      // Create skull bone data entry if it doesn't exist
                      const skullData: BoneData = {
                        id: 'skull-complete',
                        name: 'Complete Human Skull',
                        category: 'axial-skeleton',
                        subcategory: 'cranium',
                        side: 'single',
                        description: 'Complete cranium with 22 bones including cranial and facial skeleton',
                        clinicalSignificance: 'Houses and protects brain, sensory organs; provides muscle attachments',
                        anatomicalDetails: 'Neurocranium (8 bones) and viscerocranium (14 bones) with sutures, foramina, and sinuses',
                        position: [0, 0, 0],
                        scale: [1, 1, 1],
                        rotation: [0, 0, 0],
                        color: '#f8f5f0',
                        educationalLevel: 'advanced',
                        specialties: ['neurosurgery', 'maxillofacial-surgery', 'otolaryngology', 'ophthalmology']
                      };
                      handleBoneSelect(skullData);
                      analytics.trackInteraction('featured_model_selected', 'skull-complete');
                    }}
                    className="w-full justify-between bg-green-600 hover:bg-green-700 mt-2"
                  >
                    <div className="flex items-center">
                      <Bone className="w-3 h-3 mr-2" />
                      <span>Enhanced Skull</span>
                    </div>
                    <Badge variant="secondary" className="bg-white text-green-700 text-xs">
                      NEW
                    </Badge>
                  </Button>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Future enhanced models
                        analytics.trackInteraction('featured_model_preview', 'humerus-left');
                      }}
                      className="text-xs border-gray-300 text-gray-500"
                      disabled
                    >
                      Humerus
                      <Badge variant="outline" className="ml-1 text-xs">Soon</Badge>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Future enhanced models
                        analytics.trackInteraction('featured_model_preview', 'tibia-left');
                      }}
                      className="text-xs border-gray-300 text-gray-500"
                      disabled
                    >
                      Tibia
                      <Badge variant="outline" className="ml-1 text-xs">Soon</Badge>
                    </Button>
                  </div>
                  
                  <div className="text-xs text-gray-600 bg-white/50 p-2 rounded mt-2">
                    <strong>Enhanced Features:</strong>
                    <ul className="list-disc list-inside mt-1 space-y-1">
                      <li>Complete anatomical accuracy with all 22 bones</li>
                      <li>Sutures, foramina & cranial fossae</li>
                      <li>Paranasal sinuses & muscle attachments</li>
                      <li>Clinical correlations & neuroanatomy</li>
                      <li>Interactive educational hotspots</li>
                      <li>Photorealistic bone textures</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Stats */}
              <QuickStats
                totalBones={Object.keys(BONE_CATALOG).length}
                visibleBones={visibleBones.length}
                selectedCategories={visibleCategories.size}
                searchResults={visibleBones.length}
                progress={progressReport}
              />

              {/* Educational Progress */}
              {enableAnalytics && (
                <EducationalProgress progress={progressReport} />
              )}

              {/* Category Filters */}
              <Card className="bg-white/95 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center">
                    <Filter className="w-4 h-4 mr-2" />
                    Bone Categories
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="space-y-2">
                    {Object.entries(BONE_CATEGORIES).map(([key, category]) => {
                      const boneCount = Object.values(BONE_CATALOG).filter(
                        bone => bone.category === key
                      ).length;
                      
                      return (
                        <Button
                          key={key}
                          variant={visibleCategories.has(key) ? "default" : "outline"}
                          size="sm"
                          onClick={() => handleCategoryToggle(key)}
                          className="w-full justify-between text-xs h-10"
                          style={{ 
                            backgroundColor: visibleCategories.has(key) ? category.color : undefined,
                            borderColor: category.color
                          }}
                        >
                          <div className="flex items-center">
                            <div 
                              className="w-3 h-3 rounded-full mr-2" 
                              style={{ backgroundColor: category.color }}
                            />
                            {category.name}
                          </div>
                          <Badge variant="secondary" className="text-xs">
                            {boneCount}
                          </Badge>
                        </Button>
                      );
                    })}
                  </div>
                  
                  <div className="flex space-x-2 mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setVisibleCategories(new Set(Object.keys(BONE_CATEGORIES)))}
                      className="flex-1"
                    >
                      Show All
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setVisibleCategories(new Set())}
                      className="flex-1"
                    >
                      Hide All
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Performance Settings */}
              <Card className="bg-white/95 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Performance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Performance Mode</span>
                    <Button
                      variant={performanceMode ? "default" : "outline"}
                      size="sm"
                      onClick={() => setPerformanceMode(!performanceMode)}
                    >
                      {performanceMode ? 'On' : 'Off'}
                    </Button>
                  </div>
                  <p className="text-xs text-gray-600 mt-2">
                    Reduces visual quality for better performance on slower devices
                  </p>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div 
        className={`absolute top-16 ${showSidebar ? 'left-80' : 'left-0'} right-0 bottom-0 transition-all duration-300`}
      >
        <Suspense fallback={
          <div className="flex items-center justify-center h-full bg-gradient-to-br from-slate-100 to-blue-100">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto"></div>
              <h3 className="text-lg font-semibold text-gray-700">Loading 3D Bone Models</h3>
              <p className="text-sm text-gray-600">Preparing interactive medical education experience...</p>
            </div>
          </div>
        }>
          {viewMode === 'overview' ? (
            <BonesModel3D
              onBack={undefined}
              performanceMode={performanceMode}
              enableAnalytics={enableAnalytics}
            />
          ) : selectedBone ? (
            <IndividualBoneViewer
              bone={selectedBone}
              onBack={handleBackToOverview}
              performanceMode={performanceMode}
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-4">
                <Bone className="w-16 h-16 text-gray-400 mx-auto" />
                <h3 className="text-lg font-semibold text-gray-700">No Bone Selected</h3>
                <p className="text-sm text-gray-600">Select a bone from the overview to view detailed information</p>
                <Button onClick={() => setViewMode('overview')}>
                  Return to Overview
                </Button>
              </div>
            </div>
          )}
        </Suspense>
      </div>

      {/* Quick Access Floating Actions */}
      <div className="absolute bottom-6 right-6 z-40 flex flex-col space-y-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowSidebar(!showSidebar)}
          className="bg-white/90 backdrop-blur-sm shadow-lg"
        >
          {showSidebar ? <Eye className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
        </Button>
        
        {viewMode === 'individual' && selectedBone && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleBackToOverview}
            className="bg-white/90 backdrop-blur-sm shadow-lg"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
        )}
        
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPerformanceMode(!performanceMode)}
          className="bg-white/90 backdrop-blur-sm shadow-lg"
        >
          <Activity className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
});

ThreeDModelBones.displayName = 'ThreeDModelBones';

export default ThreeDModelBones;
