import { toast } from 'sonner';

interface ServiceWorkerConfig {
  onUpdate?: (registration: ServiceWorkerRegistration) => void;
  onSuccess?: (registration: ServiceWorkerRegistration) => void;
  onError?: (error: Error) => void;
}

class ServiceWorkerManager {
  private registration: ServiceWorkerRegistration | null = null;
  private config: ServiceWorkerConfig = {};

  constructor(config: ServiceWorkerConfig = {}) {
    this.config = config;
  }

  async register() {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service workers are not supported');
      return;
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      this.registration = registration;

      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          this.handleNewWorker(newWorker);
        }
      });

      if (registration.waiting) {
        this.handleNewWorker(registration.waiting);
      }

      this.config.onSuccess?.(registration);
      console.log('Service worker registered successfully');

      // Check for updates periodically
      setInterval(() => {
        registration.update();
      }, 60 * 60 * 1000); // Check every hour

    } catch (error) {
      console.error('Service worker registration failed:', error);
      this.config.onError?.(error as Error);
    }
  }

  private handleNewWorker(worker: ServiceWorker) {
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        // New content available
        toast.success('New version available! Click to update.', {
          action: {
            label: 'Update',
            onClick: () => this.skipWaiting()
          },
          duration: 10000
        });
      }
    });
  }

  async skipWaiting() {
    if (this.registration?.waiting) {
      this.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      
      // Reload the page
      window.location.reload();
    }
  }

  async unregister() {
    if (this.registration) {
      await this.registration.unregister();
      console.log('Service worker unregistered');
    }
  }

  async getCacheSize(): Promise<number> {
    if (!navigator.serviceWorker.controller) {
      return 0;
    }

    return new Promise((resolve) => {
      const messageChannel = new MessageChannel();
      messageChannel.port1.onmessage = (event) => {
        resolve(event.data.size);
      };
      
      navigator.serviceWorker.controller.postMessage(
        { type: 'GET_CACHE_SIZE' },
        [messageChannel.port2]
      );
    });
  }

  async clearCache() {
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHE' });
      
      // Also clear all caches directly
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map(name => caches.delete(name)));
      
      toast.success('Cache cleared successfully');
    }
  }

  async checkForUpdates() {
    if (this.registration) {
      await this.registration.update();
      toast.success('Checking for updates...');
    }
  }

  get isSupported(): boolean {
    return 'serviceWorker' in navigator;
  }

  get isRegistered(): boolean {
    return !!this.registration;
  }

  get controller(): ServiceWorker | null {
    return navigator.serviceWorker.controller;
  }
}

// Hook for using service worker in React components
export const useServiceWorker = () => {
  const [isSupported, setIsSupported] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [cacheSize, setCacheSize] = useState(0);
  const manager = useRef<ServiceWorkerManager | null>(null);

  useEffect(() => {
    const swManager = new ServiceWorkerManager({
      onUpdate: (registration) => {
        console.log('Service worker update available');
      },
      onSuccess: (registration) => {
        setIsRegistered(true);
        console.log('Service worker registered');
      },
      onError: (error) => {
        console.error('Service worker error:', error);
      }
    });

    manager.current = swManager;
    setIsSupported(swManager.isSupported);

    swManager.register().then(() => {
      swManager.getCacheSize().then(setCacheSize);
    });

    return () => {
      // Cleanup if needed
    };
  }, []);

  const skipWaiting = useCallback(() => {
    manager.current?.skipWaiting();
  }, []);

  const clearCache = useCallback(() => {
    manager.current?.clearCache().then(() => {
      manager.current?.getCacheSize().then(setCacheSize);
    });
  }, []);

  const checkForUpdates = useCallback(() => {
    manager.current?.checkForUpdates();
  }, []);

  return {
    isSupported,
    isRegistered,
    cacheSize,
    skipWaiting,
    clearCache,
    checkForUpdates,
    manager: manager.current
  };
};

// Utility function to register service worker
export const registerServiceWorker = async (config: ServiceWorkerConfig = {}) => {
  const manager = new ServiceWorkerManager(config);
  await manager.register();
  return manager;
};

// Utility function to unregister service worker
export const unregisterServiceWorker = async () => {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map(reg => reg.unregister()));
  
  // Clear all caches
  const cacheNames = await caches.keys();
  await Promise.all(cacheNames.map(name => caches.delete(name)));
  
  console.log('All service workers unregistered and caches cleared');
};