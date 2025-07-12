# Medical Games Platform - Accessibility Implementation Guide

## Accessibility Philosophy

The Medical Games Platform is committed to providing inclusive educational experiences for all users, regardless of their abilities. Our accessibility implementation follows WCAG 2.1 AA guidelines while going beyond compliance to create truly inclusive medical education.

## Accessibility Standards

### Compliance Targets
- **WCAG 2.1 AA**: Full compliance across all features
- **Section 508**: Government accessibility standards
- **ADA**: Americans with Disabilities Act compliance
- **EN 301 549**: European accessibility standard
- **Medical Device Accessibility**: FDA guidance compliance

### User Groups Supported
- Visual impairments (blindness, low vision, color blindness)
- Hearing impairments (deafness, hard of hearing)
- Motor impairments (limited mobility, tremors, paralysis)
- Cognitive impairments (dyslexia, ADHD, memory issues)
- Temporary impairments (injuries, fatigue, environmental)

## 1. Visual Accessibility Implementation

### Screen Reader Support
```typescript
// packages/frontend/src/components/accessibility/ScreenReaderSupport.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface ScreenReaderConfig {
  verbosity: 'minimal' | 'standard' | 'detailed';
  spatialDescriptions: boolean;
  medicalTerminology: 'simple' | 'technical';
  navigationAnnouncements: boolean;
  progressAnnouncements: boolean;
}

export interface MedicalElement3D {
  id: string;
  type: 'organ' | 'pathology' | 'annotation' | 'tool';
  name: string;
  description: string;
  position: THREE.Vector3;
  medicalContext: {
    system: string;
    function: string;
    clinicalSignificance: string;
    commonConditions: string[];
  };
  interactionHints: string[];
}

export const ScreenReaderSupport: React.FC<{
  config: ScreenReaderConfig;
  elements: MedicalElement3D[];
  currentFocus?: string;
}> = ({ config, elements, currentFocus }) => {
  const { camera, scene } = useThree();
  const [announcements, setAnnouncements] = useState<string[]>([]);
  const [currentDescription, setCurrentDescription] = useState<string>('');
  const ariaLiveRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  
  // Generate comprehensive descriptions for 3D medical elements
  const generateElementDescription = (element: MedicalElement3D): string => {
    const { name, description, medicalContext, position } = element;
    let desc = '';
    
    // Basic identification
    desc += `${name}. `;
    
    // Medical context based on terminology preference
    if (config.medicalTerminology === 'simple') {
      desc += `This is part of the ${medicalContext.system}. `;
      desc += `It helps with ${medicalContext.function}. `;
    } else {
      desc += `Anatomical structure: ${medicalContext.system}. `;
      desc += `Physiological function: ${medicalContext.function}. `;
      desc += `Clinical significance: ${medicalContext.clinicalSignificance}. `;
    }
    
    // Spatial information if enabled
    if (config.spatialDescriptions) {
      const distance = camera.position.distanceTo(position);
      const direction = getRelativeDirection(camera.position, position);
      desc += `Located ${direction}, approximately ${distance.toFixed(1)} units away. `;
    }
    
    // Interaction hints
    if (element.interactionHints.length > 0) {
      desc += `Available interactions: ${element.interactionHints.join(', ')}. `;
    }
    
    // Detailed description based on verbosity
    if (config.verbosity === 'detailed') {
      desc += description;
      if (medicalContext.commonConditions.length > 0) {
        desc += ` Common related conditions include: ${medicalContext.commonConditions.join(', ')}.`;
      }
    } else if (config.verbosity === 'standard') {
      desc += description.split('.')[0] + '.';
    }
    
    return desc;
  };
  
  // Get relative direction description
  const getRelativeDirection = (from: THREE.Vector3, to: THREE.Vector3): string => {
    const direction = new THREE.Vector3().subVectors(to, from).normalize();
    const camera_forward = new THREE.Vector3(0, 0, -1);
    const camera_right = new THREE.Vector3(1, 0, 0);
    const camera_up = new THREE.Vector3(0, 1, 0);
    
    const forward_dot = direction.dot(camera_forward);
    const right_dot = direction.dot(camera_right);
    const up_dot = direction.dot(camera_up);
    
    let desc = '';
    
    // Vertical position
    if (up_dot > 0.3) desc += 'above ';
    else if (up_dot < -0.3) desc += 'below ';
    
    // Horizontal position
    if (Math.abs(right_dot) > Math.abs(forward_dot)) {
      desc += right_dot > 0 ? 'to the right' : 'to the left';
    } else {
      desc += forward_dot > 0 ? 'in front' : 'behind';
    }
    
    return desc || 'at the same level';
  };
  
  // Handle focus changes
  useEffect(() => {
    if (currentFocus) {
      const element = elements.find(el => el.id === currentFocus);
      if (element) {
        const description = generateElementDescription(element);
        setCurrentDescription(description);
        
        if (config.navigationAnnouncements) {
          announceToScreenReader(`Focused on ${element.name}`);
        }
      }
    }
  }, [currentFocus, elements, config]);
  
  // Announce to screen reader
  const announceToScreenReader = (message: string) => {
    setAnnouncements(prev => [...prev, message]);
    
    // Clear announcement after it's been read
    setTimeout(() => {
      setAnnouncements(prev => prev.slice(1));
    }, 1000);
  };
  
  // Monitor scene changes for automatic announcements
  useEffect(() => {
    const handleSceneChange = (event: CustomEvent) => {
      const { type, data } = event.detail;
      
      switch (type) {
        case 'organ-loaded':
          if (config.progressAnnouncements) {
            announceToScreenReader(`${data.organName} loaded and ready for exploration`);
          }
          break;
        case 'pathology-detected':
          announceToScreenReader(`Pathology detected: ${data.pathologyName}. ${data.description}`);
          break;
        case 'animation-started':
          announceToScreenReader(`Animation started: ${data.animationName}`);
          break;
        case 'quiz-question':
          announceToScreenReader(`Quiz question: ${data.question}`);
          break;
      }
    };
    
    window.addEventListener('medical-scene-change', handleSceneChange as EventListener);
    return () => window.removeEventListener('medical-scene-change', handleSceneChange as EventListener);
  }, [config]);
  
  return (
    <>
      {/* Live region for announcements */}
      <div
        ref={ariaLiveRef}
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcements.map((announcement, index) => (
          <div key={index}>{announcement}</div>
        ))}
      </div>
      
      {/* Current element description */}
      <div
        ref={descriptionRef}
        id="current-element-description"
        className="sr-only"
        aria-live="polite"
      >
        {currentDescription}
      </div>
      
      {/* Hidden navigation instructions */}
      <div className="sr-only">
        <h2>3D Medical Scene Navigation Instructions</h2>
        <p>
          Use Tab to navigate between interactive elements. 
          Use arrow keys to rotate the view. 
          Use + and - keys to zoom in and out. 
          Press Space to interact with the focused element. 
          Press I for detailed information about the current element.
        </p>
      </div>
    </>
  );
};
```

### High Contrast and Visual Customization
```typescript
// packages/frontend/src/components/accessibility/VisualCustomization.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import * as THREE from 'three';

export interface VisualAccessibilityConfig {
  highContrast: boolean;
  colorBlindnessType: 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  reducedMotion: boolean;
  focusIndicators: 'standard' | 'enhanced' | 'high-visibility';
  colorCoding: boolean;
  textureAlternatives: boolean;
}

const VisualAccessibilityContext = createContext<{
  config: VisualAccessibilityConfig;
  updateConfig: (updates: Partial<VisualAccessibilityConfig>) => void;
  applyToMaterial: (material: THREE.Material) => THREE.Material;
}>({} as any);

export const VisualAccessibilityProvider: React.FC<{
  children: React.ReactNode;
  initialConfig?: Partial<VisualAccessibilityConfig>;
}> = ({ children, initialConfig = {} }) => {
  const [config, setConfig] = useState<VisualAccessibilityConfig>({
    highContrast: false,
    colorBlindnessType: 'none',
    fontSize: 'medium',
    reducedMotion: false,
    focusIndicators: 'standard',
    colorCoding: true,
    textureAlternatives: false,
    ...initialConfig
  });
  
  const updateConfig = (updates: Partial<VisualAccessibilityConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  };
  
  // Color blindness simulation matrices
  const colorBlindnessMatrices = {
    protanopia: new THREE.Matrix3().set(
      0.567, 0.433, 0,
      0.558, 0.442, 0,
      0, 0.242, 0.758
    ),
    deuteranopia: new THREE.Matrix3().set(
      0.625, 0.375, 0,
      0.7, 0.3, 0,
      0, 0.3, 0.7
    ),
    tritanopia: new THREE.Matrix3().set(
      0.95, 0.05, 0,
      0, 0.433, 0.567,
      0, 0.475, 0.525
    ),
    achromatopsia: new THREE.Matrix3().set(
      0.299, 0.587, 0.114,
      0.299, 0.587, 0.114,
      0.299, 0.587, 0.114
    )
  };
  
  // Apply accessibility modifications to materials
  const applyToMaterial = (material: THREE.Material): THREE.Material => {
    const modifiedMaterial = material.clone();
    
    // High contrast adjustments
    if (config.highContrast) {
      if (modifiedMaterial instanceof THREE.MeshStandardMaterial) {
        // Increase contrast
        modifiedMaterial.roughness = modifiedMaterial.roughness > 0.5 ? 1.0 : 0.0;
        modifiedMaterial.metalness = modifiedMaterial.metalness > 0.5 ? 1.0 : 0.0;
        
        // Enhance edge definition
        if (modifiedMaterial.map) {
          modifiedMaterial.map = enhanceContrast(modifiedMaterial.map);
        }
      }
    }
    
    // Color blindness compensation
    if (config.colorBlindnessType !== 'none') {
      const matrix = colorBlindnessMatrices[config.colorBlindnessType];
      if (modifiedMaterial instanceof THREE.MeshStandardMaterial && modifiedMaterial.map) {
        modifiedMaterial.map = applyColorBlindnessFilter(modifiedMaterial.map, matrix);
      }
    }
    
    // Texture alternatives for better accessibility
    if (config.textureAlternatives) {
      modifiedMaterial = addTextureAlternatives(modifiedMaterial);
    }
    
    return modifiedMaterial;
  };
  
  // Enhance texture contrast
  const enhanceContrast = (texture: THREE.Texture): THREE.Texture => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    
    canvas.width = texture.image.width;
    canvas.height = texture.image.height;
    
    ctx.drawImage(texture.image, 0, 0);
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Apply contrast enhancement
    const contrast = 1.5;
    const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
    
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.max(0, Math.min(255, factor * (data[i] - 128) + 128));     // R
      data[i + 1] = Math.max(0, Math.min(255, factor * (data[i + 1] - 128) + 128)); // G
      data[i + 2] = Math.max(0, Math.min(255, factor * (data[i + 2] - 128) + 128)); // B
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    const enhancedTexture = new THREE.CanvasTexture(canvas);
    enhancedTexture.wrapS = texture.wrapS;
    enhancedTexture.wrapT = texture.wrapT;
    enhancedTexture.minFilter = texture.minFilter;
    enhancedTexture.magFilter = texture.magFilter;
    
    return enhancedTexture;
  };
  
  // Apply color blindness filter
  const applyColorBlindnessFilter = (texture: THREE.Texture, matrix: THREE.Matrix3): THREE.Texture => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    
    canvas.width = texture.image.width;
    canvas.height = texture.image.height;
    
    ctx.drawImage(texture.image, 0, 0);
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      
      const color = new THREE.Vector3(r, g, b);
      color.applyMatrix3(matrix);
      
      data[i] = Math.max(0, Math.min(255, color.x * 255));
      data[i + 1] = Math.max(0, Math.min(255, color.y * 255));
      data[i + 2] = Math.max(0, Math.min(255, color.z * 255));
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    const filteredTexture = new THREE.CanvasTexture(canvas);
    filteredTexture.wrapS = texture.wrapS;
    filteredTexture.wrapT = texture.wrapT;
    filteredTexture.minFilter = texture.minFilter;
    filteredTexture.magFilter = texture.magFilter;
    
    return filteredTexture;
  };
  
  // Add texture alternatives (patterns, shapes)
  const addTextureAlternatives = (material: THREE.Material): THREE.Material => {
    if (material instanceof THREE.MeshStandardMaterial) {
      // Add pattern-based identification
      const patternTexture = generatePatternTexture(material.color);
      
      // Combine with existing texture or replace
      if (material.map) {
        material.map = combineTextures(material.map, patternTexture);
      } else {
        material.map = patternTexture;
      }
    }
    
    return material;
  };
  
  // Generate pattern texture for identification
  const generatePatternTexture = (color: THREE.Color): THREE.Texture => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = 256;
    canvas.height = 256;
    
    // Create distinctive patterns based on color
    const hsl = color.getHSL({ h: 0, s: 0, l: 0 });
    
    ctx.fillStyle = `hsl(${hsl.h * 360}, ${hsl.s * 100}%, ${hsl.l * 100}%)`;
    ctx.fillRect(0, 0, 256, 256);
    
    // Add pattern based on hue
    ctx.strokeStyle = hsl.l > 0.5 ? '#000000' : '#ffffff';
    ctx.lineWidth = 2;
    
    if (hsl.h < 0.16) { // Red - diagonal lines
      for (let i = 0; i < 256; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 256, 256);
        ctx.stroke();
      }
    } else if (hsl.h < 0.33) { // Yellow - dots
      for (let x = 8; x < 256; x += 16) {
        for (let y = 8; y < 256; y += 16) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (hsl.h < 0.66) { // Blue - horizontal lines
      for (let i = 0; i < 256; i += 16) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(256, i);
        ctx.stroke();
      }
    } else { // Purple - crosshatch
      for (let i = 0; i < 256; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 256);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(256, i);
        ctx.stroke();
      }
    }
    
    return new THREE.CanvasTexture(canvas);
  };
  
  // Combine two textures
  const combineTextures = (texture1: THREE.Texture, texture2: THREE.Texture): THREE.Texture => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    
    canvas.width = Math.max(texture1.image.width, texture2.image.width);
    canvas.height = Math.max(texture1.image.height, texture2.image.height);
    
    // Draw first texture
    ctx.drawImage(texture1.image, 0, 0, canvas.width, canvas.height);
    
    // Overlay second texture with blend mode
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.3;
    ctx.drawImage(texture2.image, 0, 0, canvas.width, canvas.height);
    
    return new THREE.CanvasTexture(canvas);
  };
  
  // Apply CSS custom properties for UI accessibility
  useEffect(() => {
    const root = document.documentElement;
    
    // Font size
    const fontSizes = {
      small: '14px',
      medium: '16px',
      large: '20px',
      'extra-large': '24px'
    };
    root.style.setProperty('--base-font-size', fontSizes[config.fontSize]);
    
    // High contrast
    if (config.highContrast) {
      root.style.setProperty('--bg-color', '#000000');
      root.style.setProperty('--text-color', '#ffffff');
      root.style.setProperty('--accent-color', '#ffff00');
      root.style.setProperty('--border-color', '#ffffff');
    } else {
      root.style.removeProperty('--bg-color');
      root.style.removeProperty('--text-color');
      root.style.removeProperty('--accent-color');
      root.style.removeProperty('--border-color');
    }
    
    // Reduced motion
    if (config.reducedMotion) {
      root.style.setProperty('--animation-duration', '0.01ms');
      root.style.setProperty('--transition-duration', '0.01ms');
    } else {
      root.style.removeProperty('--animation-duration');
      root.style.removeProperty('--transition-duration');
    }
    
    // Focus indicators
    const focusStyles = {
      standard: '2px solid #0066cc',
      enhanced: '3px solid #ffff00',
      'high-visibility': '4px solid #ff0000'
    };
    root.style.setProperty('--focus-outline', focusStyles[config.focusIndicators]);
    
  }, [config]);
  
  return (
    <VisualAccessibilityContext.Provider value={{ config, updateConfig, applyToMaterial }}>
      {children}
    </VisualAccessibilityContext.Provider>
  );
};

export const useVisualAccessibility = () => {
  const context = useContext(VisualAccessibilityContext);
  if (!context) {
    throw new Error('useVisualAccessibility must be used within VisualAccessibilityProvider');
  }
  return context;
};
```

## 2. Motor Accessibility Implementation

### Alternative Input Methods
```typescript
// packages/frontend/src/components/accessibility/AlternativeInputs.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface InputAccessibilityConfig {
  keyboardNavigation: boolean;
  voiceControl: boolean;
  eyeTracking: boolean;
  switchControl: boolean;
  dwellTime: number; // milliseconds
  gestureAlternatives: boolean;
  customKeyBindings: Record<string, string>;
}

export interface AccessibleInteraction {
  id: string;
  type: 'rotate' | 'zoom' | 'select' | 'navigate' | 'activate';
  description: string;
  keyboardShortcut?: string;
  voiceCommand?: string;
  dwellTarget?: boolean;
  alternatives: string[];
}

export const AlternativeInputManager: React.FC<{
  config: InputAccessibilityConfig;
  interactions: AccessibleInteraction[];
  onInteraction: (type: string, data: any) => void;
}> = ({ config, interactions, onInteraction }) => {
  const { camera, gl } = useThree();
  const [currentFocus, setCurrentFocus] = useState<string | null>(null);
  const [dwellTimer, setDwellTimer] = useState<number | null>(null);
  const [voiceRecognition, setVoiceRecognition] = useState<SpeechRecognition | null>(null);
  const [eyeTracker, setEyeTracker] = useState<any>(null);
  const focusIndicatorRef = useRef<HTMLDivElement>(null);
  
  // Keyboard navigation implementation
  useEffect(() => {
    if (!config.keyboardNavigation) return;
    
    const handleKeyDown = (event: KeyboardEvent) => {
      const { key, ctrlKey, altKey, shiftKey } = event;
      
      // Custom key bindings
      const customAction = config.customKeyBindings[key];
      if (customAction) {
        event.preventDefault();
        onInteraction(customAction, { key, modifiers: { ctrlKey, altKey, shiftKey } });
        return;
      }
      
      // Standard navigation
      switch (key) {
        case 'Tab':
          event.preventDefault();
          navigateToNext(!shiftKey);
          break;
        case 'Enter':
        case ' ':
          event.preventDefault();
          if (currentFocus) {
            activateElement(currentFocus);
          }
          break;
        case 'ArrowUp':
          event.preventDefault();
          onInteraction('rotate', { axis: 'x', direction: -1 });
          break;
        case 'ArrowDown':
          event.preventDefault();
          onInteraction('rotate', { axis: 'x', direction: 1 });
          break;
        case 'ArrowLeft':
          event.preventDefault();
          onInteraction('rotate', { axis: 'y', direction: -1 });
          break;
        case 'ArrowRight':
          event.preventDefault();
          onInteraction('rotate', { axis: 'y', direction: 1 });
          break;
        case '+':
        case '=':
          event.preventDefault();
          onInteraction('zoom', { direction: 1 });
          break;
        case '-':
          event.preventDefault();
          onInteraction('zoom', { direction: -1 });
          break;
        case 'Home':
          event.preventDefault();
          onInteraction('reset-view', {});
          break;
        case 'i':
        case 'I':
          event.preventDefault();
          if (currentFocus) {
            showElementInfo(currentFocus);
          }
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [config.keyboardNavigation, currentFocus, config.customKeyBindings, onInteraction]);
  
  // Voice control implementation
  useEffect(() => {
    if (!config.voiceControl || !('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      return;
    }
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
      handleVoiceCommand(transcript);
    };
    
    recognition.onerror = (event: any) => {
      console.warn('Voice recognition error:', event.error);
    };
    
    recognition.start();
    setVoiceRecognition(recognition);
    
    return () => {
      recognition.stop();
    };
  }, [config.voiceControl]);
  
  // Handle voice commands
  const handleVoiceCommand = useCallback((command: string) => {
    // Find matching interaction
    const interaction = interactions.find(i => 
      i.voiceCommand && command.includes(i.voiceCommand.toLowerCase())
    );
    
    if (interaction) {
      onInteraction(interaction.type, { command, source: 'voice' });
      announceAction(`Executed: ${interaction.description}`);
      return;
    }
    
    // Built-in voice commands
    if (command.includes('rotate left')) {
      onInteraction('rotate', { axis: 'y', direction: -1, source: 'voice' });
    } else if (command.includes('rotate right')) {
      onInteraction('rotate', { axis: 'y', direction: 1, source: 'voice' });
    } else if (command.includes('rotate up')) {
      onInteraction('rotate', { axis: 'x', direction: -1, source: 'voice' });
    } else if (command.includes('rotate down')) {
      onInteraction('rotate', { axis: 'x', direction: 1, source: 'voice' });
    } else if (command.includes('zoom in')) {
      onInteraction('zoom', { direction: 1, source: 'voice' });
    } else if (command.includes('zoom out')) {
      onInteraction('zoom', { direction: -1, source: 'voice' });
    } else if (command.includes('reset view')) {
      onInteraction('reset-view', { source: 'voice' });
    } else if (command.includes('next element')) {
      navigateToNext(true);
    } else if (command.includes('previous element')) {
      navigateToNext(false);
    } else if (command.includes('select') || command.includes('activate')) {
      if (currentFocus) {
        activateElement(currentFocus);
      }
    } else {
      announceAction(`Command not recognized: ${command}`);
    }
  }, [interactions, currentFocus, onInteraction]);
  
  // Eye tracking implementation (requires external library)
  useEffect(() => {
    if (!config.eyeTracking) return;
    
    // Initialize eye tracking (pseudo-code - would require actual eye tracking library)
    const initEyeTracking = async () => {
      try {
        // This would be replaced with actual eye tracking initialization
        const tracker = {
          onGaze: (x: number, y: number) => {
            handleGazePoint(x, y);
          },
          onBlink: () => {
            if (currentFocus) {
              activateElement(currentFocus);
            }
          }
        };
        
        setEyeTracker(tracker);
      } catch (error) {
        console.warn('Eye tracking initialization failed:', error);
      }
    };
    
    initEyeTracking();
  }, [config.eyeTracking, currentFocus]);
  
  // Handle gaze point for eye tracking
  const handleGazePoint = useCallback((x: number, y: number) => {
    // Convert screen coordinates to 3D world coordinates
    const mouse = new THREE.Vector2(
      (x / window.innerWidth) * 2 - 1,
      -(y / window.innerHeight) * 2 + 1
    );
    
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    
    // Find intersected objects
    const intersects = raycaster.intersectObjects(gl.scene.children, true);
    
    if (intersects.length > 0) {
      const object = intersects[0].object;
      const elementId = object.userData.accessibilityId;
      
      if (elementId && elementId !== currentFocus) {
        setCurrentFocus(elementId);
        
        // Start dwell timer if enabled
        if (config.dwellTime > 0) {
          if (dwellTimer) {
            clearTimeout(dwellTimer);
          }
          
          const timer = window.setTimeout(() => {
            activateElement(elementId);
          }, config.dwellTime);
          
          setDwellTimer(timer);
        }
      }
    }
  }, [camera, gl.scene, currentFocus, config.dwellTime, dwellTimer]);
  
  // Switch control implementation
  useEffect(() => {
    if (!config.switchControl) return;
    
    const handleSwitchInput = (event: KeyboardEvent) => {
      // Switch 1: Space bar - navigate
      if (event.code === 'Space') {
        event.preventDefault();
        navigateToNext(true);
      }
      
      // Switch 2: Enter - activate
      if (event.code === 'Enter') {
        event.preventDefault();
        if (currentFocus) {
          activateElement(currentFocus);
        }
      }
    };
    
    window.addEventListener('keydown', handleSwitchInput);
    return () => window.removeEventListener('keydown', handleSwitchInput);
  }, [config.switchControl, currentFocus]);
  
  // Navigate to next/previous element
  const navigateToNext = useCallback((forward: boolean) => {
    const focusableElements = interactions.filter(i => i.type === 'select' || i.type === 'activate');
    
    if (focusableElements.length === 0) return;
    
    let currentIndex = currentFocus ? 
      focusableElements.findIndex(el => el.id === currentFocus) : -1;
    
    if (forward) {
      currentIndex = (currentIndex + 1) % focusableElements.length;
    } else {
      currentIndex = currentIndex <= 0 ? focusableElements.length - 1 : currentIndex - 1;
    }
    
    const newFocus = focusableElements[currentIndex].id;
    setCurrentFocus(newFocus);
    
    // Announce navigation
    const element = focusableElements[currentIndex];
    announceAction(`Focused on ${element.description}`);
    
    // Update visual focus indicator
    updateFocusIndicator(newFocus);
  }, [interactions, currentFocus]);
  
  // Activate focused element
  const activateElement = useCallback((elementId: string) => {
    const interaction = interactions.find(i => i.id === elementId);
    if (interaction) {
      onInteraction(interaction.type, { elementId, source: 'accessibility' });
      announceAction(`Activated ${interaction.description}`);
    }
  }, [interactions, onInteraction]);
  
  // Show element information
  const showElementInfo = useCallback((elementId: string) => {
    const interaction = interactions.find(i => i.id === elementId);
    if (interaction) {
      const info = `${interaction.description}. Available alternatives: ${interaction.alternatives.join(', ')}`;
      announceAction(info);
    }
  }, [interactions]);
  
  // Update visual focus indicator
  const updateFocusIndicator = useCallback((elementId: string) => {
    // This would update a visual indicator showing the currently focused element
    if (focusIndicatorRef.current) {
      focusIndicatorRef.current.setAttribute('data-focused-element', elementId);
    }
  }, []);
  
  // Announce action to screen reader
  const announceAction = useCallback((message: string) => {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }, []);
  
  // Cleanup
  useEffect(() => {
    return () => {
      if (dwellTimer) {
        clearTimeout(dwellTimer);
      }
      if (voiceRecognition) {
        voiceRecognition.stop();
      }
    };
  }, [dwellTimer, voiceRecognition]);
  
  return (
    <div className="alternative-inputs-manager">
      {/* Focus indicator */}
      <div
        ref={focusIndicatorRef}
        className="focus-indicator"
        aria-hidden="true"
      />
      
      {/* Voice control status */}
      {config.voiceControl && (
        <div className="sr-only" aria-live="polite">
          Voice control is active. Say commands like "rotate left", "zoom in", or "select".
        </div>
      )}
      
      {/* Switch control instructions */}
      {config.switchControl && (
        <div className="sr-only">
          Switch control is active. Use your primary switch to navigate and secondary switch to activate.
        </div>
      )}
      
      {/* Eye tracking status */}
      {config.eyeTracking && (
        <div className="sr-only" aria-live="polite">
          Eye tracking is active. Look at elements to focus, blink to activate.
        </div>
      )}
    </div>
  );
};
```

## 3. Cognitive Accessibility Implementation

### Simplified Interface and Memory Aids
```typescript
// packages/frontend/src/components/accessibility/CognitiveSupport.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';

export interface CognitiveAccessibilityConfig {
  simplifiedInterface: boolean;
  memoryAids: boolean;
  progressTracking: boolean;
  timeExtensions: boolean;
  distractionReduction: boolean;
  readingSupport: boolean;
  comprehensionLevel: 'basic' | 'intermediate' | 'advanced';
  attentionSupport: boolean;
}

export interface MemoryAid {
  id: string;
  type: 'reminder' | 'progress' | 'instruction' | 'definition';
  content: string;
  trigger: 'time' | 'location' | 'action';
  priority: 'low' | 'medium' | 'high';
}

export const CognitiveSupport: React.FC<{
  config: CognitiveAccessibilityConfig;
  currentContext: string;
  userProgress: any;
  onConfigChange: (updates: Partial<CognitiveAccessibilityConfig>) => void;
}> = ({ config, currentContext, userProgress, onConfigChange }) => {
  const [memoryAids, setMemoryAids] = useState<MemoryAid[]>([]);
  const [currentReminder, setCurrentReminder] = useState<MemoryAid | null>(null);
  const [readingPosition, setReadingPosition] = useState<number>(0);
  const [comprehensionCheck, setComprehensionCheck] = useState<boolean>(false);
  const reminderTimerRef = useRef<number | null>(null);
  
  // Initialize memory aids based on context
  useEffect(() => {
    const contextAids = generateContextualMemoryAids(currentContext, config.comprehensionLevel);
    setMemoryAids(contextAids);
  }, [currentContext, config.comprehensionLevel]);
  
  // Generate contextual memory aids
  const generateContextualMemoryAids = (context: string, level: string): MemoryAid[] => {
    const aids: MemoryAid[] = [];
    
    // Context-specific aids
    switch (context) {
      case 'heart-anatomy':
        aids.push({
          id: 'heart-chambers',
          type: 'reminder',
          content: level === 'basic' ? 
            'Remember: The heart has 4 chambers - 2 on top (atria) and 2 on bottom (ventricles)' :
            'Remember: The heart consists of four chambers: right atrium, left atrium, right ventricle, and left ventricle',
          trigger: 'location',
          priority: 'high'
        });
        
        aids.push({
          id: 'blood-flow',
          type: 'instruction',
          content: level === 'basic' ?
            'Blood flows: Body → Right side → Lungs → Left side → Body' :
            'Systemic circulation: Body → Right atrium → Right ventricle → Pulmonary circulation → Left atrium → Left ventricle → Body',
          trigger: 'action',
          priority: 'medium'
        });
        break;
        
      case 'respiratory-system':
        aids.push({
          id: 'breathing-process',
          type: 'reminder',
          content: level === 'basic' ?
            'Breathing: Air goes in through nose/mouth → lungs → oxygen to blood' :
            'Respiration: Inspiration (diaphragm contracts, lungs expand) → Gas exchange (O2 in, CO2 out) → Expiration (diaphragm relaxes)',
          trigger: 'location',
          priority: 'high'
        });
        break;
    }
    
    // General learning aids
    aids.push({
      id: 'progress-reminder',
      type: 'progress',
      content: `You've completed ${userProgress.completedSections || 0} sections. Keep going!`,
      trigger: 'time',
      priority: 'low'
    });
    
    return aids;
  };
  
  // Simplified interface rendering
  const renderSimplifiedInterface = () => {
    if (!config.simplifiedInterface) return null;
    
    return (
      <div className="simplified-interface">
        <div className="simple-navigation">
          <button className="nav-button nav-button--large">
            <span className="nav-icon">←</span>
            <span className="nav-text">Back</span>
          </button>
          
          <button className="nav-button nav-button--large nav-button--primary">
            <span className="nav-icon">▶</span>
            <span className="nav-text">Continue</span>
          </button>
          
          <button className="nav-button nav-button--large">
            <span className="nav-icon">?</span>
            <span className="nav-text">Help</span>
          </button>
        </div>
        
        <div className="simple-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ width: `${(userProgress.completedSections / userProgress.totalSections) * 100}%` }}
            />
          </div>
          <div className="progress-text">
            Step {userProgress.currentSection} of {userProgress.totalSections}
          </div>
        </div>
      </div>
    );
  };
  
  // Memory aids display
  const renderMemoryAids = () => {
    if (!config.memoryAids) return null;
    
    return (
      <div className="memory-aids">
        {memoryAids.filter(aid => aid.priority === 'high').map(aid => (
          <div key={aid.id} className={`memory-aid memory-aid--${aid.type}`}>
            <div className="memory-aid__icon">
              {aid.type === 'reminder' && '💡'}
              {aid.type === 'instruction' && '📋'}
              {aid.type === 'definition' && '📖'}
              {aid.type === 'progress' && '📊'}
            </div>
            <div className="memory-aid__content">
              {aid.content}
            </div>
            <button 
              className="memory-aid__dismiss"
              onClick={() => dismissMemoryAid(aid.id)}
              aria-label={`Dismiss ${aid.type}`}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    );
  };
  
  // Reading support
  const renderReadingSupport = () => {
    if (!config.readingSupport) return null;
    
    return (
      <div className="reading-support">
        <div className="reading-controls">
          <button 
            className="reading-button"
            onClick={() => adjustReadingSpeed(-0.2)}
            aria-label="Slow down reading"
          >
            🐌 Slower
          </button>
          
          <button 
            className="reading-button"
            onClick={() => adjustReadingSpeed(0.2)}
            aria-label="Speed up reading"
          >
            🐰 Faster
          </button>
          
          <button 
            className="reading-button"
            onClick={toggleReadAloud}
            aria-label="Toggle read aloud"
          >
            🔊 Read Aloud
          </button>
          
          <button 
            className="reading-button"
            onClick={showDefinitions}
            aria-label="Show definitions"
          >
            📖 Definitions
          </button>
        </div>
        
        {comprehensionCheck && (
          <div className="comprehension-check">
            <h3>Quick Check</h3>
            <p>What did you just learn about?</p>
            <div className="comprehension-options">
              <button className="option-button">Heart chambers</button>
              <button className="option-button">Blood flow</button>
              <button className="option-button">Breathing</button>
              <button className="option-button">I need to review</button>
            </div>
          </div>
        )}
      </div>
    );
  };
  
  // Attention support
  const renderAttentionSupport = () => {
    if (!config.attentionSupport) return null;
    
    return (
      <div className="attention-support">
        <div className="focus-indicator">
          <div className="focus-ring" />
          <div className="focus-text">Focus here</div>
        </div>
        
        <div className="distraction-controls">
          <button 
            className={`distraction-button ${config.distractionReduction ? 'active' : ''}`}
            onClick={() => onConfigChange({ distractionReduction: !config.distractionReduction })}
          >
            {config.distractionReduction ? '👁️ Show all' : '🚫 Reduce distractions'}
          </button>
          
          <button 
            className="break-reminder-button"
            onClick={scheduleBreakReminder}
          >
            ⏰ Break reminder
          </button>
        </div>
      </div>
    );
  };
  
  // Helper functions
  const dismissMemoryAid = (aidId: string) => {
    setMemoryAids(prev => prev.filter(aid => aid.id !== aidId));
  };
  
  const adjustReadingSpeed = (delta: number) => {
    // Adjust text-to-speech speed or reading highlight speed
    const currentSpeed = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--reading-speed') || '1');
    const newSpeed = Math.max(0.5, Math.min(2, currentSpeed + delta));
    document.documentElement.style.setProperty('--reading-speed', newSpeed.toString());
  };
  
  const toggleReadAloud = () => {
    if ('speechSynthesis' in window) {
      if (speechSynthesis.speaking) {
        speechSynthesis.cancel();
      } else {
        const text = document.querySelector('.main-content')?.textContent || '';
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.8;
        utterance.pitch = 1;
        speechSynthesis.speak(utterance);
      }
    }
  };
  
  const showDefinitions = () => {
    // Toggle definition tooltips
    document.body.classList.toggle('show-definitions');
  };
  
  const scheduleBreakReminder = () => {
    if (reminderTimerRef.current) {
      clearTimeout(reminderTimerRef.current);
    }
    
    reminderTimerRef.current = window.setTimeout(() => {
      setCurrentReminder({
        id: 'break-reminder',
        type: 'reminder',
        content: 'Time for a break! Take a few minutes to rest your eyes and mind.',
        trigger: 'time',
        priority: 'high'
      });
    }, 20 * 60 * 1000); // 20 minutes
  };
  
  // Periodic comprehension checks
  useEffect(() => {
    if (!config.readingSupport) return;
    
    const checkInterval = setInterval(() => {
      setComprehensionCheck(true);
      
      // Auto-hide after 30 seconds
      setTimeout(() => {
        setComprehensionCheck(false);
      }, 30000);
    }, 5 * 60 * 1000); // Every 5 minutes
    
    return () => clearInterval(checkInterval);
  }, [config.readingSupport]);
  
  // Apply distraction reduction
  useEffect(() => {
    if (config.distractionReduction) {
      document.body.classList.add('distraction-reduced');
    } else {
      document.body.classList.remove('distraction-reduced');
    }
  }, [config.distractionReduction]);
  
  return (
    <div className="cognitive-support">
      {renderSimplifiedInterface()}
      {renderMemoryAids()}
      {renderReadingSupport()}
      {renderAttentionSupport()}
      
      {/* Current reminder modal */}
      {currentReminder && (
        <div className="reminder-modal">
          <div className="reminder-content">
            <h3>Reminder</h3>
            <p>{currentReminder.content}</p>
            <button 
              className="reminder-dismiss"
              onClick={() => setCurrentReminder(null)}
            >
              Got it!
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
```

This comprehensive accessibility implementation guide ensures that the medical games platform provides inclusive experiences for users with diverse abilities, meeting and exceeding WCAG 2.1 AA standards while maintaining the educational effectiveness of the medical content.