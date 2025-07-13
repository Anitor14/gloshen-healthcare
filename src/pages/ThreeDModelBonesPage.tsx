import React, { useEffect, useState, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { ArrowLeft, Bone, BookOpen, Activity, Users, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import ThreeDModelBones from '../components/models/ThreeDModelBones';
import PreHeader from '../components/PreHeader';
import Footer from '../components/Footer';
import { useTheme } from '../contexts/ThemeContext';
import { useSound } from '../contexts/SoundContext';

const ThreeDModelBonesPage: React.FC = memo(() => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { playClickSound } = useSound();
  const [showIntro, setShowIntro] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Simulate loading progress
  useEffect(() => {
    if (showIntro) {
      const interval = setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 2;
        });
      }, 50);

      const timer = setTimeout(() => {
        setShowIntro(false);
      }, 3000);

      return () => {
        clearInterval(interval);
        clearTimeout(timer);
      };
    }
  }, [showIntro]);

  const handleBackToGames = () => {
    playClickSound();
    navigate('/games-quizzes');
  };

  const handleBackToHome = () => {
    playClickSound();
    navigate('/');
  };

  // Loading introduction screen
  if (showIntro) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <PreHeader />
        
        <div className="flex items-center justify-center min-h-screen relative">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="text-center space-y-8 max-w-2xl mx-auto px-6"
          >
            {/* Animated Logo */}
            <motion.div
              animate={{ 
                rotate: [0, 5, -5, 0],
                scale: [1, 1.05, 1]
              }}
              transition={{ 
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="flex justify-center"
            >
              <div className="relative">
                <Bone className="w-20 h-20 text-blue-600 dark:text-blue-400" />
                <div className="absolute inset-0 w-20 h-20 bg-blue-200 dark:bg-blue-800 rounded-full opacity-20 animate-pulse" />
              </div>
            </motion.div>

            {/* Title */}
            <div className="space-y-3">
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white">
                3D MODEL BONES
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300">
                Complete Human Skeleton - Interactive Medical Education
              </p>
            </div>

            {/* Features */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
              <div className="flex flex-col items-center space-y-2 p-4 bg-white/50 dark:bg-gray-800/50 rounded-lg backdrop-blur-sm">
                <BookOpen className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Educational</span>
              </div>
              <div className="flex flex-col items-center space-y-2 p-4 bg-white/50 dark:bg-gray-800/50 rounded-lg backdrop-blur-sm">
                <Activity className="w-8 h-8 text-green-600 dark:text-green-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Interactive</span>
              </div>
              <div className="flex flex-col items-center space-y-2 p-4 bg-white/50 dark:bg-gray-800/50 rounded-lg backdrop-blur-sm">
                <Users className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Medical Grade</span>
              </div>
              <div className="flex flex-col items-center space-y-2 p-4 bg-white/50 dark:bg-gray-800/50 rounded-lg backdrop-blur-sm">
                <Zap className="w-8 h-8 text-orange-600 dark:text-orange-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">High Performance</span>
              </div>
            </div>

            {/* Loading Progress */}
            <div className="space-y-3">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Loading 3D Models and Educational Content...
              </div>
              <div className="w-full max-w-md mx-auto bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <motion.div
                  className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full"
                  style={{ width: `${loadingProgress}%` }}
                  transition={{ duration: 0.1 }}
                />
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-500">
                {loadingProgress}% Complete
              </div>
            </div>

            {/* Key Information */}
            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <div className="flex items-center justify-center space-x-4">
                <Badge variant="outline" className="border-blue-500 text-blue-700 dark:text-blue-300">
                  206 Bones
                </Badge>
                <Badge variant="outline" className="border-green-500 text-green-700 dark:text-green-300">
                  8 Categories
                </Badge>
                <Badge variant="outline" className="border-purple-500 text-purple-700 dark:text-purple-300">
                  Educational Hotspots
                </Badge>
                <Badge variant="outline" className="border-orange-500 text-orange-700 dark:text-orange-300">
                  Photorealistic Models
                </Badge>
              </div>
              <p className="max-w-lg mx-auto">
                Explore the complete human skeleton with detailed anatomical information, 
                clinical correlations, and interactive educational features designed for 
                medical students and healthcare professionals.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // Main 3D interface
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-blue-100 dark:from-gray-900 dark:to-gray-800">
      <PreHeader />
      
      {/* Main 3D Component */}
      <div>
        <ThreeDModelBones 
          onBack={handleBackToGames}
          onHome={handleBackToHome}
          initialPerformanceMode={false}
          enableAnalytics={true}
        />
      </div>

      {/* Footer - only visible on larger screens and when not in fullscreen mode */}
      <div className="hidden lg:block">
        <Footer isActive={false} />
      </div>
    </div>
  );
});

ThreeDModelBonesPage.displayName = 'ThreeDModelBonesPage';

export default ThreeDModelBonesPage;