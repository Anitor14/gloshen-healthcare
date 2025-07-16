import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Bone, 
  Brain, 
  Eye, 
  Target, 
  Trophy, 
  Star, 
  Timer, 
  Zap, 
  Award, 
  Medal, 
  Crown, 
  Gem,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Settings,
  Info,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  Lock,
  Unlock,
  Microscope,
  Activity,
  Heart,
  Shield,
  Users,
  TrendingUp,
  Flame,
  Sparkles,
  BookOpen,
  GraduationCap,
  Stethoscope,
  ArrowRight,
  Home,
  BarChart3,
  Layers
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useSound } from '../contexts/SoundContext';
import { toast } from 'sonner';
import FractureFuryGame from '../components/FractureFuryGame';
import FemurModel3D from '../components/models/FemurModel3D';
import PreHeader from '../components/PreHeader';
import Footer from '../components/Footer';

// Game Statistics and Progress
interface GameStats {
  totalLevels: number;
  completedLevels: number;
  currentStreak: number;
  bestStreak: number;
  totalXP: number;
  accuracy: number;
  timeSpent: number;
  rank: string;
  achievements: number;
}

// Learning Phases
const LEARNING_PHASES = [
  {
    id: 1,
    name: 'Foundation',
    description: 'Master basic bone anatomy and joint mechanics',
    levels: '1-7',
    color: 'from-green-500 to-emerald-600',
    icon: BookOpen,
    objectives: [
      'Identify major bones of the skeleton',
      'Understand joint types and mechanics',
      'Learn bone structure and composition',
      'Master anatomical terminology'
    ]
  },
  {
    id: 2,
    name: 'Classification',
    description: 'Learn fracture classification systems',
    levels: '8-14',
    color: 'from-blue-500 to-cyan-600',
    icon: Target,
    objectives: [
      'Master AO/OTA classification system',
      'Understand Salter-Harris classification',
      'Learn Garden classification for hip fractures',
      'Apply classification to clinical cases'
    ]
  },
  {
    id: 3,
    name: 'Diagnostics',
    description: 'Advanced imaging interpretation',
    levels: '15-21',
    color: 'from-purple-500 to-violet-600',
    icon: Eye,
    objectives: [
      'Interpret X-ray findings accurately',
      'Analyze CT scan reconstructions',
      'Understand MRI soft tissue imaging',
      'Correlate imaging with clinical findings'
    ]
  },
  {
    id: 4,
    name: 'Advanced',
    description: 'Surgical planning and management',
    levels: '22-28',
    color: 'from-red-500 to-pink-600',
    icon: Award,
    objectives: [
      'Plan complex surgical procedures',
      'Select appropriate implants',
      'Manage complications',
      'Understand revision strategies'
    ]
  }
];

// Achievement Categories
const ACHIEVEMENT_CATEGORIES = [
  {
    name: 'Diagnostic Excellence',
    achievements: [
      { name: 'First Diagnosis', description: 'Complete your first case', progress: 100 },
      { name: 'Perfect Vision', description: 'Get 10 diagnoses correct in a row', progress: 70 },
      { name: 'X-ray Master', description: 'Perfect score on 20 X-ray cases', progress: 45 }
    ]
  },
  {
    name: 'Speed & Efficiency',
    achievements: [
      { name: 'Speed Demon', description: 'Complete a case in under 30 seconds', progress: 100 },
      { name: 'Time Master', description: 'Maintain 90% accuracy with fast completion', progress: 60 },
      { name: 'Lightning Reflexes', description: 'Complete 5 cases in under 2 minutes', progress: 30 }
    ]
  },
  {
    name: 'Knowledge Mastery',
    achievements: [
      { name: 'Bone Expert', description: 'Complete all foundation levels', progress: 100 },
      { name: 'Classification Master', description: 'Master all classification systems', progress: 80 },
      { name: 'Surgical Genius', description: 'Complete all surgical planning levels', progress: 20 }
    ]
  }
];

const FractureFury: React.FC = () => {
  const { theme } = useTheme();
  const { playClickSound } = useSound();
  
  const [gameStarted, setGameStarted] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [show3DModel, setShow3DModel] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Mock game statistics
  const [gameStats] = useState<GameStats>({
    totalLevels: 28,
    completedLevels: 12,
    currentStreak: 5,
    bestStreak: 15,
    totalXP: 2450,
    accuracy: 87.5,
    timeSpent: 145, // minutes
    rank: 'Orthopedic Resident',
    achievements: 8
  });

  const startGame = () => {
    playClickSound();
    setGameStarted(true);
    toast.success('Welcome to FRACTURE FURY! Let\'s begin your orthopedic journey.');
  };

  const goBack = () => {
    playClickSound();
    setGameStarted(false);
  };

  const open3DModel = () => {
    playClickSound();
    setShow3DModel(true);
    toast.success('Loading anatomically accurate 3D femur model...');
  };

  const close3DModel = () => {
    playClickSound();
    setShow3DModel(false);
  };

  // If 3D model is open, show it
  if (show3DModel) {
    return (
      <div className="min-h-screen">
        <div className="absolute top-4 left-4 z-50">
          <Button
            variant="outline"
            onClick={close3DModel}
            className="flex items-center space-x-2 bg-white/90 backdrop-blur-sm"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Menu</span>
          </Button>
        </div>
        <FemurModel3D />
      </div>
    );
  }

  if (gameStarted) {
    return (
      <div className="min-h-screen">
        <div className="absolute top-4 left-4 z-50">
          <Button
            variant="outline"
            onClick={goBack}
            className="flex items-center space-x-2 bg-white/90 backdrop-blur-sm"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Menu</span>
          </Button>
        </div>
        <FractureFuryGame />
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} transition-colors duration-300`}>
      <PreHeader />
      
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600" />
        <div className="absolute inset-0 bg-black/20" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center text-white"
          >
            <div className="flex items-center justify-center mb-6">
              <Bone className="w-16 h-16 mr-4" />
              <h1 className="text-6xl font-bold bg-gradient-to-r from-white to-yellow-200 bg-clip-text text-transparent">
                FRACTURE FURY
              </h1>
            </div>
            
            <p className="text-xl mb-8 max-w-3xl mx-auto leading-relaxed">
              Master orthopedic surgery through immersive 3D visualization, VR/AR integration, 
              and progressive diagnostic challenges. Experience the future of medical education.
            </p>
            
            <div className="flex items-center justify-center space-x-4 mb-8">
              <Button
                onClick={startGame}
                size="lg"
                className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-black font-bold px-8 py-4 text-lg"
              >
                <Play className="w-6 h-6 mr-2" />
                Start Playing
              </Button>
              
              <Button
                onClick={open3DModel}
                size="lg"
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold px-8 py-4 text-lg"
              >
                <Layers className="w-6 h-6 mr-2" />
                3D Femur Model
              </Button>
              
              <Button
                variant="outline"
                size="lg"
                onClick={() => setShowStats(true)}
                className="bg-white/10 backdrop-blur-sm border-white/20 text-white hover:bg-white/20 px-8 py-4 text-lg"
              >
                <BarChart3 className="w-6 h-6 mr-2" />
                View Stats
              </Button>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-8">
            <TabsTrigger value="overview" className="flex items-center space-x-2">
              <Info className="w-4 h-4" />
              <span>Overview</span>
            </TabsTrigger>
            <TabsTrigger value="curriculum" className="flex items-center space-x-2">
              <GraduationCap className="w-4 h-4" />
              <span>Curriculum</span>
            </TabsTrigger>
            <TabsTrigger value="achievements" className="flex items-center space-x-2">
              <Trophy className="w-4 h-4" />
              <span>Achievements</span>
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="flex items-center space-x-2">
              <Crown className="w-4 h-4" />
              <span>Leaderboard</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-100 text-sm">Progress</p>
                      <p className="text-2xl font-bold">{gameStats.completedLevels}/{gameStats.totalLevels}</p>
                    </div>
                    <Target className="w-8 h-8 text-blue-200" />
                  </div>
                  <Progress 
                    value={(gameStats.completedLevels / gameStats.totalLevels) * 100} 
                    className="mt-3 bg-blue-400"
                  />
                </CardContent>
              </Card>
              
              <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-100 text-sm">Accuracy</p>
                      <p className="text-2xl font-bold">{gameStats.accuracy}%</p>
                    </div>
                    <Eye className="w-8 h-8 text-green-200" />
                  </div>
                  <p className="text-green-100 text-sm mt-2">Diagnostic Precision</p>
                </CardContent>
              </Card>
              
              <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-100 text-sm">Current Rank</p>
                      <p className="text-lg font-bold">{gameStats.rank}</p>
                    </div>
                    <Medal className="w-8 h-8 text-purple-200" />
                  </div>
                  <p className="text-purple-100 text-sm mt-2">{gameStats.totalXP} XP Total</p>
                </CardContent>
              </Card>
              
              <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-orange-100 text-sm">Best Streak</p>
                      <p className="text-2xl font-bold">{gameStats.bestStreak}</p>
                    </div>
                    <Flame className="w-8 h-8 text-orange-200" />
                  </div>
                  <p className="text-orange-100 text-sm mt-2">Current: {gameStats.currentStreak}</p>
                </CardContent>
              </Card>
            </div>

            {/* Game Features */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Layers className="w-5 h-5 text-blue-500" />
                    <span>3D Anatomical Models</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    Photorealistic 3D femur model with anatomical atlas accuracy. Features all muscle attachments, vascular grooves, and clinical landmarks.
                  </p>
                  <div className="flex space-x-2 mb-4">
                    <Badge variant="secondary">Netter Accurate</Badge>
                    <Badge variant="secondary">3D Printable</Badge>
                  </div>
                  <Button onClick={open3DModel} className="w-full">
                    Explore Model
                  </Button>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Eye className="w-5 h-5 text-blue-500" />
                    <span>VR/AR Integration</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    Immersive 3D bone visualization with haptic feedback for realistic surgical training.
                  </p>
                  <Badge variant="secondary">WebXR Compatible</Badge>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Brain className="w-5 h-5 text-purple-500" />
                    <span>AI-Powered Learning</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    Personalized curriculum adaptation based on your learning patterns and performance.
                  </p>
                  <Badge variant="secondary">Machine Learning</Badge>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Users className="w-5 h-5 text-green-500" />
                    <span>Collaborative Learning</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    Multiplayer diagnostic challenges and peer review systems for enhanced learning.
                  </p>
                  <Badge variant="secondary">Real-time Collaboration</Badge>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Curriculum Tab */}
          <TabsContent value="curriculum" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {LEARNING_PHASES.map((phase) => {
                const Icon = phase.icon;
                const isCompleted = gameStats.completedLevels >= parseInt(phase.levels.split('-')[1]);
                const isActive = gameStats.completedLevels >= parseInt(phase.levels.split('-')[0]) - 1;
                
                return (
                  <motion.div
                    key={phase.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: phase.id * 0.1 }}
                  >
                    <Card className={`relative overflow-hidden ${
                      isCompleted ? 'ring-2 ring-green-500' : 
                      isActive ? 'ring-2 ring-blue-500' : 
                      'opacity-75'
                    }`}>
                      <div className={`absolute inset-0 bg-gradient-to-br ${phase.color} opacity-10`} />
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className={`p-2 rounded-lg bg-gradient-to-br ${phase.color}`}>
                              <Icon className="w-6 h-6 text-white" />
                            </div>
                            <div>
                              <h3 className="text-xl font-bold">{phase.name}</h3>
                              <p className="text-sm text-gray-500">Levels {phase.levels}</p>
                            </div>
                          </div>
                          {isCompleted ? (
                            <CheckCircle className="w-6 h-6 text-green-500" />
                          ) : isActive ? (
                            <Unlock className="w-6 h-6 text-blue-500" />
                          ) : (
                            <Lock className="w-6 h-6 text-gray-400" />
                          )}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-600 dark:text-gray-300 mb-4">
                          {phase.description}
                        </p>
                        
                        <div className="space-y-2">
                          <h4 className="font-semibold text-sm">Learning Objectives:</h4>
                          <ul className="space-y-1">
                            {phase.objectives.map((objective, index) => (
                              <li key={index} className="flex items-center space-x-2 text-sm">
                                <CheckCircle className="w-3 h-3 text-green-500" />
                                <span>{objective}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        
                        <div className="mt-4">
                          <Button 
                            variant={isActive ? 'default' : 'outline'}
                            disabled={!isActive}
                            className="w-full"
                            onClick={() => {
                              if (isActive) {
                                startGame();
                              }
                            }}
                          >
                            {isCompleted ? 'Review Phase' : isActive ? 'Start Phase' : 'Locked'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </TabsContent>

          {/* Achievements Tab */}
          <TabsContent value="achievements" className="space-y-6">
            {ACHIEVEMENT_CATEGORIES.map((category, categoryIndex) => (
              <Card key={categoryIndex}>
                <CardHeader>
                  <CardTitle>{category.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {category.achievements.map((achievement, index) => (
                      <div key={index} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold">{achievement.name}</h4>
                          {achievement.progress === 100 && (
                            <Trophy className="w-5 h-5 text-yellow-500" />
                          )}
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                          {achievement.description}
                        </p>
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span>Progress</span>
                            <span>{achievement.progress}%</span>
                          </div>
                          <Progress value={achievement.progress} className="h-2" />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* Leaderboard Tab */}
          <TabsContent value="leaderboard" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Crown className="w-5 h-5 text-yellow-500" />
                  <span>Global Leaderboard</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { rank: 1, name: 'Dr. Sarah Chen', xp: 15420, accuracy: 96.8, streak: 47 },
                    { rank: 2, name: 'Dr. Michael Rodriguez', xp: 14890, accuracy: 95.2, streak: 32 },
                    { rank: 3, name: 'Dr. Emily Johnson', xp: 14156, accuracy: 94.7, streak: 28 },
                    { rank: 4, name: 'You', xp: gameStats.totalXP, accuracy: gameStats.accuracy, streak: gameStats.bestStreak },
                    { rank: 5, name: 'Dr. James Wilson', xp: 12890, accuracy: 92.1, streak: 25 }
                  ].map((player, index) => (
                    <div key={index} className={`flex items-center justify-between p-4 rounded-lg ${
                      player.name === 'You' ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500' : 'bg-gray-50 dark:bg-gray-800'
                    }`}>
                      <div className="flex items-center space-x-4">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                          player.rank === 1 ? 'bg-yellow-500 text-black' :
                          player.rank === 2 ? 'bg-gray-400 text-white' :
                          player.rank === 3 ? 'bg-orange-500 text-white' :
                          'bg-gray-200 text-gray-700'
                        }`}>
                          {player.rank}
                        </div>
                        <div>
                          <h4 className="font-semibold">{player.name}</h4>
                          <p className="text-sm text-gray-500">{player.xp} XP</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{player.accuracy}%</p>
                        <p className="text-sm text-gray-500">{player.streak} streak</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Quick Start Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-16">
        <div className="max-w-4xl mx-auto text-center px-6">
          <h2 className="text-3xl font-bold mb-4">Ready to Master Orthopedic Surgery?</h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of medical professionals advancing their skills through immersive learning.
          </p>
          <Button
            onClick={startGame}
            size="lg"
            className="bg-white text-blue-600 hover:bg-gray-100 font-bold px-8 py-4 text-lg"
          >
            <Play className="w-6 h-6 mr-2" />
            Start Your Journey
          </Button>
        </div>
      </div>

      <Footer isActive={false} />
    </div>
  );
};

export default FractureFury;