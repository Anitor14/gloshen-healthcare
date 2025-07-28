import { useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for managing cleanup of resources to prevent memory leaks
 */
export function useCleanup() {
  const cleanupRef = useRef<(() => void)[]>([]);
  const timeoutsRef = useRef<number[]>([]);
  const intervalsRef = useRef<number[]>([]);
  const eventListenersRef = useRef<Array<{
    target: EventTarget;
    type: string;
    listener: EventListenerOrEventListenerObject;
    options?: boolean | AddEventListenerOptions;
  }>>([]);

  /**
   * Add a cleanup function to be called on unmount
   */
  const addCleanup = useCallback((cleanup: () => void) => {
    cleanupRef.current.push(cleanup);
  }, []);

  /**
   * Add a timeout that will be cleared on unmount
   */
  const addTimeout = useCallback((callback: Function, delay: number, ...args: any[]) => {
    const timeoutId = window.setTimeout(callback, delay, ...args);
    timeoutsRef.current.push(timeoutId);
    return timeoutId;
  }, []);

  /**
   * Add an interval that will be cleared on unmount
   */
  const addInterval = useCallback((callback: Function, delay: number, ...args: any[]) => {
    const intervalId = window.setInterval(callback, delay, ...args);
    intervalsRef.current.push(intervalId);
    return intervalId;
  }, []);

  /**
   * Add an event listener that will be removed on unmount
   */
  const addEventListener = useCallback((
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ) => {
    target.addEventListener(type, listener, options);
    eventListenersRef.current.push({ target, type, listener, options });
  }, []);

  /**
   * Remove a specific timeout
   */
  const removeTimeout = useCallback((timeoutId: number) => {
    window.clearTimeout(timeoutId);
    const index = timeoutsRef.current.indexOf(timeoutId);
    if (index > -1) {
      timeoutsRef.current.splice(index, 1);
    }
  }, []);

  /**
   * Remove a specific interval
   */
  const removeInterval = useCallback((intervalId: number) => {
    window.clearInterval(intervalId);
    const index = intervalsRef.current.indexOf(intervalId);
    if (index > -1) {
      intervalsRef.current.splice(index, 1);
    }
  }, []);

  /**
   * Remove a specific event listener
   */
  const removeEventListener = useCallback((
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions
  ) => {
    target.removeEventListener(type, listener, options);
    const index = eventListenersRef.current.findIndex(
      el => el.target === target && el.type === type && el.listener === listener
    );
    if (index > -1) {
      eventListenersRef.current.splice(index, 1);
    }
  }, []);

  /**
   * Clean up all resources
   */
  const cleanup = useCallback(() => {
    // Clear all timeouts
    timeoutsRef.current.forEach(id => {
      window.clearTimeout(id);
    });
    timeoutsRef.current = [];

    // Clear all intervals
    intervalsRef.current.forEach(id => {
      window.clearInterval(id);
    });
    intervalsRef.current = [];

    // Remove all event listeners
    eventListenersRef.current.forEach(({ target, type, listener, options }) => {
      target.removeEventListener(type, listener, options);
    });
    eventListenersRef.current = [];

    // Call all cleanup functions
    cleanupRef.current.forEach(cleanupFn => {
      try {
        cleanupFn();
      } catch (error) {
        console.warn('Error during cleanup:', error);
      }
    });
    cleanupRef.current = [];
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return {
    addCleanup,
    addTimeout,
    addInterval,
    addEventListener,
    removeTimeout,
    removeInterval,
    removeEventListener,
    cleanup
  };
}

/**
 * Hook for managing a single timeout with automatic cleanup
 */
export function useTimeout(callback: Function, delay: number, deps: any[] = []) {
  const timeoutRef = useRef<number | null>(null);
  const { addTimeout, removeTimeout } = useCleanup();

  useEffect(() => {
    // Clear existing timeout
    if (timeoutRef.current) {
      removeTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    // Set new timeout
    timeoutRef.current = addTimeout(callback, delay);

    return () => {
      if (timeoutRef.current) {
        removeTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [callback, delay, ...deps]);
}

/**
 * Hook for managing a single interval with automatic cleanup
 */
export function useInterval(callback: Function, delay: number, deps: any[] = []) {
  const intervalRef = useRef<number | null>(null);
  const { addInterval, removeInterval } = useCleanup();

  useEffect(() => {
    // Clear existing interval
    if (intervalRef.current) {
      removeInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Set new interval
    intervalRef.current = addInterval(callback, delay);

    return () => {
      if (intervalRef.current) {
        removeInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [callback, delay, ...deps]);
}

/**
 * Hook for managing event listeners with automatic cleanup
 */
export function useEventListener(
  target: EventTarget | null,
  type: string,
  listener: EventListenerOrEventListenerObject,
  options?: boolean | AddEventListenerOptions
) {
  const { addEventListener, removeEventListener } = useCleanup();

  useEffect(() => {
    if (!target) return;

    addEventListener(target, type, listener, options);

    return () => {
      removeEventListener(target, type, listener, options);
    };
  }, [target, type, listener, options]);
}

/**
 * Hook for managing WebSocket connections with automatic cleanup
 */
export function useWebSocket(url: string | null, onMessage?: (event: MessageEvent) => void) {
  const wsRef = useRef<WebSocket | null>(null);
  const { addCleanup } = useCleanup();

  useEffect(() => {
    if (!url) return;

    const ws = new WebSocket(url);
    wsRef.current = ws;

    if (onMessage) {
      ws.addEventListener('message', onMessage);
    }

    addCleanup(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    });

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [url, onMessage]);

  return wsRef.current;
}

/**
 * Hook for managing animation frames with automatic cleanup
 */
export function useAnimationFrame(callback: FrameRequestCallback) {
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const animate = (timestamp: number) => {
      callback(timestamp);
      frameRef.current = requestAnimationFrame(animate);
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [callback]);
}