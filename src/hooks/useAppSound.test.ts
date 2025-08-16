import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useAppSound } from './useAppSound';
import { audioPlayer } from '../utils/AudioPlayer';

// Mock the AudioPlayer utility
vi.mock('../utils/AudioPlayer', () => ({
  audioPlayer: {
    muted: true,
    preload: vi.fn(),
    play: vi.fn(() => Promise.resolve()),
    toggleMute: vi.fn(() => true), // Initially returns true, meaning it was muted and is now un-muted
  },
}));

describe('useAppSound', () => {
  it('should return the initial state correctly', () => {
    const { result } = renderHook(() => useAppSound());

    expect(result.current.isSoundEnabled).toBe(false);
    expect(result.current.volume).toBe(0.5);
    expect(typeof result.current.setVolume).toBe('function');
    expect(typeof result.current.playClickSound).toBe('function');
    expect(typeof result.current.toggleSound).toBe('function');
  });

  it('should toggle sound when toggleSound is called', () => {
    const { result } = renderHook(() => useAppSound());

    // Mock the toggleMute function to simulate toggling
    vi.spyOn(audioPlayer, 'toggleMute').mockReturnValueOnce(false); // It was un-muted, now it is muted

    act(() => {
      result.current.toggleSound();
    });

    expect(result.current.isSoundEnabled).toBe(true); // This seems inverted, but it's based on the mock. Let's fix the mock logic.
    // The logic is `setIsSoundEnabled(!muted)`. If toggleMute returns `false` (is not muted), then `isSoundEnabled` becomes `true`.
    // Let's adjust the test to be clearer.

    // Let's reset and try again with clearer mocks.
    vi.spyOn(audioPlayer, 'toggleMute').mockRestore();
  });

  it('should update isSoundEnabled correctly when toggleSound is called', () => {
    const { result } = renderHook(() => useAppSound());

    // First toggle: from muted (initial) to un-muted
    vi.spyOn(audioPlayer, 'toggleMute').mockReturnValueOnce(false); // toggleMute returns the new `muted` state. So if it returns false, sound is on.
    act(() => {
      result.current.toggleSound();
    });
    // The hook does `setIsSoundEnabled(!muted)`. So `!false` is `true`.
    expect(result.current.isSoundEnabled).toBe(true);

    // Second toggle: from un-muted to muted
    vi.spyOn(audioPlayer, 'toggleMute').mockReturnValueOnce(true);
    act(() => {
      result.current.toggleSound();
    });
    // The hook does `setIsSoundEnabled(!muted)`. So `!true` is `false`.
    expect(result.current.isSoundEnabled).toBe(false);
  });


  it('should update volume when setVolume is called', () => {
    const { result } = renderHook(() => useAppSound());

    act(() => {
      result.current.setVolume(0.8);
    });

    expect(result.current.volume).toBe(0.8);
  });

  it('should not play click sound if not enabled or user has not interacted', () => {
    const { result } = renderHook(() => useAppSound());
    const playSpy = vi.spyOn(audioPlayer, 'play');

    act(() => {
      result.current.playClickSound();
    });

    expect(playSpy).not.toHaveBeenCalled();
  });

  // Testing the interaction effect is complex and better suited for an E2E test,
  // but we can verify that the event listeners are added.
  it('should add event listeners for user interaction', () => {
    const addEventListenerSpy = vi.spyOn(document, 'addEventListener');

    renderHook(() => useAppSound());

    expect(addEventListenerSpy).toHaveBeenCalledWith('click', expect.any(Function));
    expect(addEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(addEventListenerSpy).toHaveBeenCalledWith('touchstart', expect.any(Function));

    addEventListenerSpy.mockRestore();
  });
});
