import React from 'react';
import { Helmet } from 'react-helmet-async';
import MedicalVisualizationDemo from '@/components/MedicalVisualizationDemo';

const MedicalDemo: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>Medical Visualization Demo - Advanced 3D Medical Rendering</title>
        <meta 
          name="description" 
          content="Experience cutting-edge medical visualization with AI-powered textures, UE5-style rendering, and Blender pipeline integration. Interactive 3D bone models with fracture simulation."
        />
        <meta name="keywords" content="medical visualization, 3D rendering, AI textures, NVIDIA Canvas, UE5 rendering, Blender pipeline, medical education, bone fractures, anatomical models" />
        <meta property="og:title" content="Medical Visualization Demo - Advanced 3D Medical Rendering" />
        <meta property="og:description" content="Interactive 3D medical visualization with AI-powered features" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Medical Visualization Demo" />
        <meta name="twitter:description" content="Advanced 3D medical rendering with AI-powered textures" />
      </Helmet>
      
      <div className="min-h-screen bg-gray-900">
        <MedicalVisualizationDemo />
      </div>
    </>
  );
};

export default MedicalDemo;