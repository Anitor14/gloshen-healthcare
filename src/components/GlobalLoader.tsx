import React from 'react';
import { motion } from 'framer-motion';

const GlobalLoader: React.FC = () => {
  return (
    <div className="fixed top-0 left-0 w-full h-1 z-[101]">
      <motion.div
        className="h-full bg-gradient-to-r from-[#ea384c] to-[#D4AF37]"
        initial={{ width: '0%' }}
        animate={{ width: '100%' }}
        transition={{
          duration: 2.8, // Should be slightly less than the 3s budget
          ease: 'easeOut',
        }}
      />
    </div>
  );
};

export default GlobalLoader;
