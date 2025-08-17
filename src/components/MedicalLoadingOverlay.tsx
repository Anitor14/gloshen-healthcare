import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Activity, Stethoscope, Shield, Zap, Plus, Cross } from 'lucide-react';

interface MedicalLoadingOverlayProps {
  loadingText?: string;
  showProgress?: boolean;
  duration?: number;
  type?: 'route' | 'component' | 'full';
  className?: string;
}

const MedicalLoadingOverlay: React.FC<MedicalLoadingOverlayProps> = ({
  loadingText = "Loading Medical Platform...",
  showProgress = true,
  duration = 2800,
  type = 'route',
  className = ''
}) => {
  const [progress, setProgress] = useState(0);
  const [currentPhase, setCurrentPhase] = useState(0);
  
  const loadingPhases = [
    { text: "Initializing Healthcare System...", icon: Shield },
    { text: "Loading Medical Data...", icon: Activity },
    { text: "Verifying Security Protocols...", icon: Stethoscope },
    { text: "Preparing Professional Interface...", icon: Heart }
  ];

  useEffect(() => {
    const startTime = Date.now();
    let animationFrameId: number;

    const updateProgress = () => {
      const elapsedTime = Date.now() - startTime;
      const calculatedProgress = Math.min((elapsedTime / duration) * 100, 100);
      setProgress(calculatedProgress);

      // Update phase based on progress
      const phaseIndex = Math.floor((calculatedProgress / 100) * loadingPhases.length);
      setCurrentPhase(Math.min(phaseIndex, loadingPhases.length - 1));

      if (elapsedTime < duration) {
        animationFrameId = requestAnimationFrame(updateProgress);
      }
    };

    if (showProgress) {
      animationFrameId = requestAnimationFrame(updateProgress);
    }

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [duration, showProgress]);

  const containerClasses = {
    route: "fixed inset-0 bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 z-[100]",
    component: "absolute inset-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm z-50",
    full: "fixed inset-0 bg-gradient-to-br from-blue-900 via-indigo-900 to-purple-900 z-[101]"
  };

  const CurrentIcon = loadingPhases[currentPhase]?.icon || Heart;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={`${containerClasses[type]} flex flex-col items-center justify-center ${className}`}
      >
        {/* Medical Cross Background Animation */}
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-16 h-16 opacity-10"
              style={{
                left: `${20 + i * 15}%`,
                top: `${10 + (i % 3) * 30}%`,
              }}
              animate={{
                y: [0, -20, 0],
                rotate: [0, 360],
              }}
              transition={{
                duration: 4 + i,
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.5,
              }}
            >
              <Cross className="w-full h-full text-blue-500 dark:text-blue-400" />
            </motion.div>
          ))}
        </div>

        {/* Main Loading Content */}
        <div className="relative z-10 text-center max-w-md w-full px-6">
          {/* Medical Icon with Pulse Animation */}
          <motion.div
            className="relative mb-8"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="relative w-20 h-20 mx-auto">
              {/* Pulsing Background Circle */}
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-red-500 to-pink-500 rounded-full opacity-20"
                animate={{ scale: [1, 1.5, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
              />
              
              {/* Icon Container */}
              <div className="relative w-full h-full bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center shadow-xl">
                <motion.div
                  key={currentPhase}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0, rotate: 180 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                >
                  <CurrentIcon className="w-10 h-10 text-white" />
                </motion.div>
              </div>
            </div>
          </motion.div>

          {/* Loading Text */}
          <motion.h2
            className="text-2xl font-bold text-gray-800 dark:text-white mb-2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            GLOHSEN
          </motion.h2>

          {/* Dynamic Phase Text */}
          <AnimatePresence mode="wait">
            <motion.p
              key={currentPhase}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-gray-600 dark:text-gray-300 mb-6 font-medium"
              transition={{ duration: 0.3 }}
            >
              {showProgress ? loadingPhases[currentPhase]?.text || loadingText : loadingText}
            </motion.p>
          </AnimatePresence>

          {/* Progress Bar */}
          {showProgress && (
            <div className="w-full">
              <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400 mb-2">
                <span>Loading...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              
              <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden shadow-inner">
                <motion.div
                  className="h-full bg-gradient-to-r from-red-500 via-pink-500 to-red-600 rounded-full shadow-sm"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ 
                    type: 'spring', 
                    stiffness: 100, 
                    damping: 15,
                    duration: 0.3 
                  }}
                />
              </div>
            </div>
          )}

          {/* Medical Activity Indicator */}
          <div className="flex items-center justify-center mt-6 space-x-2">
            <motion.div
              className="flex space-x-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {[...Array(4)].map((_, i) => (
                <motion.div
                  key={i}
                  className="w-2 h-2 bg-red-500 rounded-full"
                  animate={{
                    scale: [1, 1.3, 1],
                    opacity: [1, 0.7, 1],
                  }}
                  transition={{
                    duration: 1,
                    repeat: Infinity,
                    delay: i * 0.2,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </motion.div>
          </div>

          {/* Heartbeat Line Animation */}
          <div className="mt-8 w-full h-12 relative overflow-hidden">
            <svg
              width="100%"
              height="48"
              viewBox="0 0 400 48"
              className="absolute inset-0"
            >
              <motion.path
                d="M 0,24 L 50,24 L 60,8 L 70,40 L 80,16 L 90,32 L 100,24 L 400,24"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                className="text-red-500"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ 
                  pathLength: [0, 1, 0], 
                  opacity: [0, 1, 0] 
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            </svg>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default MedicalLoadingOverlay;