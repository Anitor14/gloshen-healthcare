import React, { useRef, useEffect, useCallback } from 'react';
import { useThree } from '@react-three/fiber';
import { Audio, AudioListener, AudioLoader } from 'three';

interface AudioFeedbackConfig {
  success: string;
  error: string;
  warning: string;
  interaction: string;
  completion: string;
  transition: string;
  hover: string;
  click: string;
}

interface ContextualAudioFeedbackProps {
  config: AudioFeedbackConfig;
  volume: number;
  enabled: boolean;
  onAudioLoad?: (type: string) => void;
  onAudioError?: (type: string, error: Error) => void;
}

export const ContextualAudioFeedback: React.FC<ContextualAudioFeedbackProps> = ({
  config,
  volume = 0.5,
  enabled = true,
  onAudioLoad,
  onAudioError
}) => {
  const { camera } = useThree();
  const audioLoader = useRef(new AudioLoader());
  const audioListener = useRef<AudioListener | null>(null);
  const audioBuffers = useRef<Map<string, AudioBuffer>>(new Map());
  const audioInstances = useRef<Map<string, Audio>>(new Map());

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
      console.error('Failed to initialize contextual audio listener:', error);
    }
  }, [camera, enabled]);

  // Load audio files
  useEffect(() => {
    if (!enabled || !audioListener.current) return;

    const loadAudioFile = async (type: string, url: string) => {
      try {
        const audioBuffer = await new Promise<AudioBuffer>((resolve, reject) => {
          audioLoader.current.load(url, resolve, undefined, reject);
        });

        audioBuffers.current.set(type, audioBuffer);

        // Create audio instance
        const audio = new Audio(audioListener.current!);
        audio.setBuffer(audioBuffer);
        audio.setVolume(volume);
        audioInstances.current.set(type, audio);

        onAudioLoad?.(type);
      } catch (error) {
        console.error(`Failed to load ${type} audio:`, error);
        onAudioError?.(type, error as Error);
      }
    };

    // Load all audio types
    Object.entries(config).forEach(([type, url]) => {
      loadAudioFile(type, url);
    });

    return () => {
      audioInstances.current.forEach(audio => {
        if (audio.isPlaying) {
          audio.stop();
        }
      });
      audioInstances.current.clear();
      audioBuffers.current.clear();
    };
  }, [config, enabled, volume, onAudioLoad, onAudioError]);

  // Update volume
  useEffect(() => {
    audioInstances.current.forEach(audio => {
      audio.setVolume(volume);
    });
  }, [volume]);

  // Audio playback methods
  const playFeedback = useCallback((type: keyof AudioFeedbackConfig, options?: {
    volume?: number;
    playbackRate?: number;
    delay?: number;
  }) => {
    if (!enabled) return;

    const audio = audioInstances.current.get(type);
    if (!audio) return;

    // Stop current playback if playing
    if (audio.isPlaying) {
      audio.stop();
    }

    // Apply options
    if (options?.volume !== undefined) {
      audio.setVolume(options.volume);
    }
    if (options?.playbackRate !== undefined) {
      audio.setPlaybackRate(options.playbackRate);
    }

    // Play with optional delay
    if (options?.delay) {
      setTimeout(() => {
        audio.play();
      }, options.delay);
    } else {
      audio.play();
    }

    // Reset volume after playback if it was modified
    if (options?.volume !== undefined) {
      setTimeout(() => {
        audio.setVolume(volume);
      }, 100);
    }
  }, [enabled, volume]);

  // Convenience methods for common feedback types
  const playSuccess = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    playFeedback('success', options);
  }, [playFeedback]);

  const playError = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    playFeedback('error', options);
  }, [playFeedback]);

  const playWarning = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    playFeedback('warning', options);
  }, [playFeedback]);

  const playInteraction = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    playFeedback('interaction', options);
  }, [playFeedback]);

  const playCompletion = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    playFeedback('completion', options);
  }, [playFeedback]);

  const playTransition = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    playFeedback('transition', options);
  }, [playFeedback]);

  const playHover = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    playFeedback('hover', { volume: 0.3, ...options });
  }, [playFeedback]);

  const playClick = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    playFeedback('click', { volume: 0.4, ...options });
  }, [playFeedback]);

  // Expose methods through ref
  React.useImperativeHandle(React.forwardRef(() => null), () => ({
    playFeedback,
    playSuccess,
    playError,
    playWarning,
    playInteraction,
    playCompletion,
    playTransition,
    playHover,
    playClick,
    stopAll: () => {
      audioInstances.current.forEach(audio => {
        if (audio.isPlaying) {
          audio.stop();
        }
      });
    }
  }));

  return null;
};

// Hook for using contextual audio feedback
export const useContextualAudio = () => {
  const audioFeedbackRef = useRef<any>(null);

  const playSuccess = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    audioFeedbackRef.current?.playSuccess(options);
  }, []);

  const playError = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    audioFeedbackRef.current?.playError(options);
  }, []);

  const playWarning = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    audioFeedbackRef.current?.playWarning(options);
  }, []);

  const playInteraction = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    audioFeedbackRef.current?.playInteraction(options);
  }, []);

  const playCompletion = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    audioFeedbackRef.current?.playCompletion(options);
  }, []);

  const playTransition = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    audioFeedbackRef.current?.playTransition(options);
  }, []);

  const playHover = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    audioFeedbackRef.current?.playHover(options);
  }, []);

  const playClick = useCallback((options?: { volume?: number; playbackRate?: number; delay?: number }) => {
    audioFeedbackRef.current?.playClick(options);
  }, []);

  const stopAll = useCallback(() => {
    audioFeedbackRef.current?.stopAll();
  }, []);

  return {
    audioFeedbackRef,
    playSuccess,
    playError,
    playWarning,
    playInteraction,
    playCompletion,
    playTransition,
    playHover,
    playClick,
    stopAll
  };
};

// Predefined audio feedback configurations for ClotQuest
export const ClotQuestAudioFeedback = {
  level1: {
    success: '/games/clotquest/audio/feedback/success-chime.mp3',
    error: '/games/clotquest/audio/feedback/error-buzz.mp3',
    warning: '/games/clotquest/audio/feedback/warning-beep.mp3',
    interaction: '/games/clotquest/audio/feedback/interaction-click.mp3',
    completion: '/games/clotquest/audio/feedback/level-complete.mp3',
    transition: '/games/clotquest/audio/feedback/transition-whoosh.mp3',
    hover: '/games/clotquest/audio/feedback/hover-soft.mp3',
    click: '/games/clotquest/audio/feedback/click-sharp.mp3'
  },
  level2: {
    success: '/games/clotquest/audio/feedback/lab-success.mp3',
    error: '/games/clotquest/audio/feedback/lab-error.mp3',
    warning: '/games/clotquest/audio/feedback/lab-warning.mp3',
    interaction: '/games/clotquest/audio/feedback/lab-interaction.mp3',
    completion: '/games/clotquest/audio/feedback/lab-complete.mp3',
    transition: '/games/clotquest/audio/feedback/lab-transition.mp3',
    hover: '/games/clotquest/audio/feedback/lab-hover.mp3',
    click: '/games/clotquest/audio/feedback/lab-click.mp3'
  },
  level3: {
    success: '/games/clotquest/audio/feedback/clinical-success.mp3',
    error: '/games/clotquest/audio/feedback/clinical-error.mp3',
    warning: '/games/clotquest/audio/feedback/clinical-warning.mp3',
    interaction: '/games/clotquest/audio/feedback/clinical-interaction.mp3',
    completion: '/games/clotquest/audio/feedback/clinical-complete.mp3',
    transition: '/games/clotquest/audio/feedback/clinical-transition.mp3',
    hover: '/games/clotquest/audio/feedback/clinical-hover.mp3',
    click: '/games/clotquest/audio/feedback/clinical-click.mp3'
  }
};

export default ContextualAudioFeedback;