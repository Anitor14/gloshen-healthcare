import { memoryLeakDetector } from '../MemoryLeakDetector';

describe('MemoryLeakDetector', () => {
  beforeEach(() => {
    // Reset the detector before each test
    memoryLeakDetector.stopMonitoring();
    memoryLeakDetector.clearLeakHistory();
  });

  afterEach(() => {
    // Clean up after each test
    memoryLeakDetector.cleanupAll();
    memoryLeakDetector.stopMonitoring();
  });

  describe('Timer Tracking', () => {
    test('should track setTimeout calls', () => {
      memoryLeakDetector.startMonitoring();
      
      const timeoutId = setTimeout(() => {}, 1000);
      
      const resources = memoryLeakDetector.getActiveResources();
      expect(resources.timeouts).toBe(1);
      
      clearTimeout(timeoutId);
    });

    test('should track setInterval calls', () => {
      memoryLeakDetector.startMonitoring();
      
      const intervalId = setInterval(() => {}, 1000);
      
      const resources = memoryLeakDetector.getActiveResources();
      expect(resources.intervals).toBe(1);
      
      clearInterval(intervalId);
    });

    test('should remove timers when cleared', () => {
      memoryLeakDetector.startMonitoring();
      
      const timeoutId = setTimeout(() => {}, 1000);
      const intervalId = setInterval(() => {}, 1000);
      
      clearTimeout(timeoutId);
      clearInterval(intervalId);
      
      const resources = memoryLeakDetector.getActiveResources();
      expect(resources.timeouts).toBe(0);
      expect(resources.intervals).toBe(0);
    });
  });

  describe('Event Listener Tracking', () => {
    test('should track addEventListener calls', () => {
      memoryLeakDetector.startMonitoring();
      
      const handler = () => {};
      window.addEventListener('resize', handler);
      
      const resources = memoryLeakDetector.getActiveResources();
      const resizeListeners = resources.eventListeners.find(el => el.type === 'resize');
      expect(resizeListeners?.count).toBe(1);
      
      window.removeEventListener('resize', handler);
    });

    test('should remove event listeners when removed', () => {
      memoryLeakDetector.startMonitoring();
      
      const handler = () => {};
      window.addEventListener('resize', handler);
      window.removeEventListener('resize', handler);
      
      const resources = memoryLeakDetector.getActiveResources();
      const resizeListeners = resources.eventListeners.find(el => el.type === 'resize');
      expect(resizeListeners?.count).toBe(0);
    });
  });

  describe('WebSocket Tracking', () => {
    test('should track WebSocket connections', () => {
      memoryLeakDetector.startMonitoring();
      
      // Mock WebSocket for testing
      const mockWebSocket = {
        readyState: WebSocket.OPEN,
        close: jest.fn()
      } as any;
      
      // Simulate WebSocket creation
      memoryLeakDetector['_activeWebSockets'].add(mockWebSocket);
      
      const resources = memoryLeakDetector.getActiveResources();
      expect(resources.webSockets).toBe(1);
    });
  });

  describe('Animation Frame Tracking', () => {
    test('should track requestAnimationFrame calls', () => {
      memoryLeakDetector.startMonitoring();
      
      const frameId = requestAnimationFrame(() => {});
      
      const resources = memoryLeakDetector.getActiveResources();
      expect(resources.animationFrames).toBe(1);
      
      cancelAnimationFrame(frameId);
    });

    test('should remove animation frames when cancelled', () => {
      memoryLeakDetector.startMonitoring();
      
      const frameId = requestAnimationFrame(() => {});
      cancelAnimationFrame(frameId);
      
      const resources = memoryLeakDetector.getActiveResources();
      expect(resources.animationFrames).toBe(0);
    });
  });

  describe('Memory Usage Monitoring', () => {
    test('should provide memory usage information', () => {
      const memoryUsage = memoryLeakDetector.getMemoryUsage();
      
      if (memoryUsage) {
        expect(memoryUsage.used).toBeGreaterThan(0);
        expect(memoryUsage.total).toBeGreaterThan(0);
        expect(memoryUsage.limit).toBeGreaterThan(0);
        expect(memoryUsage.percentage).toBeGreaterThan(0);
        expect(memoryUsage.percentage).toBeLessThanOrEqual(100);
      }
    });
  });

  describe('Cleanup Functionality', () => {
    test('should clean up all resources', () => {
      memoryLeakDetector.startMonitoring();
      
      // Create various resources
      const timeoutId = setTimeout(() => {}, 1000);
      const intervalId = setInterval(() => {}, 1000);
      const frameId = requestAnimationFrame(() => {});
      const handler = () => {};
      window.addEventListener('resize', handler);
      
      // Verify resources exist
      let resources = memoryLeakDetector.getActiveResources();
      expect(resources.timeouts).toBeGreaterThan(0);
      expect(resources.intervals).toBeGreaterThan(0);
      expect(resources.animationFrames).toBeGreaterThan(0);
      
      // Clean up all resources
      memoryLeakDetector.cleanupAll();
      
      // Verify all resources are cleaned up
      resources = memoryLeakDetector.getActiveResources();
      expect(resources.timeouts).toBe(0);
      expect(resources.intervals).toBe(0);
      expect(resources.animationFrames).toBe(0);
    });
  });

  describe('Leak History', () => {
    test('should track leak history', () => {
      memoryLeakDetector.startMonitoring();
      
      // Create some resources
      setTimeout(() => {}, 1000);
      setInterval(() => {}, 1000);
      
      const history = memoryLeakDetector.getLeakHistory();
      expect(history.length).toBeGreaterThan(0);
      
      // Verify history entries have required properties
      history.forEach(entry => {
        expect(entry.type).toBeDefined();
        expect(entry.id).toBeDefined();
        expect(entry.description).toBeDefined();
        expect(entry.timestamp).toBeDefined();
      });
    });

    test('should clear leak history', () => {
      memoryLeakDetector.startMonitoring();
      
      setTimeout(() => {}, 1000);
      
      expect(memoryLeakDetector.getLeakHistory().length).toBeGreaterThan(0);
      
      memoryLeakDetector.clearLeakHistory();
      
      expect(memoryLeakDetector.getLeakHistory().length).toBe(0);
    });
  });

  describe('Monitoring Control', () => {
    test('should start and stop monitoring', () => {
      expect(memoryLeakDetector['_isMonitoring']).toBe(false);
      
      memoryLeakDetector.startMonitoring();
      expect(memoryLeakDetector['_isMonitoring']).toBe(true);
      
      memoryLeakDetector.stopMonitoring();
      expect(memoryLeakDetector['_isMonitoring']).toBe(false);
    });
  });

  describe('Resource Limits', () => {
    test('should detect potential memory leaks', () => {
      memoryLeakDetector.startMonitoring();
      
      // Create many resources to trigger leak detection
      const timeouts = [];
      const intervals = [];
      
      for (let i = 0; i < 25; i++) {
        timeouts.push(setTimeout(() => {}, 1000));
        intervals.push(setInterval(() => {}, 1000));
      }
      
      // Mock console.warn to capture warnings
      const originalWarn = console.warn;
      const warnings: string[] = [];
      console.warn = (message: string) => warnings.push(message);
      
      memoryLeakDetector.reportMemoryLeaks();
      
      // Restore console.warn
      console.warn = originalWarn;
      
      // Should have detected the high number of resources
      expect(warnings.length).toBeGreaterThan(0);
      
      // Clean up
      timeouts.forEach(id => clearTimeout(id));
      intervals.forEach(id => clearInterval(id));
    });
  });
});