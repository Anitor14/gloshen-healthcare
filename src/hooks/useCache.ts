import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  cache3DModel, 
  get3DModel, 
  cacheAudio, 
  getAudio, 
  cacheTexture, 
  getTexture, 
  cacheGameData, 
  getGameData,
  getCacheStats,
  clearCache
} from '../services/CacheService';

interface UseCacheOptions {
  maxAge?: number;
  staleWhileRevalidate?: boolean;
  onCacheHit?: () => void;
  onCacheMiss?: () => void;
}

interface CacheStats {
  totalSize: number;
  entries: number;
  byType: Record<string, { count: number; size: number }>;
}

/**
 * Hook for caching 3D models and assets
 */
export function useCache3DModel(key: string, options: UseCacheOptions = {}) {
  const [model, setModel] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);

  const loadModel = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setError(null);

    try {
      if (!forceRefresh) {
        const cached = await get3DModel(key);
        if (cached) {
          setModel(cached);
          setIsFromCache(true);
          options.onCacheHit?.();
          
          if (options.staleWhileRevalidate) {
            // Revalidate in background
            fetchAndCacheModel();
          }
          return;
        }
      }

      options.onCacheMiss?.();
      await fetchAndCacheModel();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, [key, options]);

  const fetchAndCacheModel = async () => {
    // This would be implemented by the caller
    throw new Error('fetchAndCacheModel not implemented');
  };

  const cacheModel = useCallback(async (model: any, metadata?: any) => {
    try {
      await cache3DModel(key, model, metadata);
      setIsFromCache(true);
    } catch (err) {
      console.error('Failed to cache 3D model:', err);
    }
  }, [key]);

  return {
    model,
    isLoading,
    error,
    isFromCache,
    loadModel,
    cacheModel,
    clearModel: () => setModel(null)
  };
}

/**
 * Hook for caching audio assets
 */
export function useCacheAudio(key: string, options: UseCacheOptions = {}) {
  const [audio, setAudio] = useState<Blob | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);

  const loadAudio = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setError(null);

    try {
      if (!forceRefresh) {
        const cached = await getAudio(key);
        if (cached) {
          setAudio(cached);
          setIsFromCache(true);
          options.onCacheHit?.();
          return;
        }
      }

      options.onCacheMiss?.();
      // Caller would implement actual loading
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, [key, options]);

  const cacheAudio = useCallback(async (audioBlob: Blob, metadata?: any) => {
    try {
      await cacheAudio(key, audioBlob, metadata);
      setIsFromCache(true);
    } catch (err) {
      console.error('Failed to cache audio:', err);
    }
  }, [key]);

  return {
    audio,
    isLoading,
    error,
    isFromCache,
    loadAudio,
    cacheAudio,
    clearAudio: () => setAudio(null)
  };
}

/**
 * Hook for caching textures
 */
export function useCacheTexture(key: string, options: UseCacheOptions = {}) {
  const [texture, setTexture] = useState<Blob | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);

  const loadTexture = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setError(null);

    try {
      if (!forceRefresh) {
        const cached = await getTexture(key);
        if (cached) {
          setTexture(cached);
          setIsFromCache(true);
          options.onCacheHit?.();
          return;
        }
      }

      options.onCacheMiss?.();
      // Caller would implement actual loading
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, [key, options]);

  const cacheTexture = useCallback(async (textureBlob: Blob) => {
    try {
      await cacheTexture(key, textureBlob);
      setIsFromCache(true);
    } catch (err) {
      console.error('Failed to cache texture:', err);
    }
  }, [key]);

  return {
    texture,
    isLoading,
    error,
    isFromCache,
    loadTexture,
    cacheTexture,
    clearTexture: () => setTexture(null)
  };
}

/**
 * Hook for caching game data
 */
export function useCacheGameData(key: string, options: UseCacheOptions = {}) {
  const [data, setData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);

  const loadData = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setError(null);

    try {
      if (!forceRefresh) {
        const cached = await getGameData(key);
        if (cached) {
          setData(cached);
          setIsFromCache(true);
          options.onCacheHit?.();
          return;
        }
      }

      options.onCacheMiss?.();
      // Caller would implement actual loading
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, [key, options]);

  const cacheData = useCallback(async (gameData: any) => {
    try {
      await cacheGameData(key, gameData, options.maxAge);
      setIsFromCache(true);
    } catch (err) {
      console.error('Failed to cache game data:', err);
    }
  }, [key, options.maxAge]);

  return {
    data,
    isLoading,
    error,
    isFromCache,
    loadData,
    cacheData,
    clearData: () => setData(null)
  };
}

/**
 * Hook for cache management and statistics
 */
export function useCacheStats() {
  const [stats, setStats] = useState<CacheStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const cacheStats = await getCacheStats();
      setStats(cacheStats);
    } catch (err) {
      console.error('Failed to load cache stats:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearAllCache = useCallback(async () => {
    try {
      await clearCache();
      setStats(null);
    } catch (err) {
      console.error('Failed to clear cache:', err);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return {
    stats,
    isLoading,
    loadStats,
    clearAllCache
  };
}

/**
 * Hook for intelligent caching with fallback strategies
 */
export function useIntelligentCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: UseCacheOptions & {
    transformer?: (data: T) => any;
    validator?: (data: T) => boolean;
  } = {}
) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const load = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setError(null);

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      // Try cache first
      if (!forceRefresh) {
        const cached = await getGameData(key);
        if (cached) {
          const transformed = options.transformer ? options.transformer(cached) : cached;
          if (!options.validator || options.validator(transformed)) {
            setData(transformed);
            setIsFromCache(true);
            options.onCacheHit?.();

            if (options.staleWhileRevalidate) {
              // Revalidate in background
              fetchAndCache(true);
            }
            return;
          }
        }
      }

      options.onCacheMiss?.();
      await fetchAndCache();
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, [key, fetcher, options]);

  const fetchAndCache = async (silent = false) => {
    try {
      const freshData = await fetcher();
      const transformed = options.transformer ? options.transformer(freshData) : freshData;
      
      if (!options.validator || options.validator(transformed)) {
        if (!silent) setData(transformed);
        await cacheGameData(key, transformed, options.maxAge);
        setIsFromCache(false);
      }
    } catch (err) {
      if (!silent) throw err;
    }
  };

  const refresh = useCallback(() => {
    return load(true);
  }, [load]);

  useEffect(() => {
    load();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [load]);

  return {
    data,
    isLoading,
    error,
    isFromCache,
    refresh,
    clear: () => setData(null)
  };
}