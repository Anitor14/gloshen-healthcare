import { useState, useEffect, useCallback } from 'react';
import { audioPlayer } from '../utils/AudioPlayer';

export const useAppSound = () => {
  const [isSoundEnabled, setIsSoundEnabled] = useState(false);
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const [volume, setVolume] = useState(0.5);

  // Effect to initialize audio and enable on first user interaction
  useEffect(() => {
    // Start with audio muted until the user interacts
    audioPlayer.muted = true;
    audioPlayer.preload(['/click.mp3', '/page-turn.mp3']);

    const enableAudio = () => {
      if (!hasUserInteracted) {
        setHasUserInteracted(true);
        audioPlayer.muted = false;
        setIsSoundEnabled(true);
        // Play a sound on first interaction to confirm audio is working
        audioPlayer.play('/click.mp3', volume).catch(console.warn);

        // Clean up event listeners once they have fired
        document.removeEventListener('click', enableAudio);
        document.removeEventListener('keydown', enableAudio);
        document.removeEventListener('touchstart', enableAudio);
      }
    };

    document.addEventListener('click', enableAudio);
    document.addEventListener('keydown', enableAudio);
    document.addEventListener('touchstart', enableAudio);

    return () => {
      document.removeEventListener('click', enableAudio);
      document.removeEventListener('keydown', enableAudio);
      document.removeEventListener('touchstart', enableAudio);
    };
  }, [hasUserInteracted, volume]); // Dependencies ensure this only runs once needed

  const playClickSound = useCallback(() => {
    if (isSoundEnabled && hasUserInteracted) {
      audioPlayer.play('/click.mp3', volume).catch(console.warn);
    }
  }, [isSoundEnabled, hasUserInteracted, volume]);

  const toggleSound = useCallback(() => {
    const muted = audioPlayer.toggleMute();
    setIsSoundEnabled(!muted);
  }, []);

  // Return the state and callbacks to be used by components
  return {
    isSoundEnabled,
    volume,
    setVolume,
    playClickSound,
    toggleSound,
  };
};
