import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface LoadingScreenProps {
  loadingText?: string;
  onComplete: () => void;
  duration?: number;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({
  loadingText = "Loading Story...",
  onComplete,
  duration = 2500, // Default duration of 2.5 seconds
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    let animationFrameId: number;

    const updateProgress = () => {
      const elapsedTime = Date.now() - startTime;
      const calculatedProgress = Math.min((elapsedTime / duration) * 100, 100);
      setProgress(calculatedProgress);

      if (elapsedTime < duration) {
        animationFrameId = requestAnimationFrame(updateProgress);
      } else {
        onComplete();
      }
    };

    animationFrameId = requestAnimationFrame(updateProgress);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [duration, onComplete]);

  return (
    <div className="fixed inset-0 bg-gray-900 flex flex-col items-center justify-center z-[100]">
      <div className="w-full max-w-md text-center">
        <motion.h1
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-2xl font-serif font-bold text-white mb-6"
        >
          {loadingText}
        </motion.h1>

        <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
          <motion.div
            className="bg-gradient-to-r from-[#ea384c] to-[#D4AF37] h-2.5 rounded-full"
            initial={{ width: '0%' }}
            animate={{ width: `${progress}%` }}
            transition={{ type: 'spring', stiffness: 50, damping: 20 }}
          />
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="text-white font-mono mt-4"
        >
          {Math.round(progress)}%
        </motion.p>
      </div>
    </div>
  );
};

export default LoadingScreen;
