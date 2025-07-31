// Game-specific sound effects utility
// This ensures game sounds work independently of the main sound system

class GameSounds {
  private audioContext: AudioContext | null = null;
  private sounds: Map<string, AudioBuffer> = new Map();
  private volume: number = 0.7;
  private enabled: boolean = true;

  constructor() {
    this.initializeAudioContext();
    this.preloadSounds();
  }

  private initializeAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (error) {
      console.warn('AudioContext not supported:', error);
    }
  }

  private async preloadSounds() {
    const soundFiles = {
      ballDrop: '/click.mp3',
      ballPlace: '/click.mp3', 
      levelComplete: '/whoosh.mp3',
      levelFailed: '/click.mp3',
      ballPickup: '/page-turn.mp3',
      gameStart: '/whoosh.mp3'
    };

    for (const [key, url] of Object.entries(soundFiles)) {
      try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        if (this.audioContext) {
          const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
          this.sounds.set(key, audioBuffer);
        }
      } catch (error) {
        console.warn(`Failed to load sound ${key}:`, error);
      }
    }
  }

  public play(soundName: string, volume: number = this.volume) {
    if (!this.enabled || !this.audioContext || !this.sounds.has(soundName)) {
      return;
    }

    try {
      const audioBuffer = this.sounds.get(soundName);
      if (audioBuffer) {
        const source = this.audioContext.createBufferSource();
        const gainNode = this.audioContext.createGain();
        
        source.buffer = audioBuffer;
        gainNode.gain.value = volume;
        
        source.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        source.start();
      }
    } catch (error) {
      console.warn(`Failed to play sound ${soundName}:`, error);
    }
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }
}

// Create a singleton instance
export const gameSounds = new GameSounds();
export default gameSounds;
