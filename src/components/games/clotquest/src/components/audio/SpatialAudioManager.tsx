import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { PositionalAudio, AudioListener, AudioLoader } from 'three';
import { useFrame } from '@react-three/fiber';

interface AudioSource {
  id: string;
  url: string;
  position: [number, number, number];
  volume: number;
  loop: boolean;
  autoplay: boolean;
  refDistance: number;
  rolloffFactor: number;
  maxDistance: number;
}

interface SpatialAudioManagerProps {
  audioSources: AudioSource[];
  masterVolume: number;
  enabled: boolean;
  onAudioLoad?: (id: string) => void;
  onAudioError?: (id: string, error: Error) => void;
}

export const SpatialAudioManager: React.FC<SpatialAudioManagerProps> = React.memo(({
  audioSources,
  masterVolume = 1.0,
  enabled = true,
  onAudioLoad,
  onAudioError
}) => {
  const { camera, scene } = useThree();
  const audioLoader = useRef(new AudioLoader());
  const audioListener = useRef<AudioListener | null>(null);
  const positionalAudios = useRef<Map<string, PositionalAudio>>(new Map());
  const audioObjects = useRef<Map<string, THREE.Object3D>>(new Map());

  // Initialize audio listener
  useEffect(() => {
    if (!enabled) return;

    try {
      audioListener.current = new AudioListener();
      camera.add(audioListener.current);

      return () => {
        if (audioListener.current) {
          camera.remove(audioListener.current);
        }
      };
    } catch (error) {
      console.error('Failed to initialize audio listener:', error);
    }
  }, [camera, enabled]);

  // Load and setup audio sources
  useEffect(() => {
    if (!enabled || !audioListener.current) return;

    const loadAudioSource = async (source: AudioSource) => {
      try {
        const audioBuffer = await new Promise<AudioBuffer>((resolve, reject) => {
          audioLoader.current.load(
            source.url,
            resolve,
            undefined,
            reject
          );
        });

        // Create positional audio
        const positionalAudio = new PositionalAudio(audioListener.current!);
        positionalAudio.setBuffer(audioBuffer);
        positionalAudio.setVolume(source.volume * masterVolume);
        positionalAudio.setLoop(source.loop);
        positionalAudio.setRefDistance(source.refDistance);
        positionalAudio.setRolloffFactor(source.rolloffFactor);
        positionalAudio.setMaxDistance(source.maxDistance);

        // Create audio object and position it
        const audioObject = new THREE.Object3D();
        audioObject.position.set(...source.position);
        audioObject.add(positionalAudio);
        scene.add(audioObject);

        // Store references
        positionalAudios.current.set(source.id, positionalAudio);
        audioObjects.current.set(source.id, audioObject);

        // Auto-play if specified
        if (source.autoplay) {
          positionalAudio.play();
        }

        onAudioLoad?.(source.id);
      } catch (error) {
        console.error(`Failed to load audio source ${source.id}:`, error);
        onAudioError?.(source.id, error as Error);
      }
    };

    // Load all audio sources
    audioSources.forEach(loadAudioSource);

    // Cleanup function
    return () => {
      positionalAudios.current.forEach((audio, id) => {
        audio.stop();
        const audioObject = audioObjects.current.get(id);
        if (audioObject) {
          scene.remove(audioObject);
        }
      });
      positionalAudios.current.clear();
      audioObjects.current.clear();
    };
  }, [audioSources, enabled, masterVolume, scene, onAudioLoad, onAudioError]);

  // Update master volume
  useEffect(() => {
    positionalAudios.current.forEach((audio, id) => {
      const source = audioSources.find(s => s.id === id);
      if (source) {
        audio.setVolume(source.volume * masterVolume);
      }
    });
  }, [masterVolume, audioSources]);

  // Audio control methods
  const playAudio = useCallback((id: string) => {
    const audio = positionalAudios.current.get(id);
    if (audio && !audio.isPlaying) {
      audio.play();
    }
  }, []);

  const stopAudio = useCallback((id: string) => {
    const audio = positionalAudios.current.get(id);
    if (audio && audio.isPlaying) {
      audio.stop();
    }
  }, []);

  const pauseAudio = useCallback((id: string) => {
    const audio = positionalAudios.current.get(id);
    if (audio && audio.isPlaying) {
      audio.pause();
    }
  }, []);

  const setAudioPosition = useCallback((id: string, position: [number, number, number]) => {
    const audioObject = audioObjects.current.get(id);
    if (audioObject) {
      audioObject.position.set(...position);
    }
  }, []);

  const setAudioVolume = useCallback((id: string, volume: number) => {
    const audio = positionalAudios.current.get(id);
    if (audio) {
      audio.setVolume(volume * masterVolume);
    }
  }, [masterVolume]);

  // Frame update for audio processing
  useFrame(() => {
    if (!enabled || !audioListener.current) return;

    // Update audio listener orientation based on camera
    audioListener.current.updateMatrixWorld();
  });

  // Expose control methods through ref
  React.useImperativeHandle(React.forwardRef(() => null), () => ({
    playAudio,
    stopAudio,
    pauseAudio,
    setAudioPosition,
    setAudioVolume,
    getAudioStatus: (id: string) => {
      const audio = positionalAudios.current.get(id);
      return audio ? {
        isPlaying: audio.isPlaying,
        volume: audio.getVolume(),
        currentTime: audio.context.currentTime
      } : null;
    }
  }));

  return null; // This component doesn't render anything visible
});

// Hook for using spatial audio in components
export const useSpatialAudio = () => {
  const audioManagerRef = useRef<any>(null);

  const playSound = useCallback((id: string) => {
    audioManagerRef.current?.playAudio(id);
  }, []);

  const stopSound = useCallback((id: string) => {
    audioManagerRef.current?.stopAudio(id);
  }, []);

  const pauseSound = useCallback((id: string) => {
    audioManagerRef.current?.pauseAudio(id);
  }, []);

  const setSoundPosition = useCallback((id: string, position: [number, number, number]) => {
    audioManagerRef.current?.setAudioPosition(id, position);
  }, []);

  const setSoundVolume = useCallback((id: string, volume: number) => {
    audioManagerRef.current?.setAudioVolume(id, volume);
  }, []);

  const getSoundStatus = useCallback((id: string) => {
    return audioManagerRef.current?.getAudioStatus(id);
  }, []);

  return {
    audioManagerRef,
    playSound,
    stopSound,
    pauseSound,
    setSoundPosition,
    setSoundVolume,
    getSoundStatus
  };
};

// Predefined audio configurations for ClotQuest levels
export const ClotQuestAudioSources = {
  level1: [
    {
      id: 'cascade-ambient',
      url: '/games/clotquest/audio/cascade-ambient.mp3',
      position: [0, 0, 0] as [number, number, number],
      volume: 0.3,
      loop: true,
      autoplay: true,
      refDistance: 10,
      rolloffFactor: 1,
      maxDistance: 50
    },
    {
      id: 'factor-activation',
      url: '/games/clotquest/audio/factor-activation.mp3',
      position: [0, 0, 0] as [number, number, number],
      volume: 0.5,
      loop: false,
      autoplay: false,
      refDistance: 5,
      rolloffFactor: 2,
      maxDistance: 25
    },
    {
      id: 'inhibitor-warning',
      url: '/games/clotquest/audio/inhibitor-warning.mp3',
      position: [0, 0, 0] as [number, number, number],
      volume: 0.7,
      loop: false,
      autoplay: false,
      refDistance: 8,
      rolloffFactor: 1.5,
      maxDistance: 30
    }
  ],
  level2: [
    {
      id: 'laboratory-ambient',
      url: '/games/clotquest/audio/laboratory-ambient.mp3',
      position: [0, 0, 0] as [number, number, number],
      volume: 0.25,
      loop: true,
      autoplay: true,
      refDistance: 15,
      rolloffFactor: 0.8,
      maxDistance: 60
    },
    {
      id: 'equipment-hum',
      url: '/games/clotquest/audio/equipment-hum.mp3',
      position: [10, 0, 5] as [number, number, number],
      volume: 0.4,
      loop: true,
      autoplay: true,
      refDistance: 3,
      rolloffFactor: 2.5,
      maxDistance: 15
    },
    {
      id: 'sample-processing',
      url: '/games/clotquest/audio/sample-processing.mp3',
      position: [0, 0, 0] as [number, number, number],
      volume: 0.6,
      loop: false,
      autoplay: false,
      refDistance: 5,
      rolloffFactor: 2,
      maxDistance: 20
    }
  ]
};

export default SpatialAudioManager;