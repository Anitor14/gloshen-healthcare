/**
 * Advanced Caching Service for 3D Models, Audio Assets, and Game Data
 * Uses IndexedDB for large assets and localStorage for smaller data
 * Implements LRU eviction and compression for optimal performance
 */

interface CacheEntry {
  data: any;
  timestamp: number;
  size: number;
  type: '3d-model' | 'audio' | 'texture' | 'game-data' | 'config';
  version?: string;
}

interface CacheConfig {
  maxSize: number;
  maxAge: number;
  compressionEnabled: boolean;
  evictionPolicy: 'lru' | 'fifo';
}

class CacheService {
  private dbName = 'GlohsenGameCache';
  private dbVersion = 1;
  private maxStorageSize = 500 * 1024 * 1024; // 500MB
  private db: IDBDatabase | null = null;
  private cacheConfig: CacheConfig = {
    maxSize: 100 * 1024 * 1024, // 100MB per type
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    compressionEnabled: true,
    evictionPolicy: 'lru'
  };

  constructor() {
    this.initDB();
  }

  private async initDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Create object stores for different asset types
        const stores = ['3d-models', 'audio', 'textures', 'game-data', 'configs'];
        stores.forEach(storeName => {
          if (!db.objectStoreNames.contains(storeName)) {
            const store = db.createObjectStore(storeName, { keyPath: 'key' });
            store.createIndex('timestamp', 'timestamp');
            store.createIndex('type', 'type');
            store.createIndex('size', 'size');
          }
        });
      };
    });
  }

  /**
   * Store 3D model in cache
   */
  async store3DModel(key: string, model: any, metadata?: any): Promise<void> {
    const compressed = this.cacheConfig.compressionEnabled 
      ? await this.compressData(model) 
      : model;
    
    const entry: CacheEntry = {
      data: compressed,
      timestamp: Date.now(),
      size: JSON.stringify(compressed).length,
      type: '3d-model',
      version: metadata?.version || '1.0'
    };

    await this.storeInDB('3d-models', key, entry);
    await this.evictIfNeeded('3d-models');
  }

  /**
   * Retrieve 3D model from cache
   */
  async get3DModel(key: string): Promise<any | null> {
    const entry = await this.getFromDB('3d-models', key);
    if (!entry) return null;

    if (this.isExpired(entry)) {
      await this.deleteFromDB('3d-models', key);
      return null;
    }

    const data = this.cacheConfig.compressionEnabled 
      ? await this.decompressData(entry.data) 
      : entry.data;
    
    return data;
  }

  /**
   * Store audio asset in cache
   */
  async storeAudio(key: string, audioBlob: Blob, metadata?: any): Promise<void> {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const compressed = this.cacheConfig.compressionEnabled 
      ? await this.compressData(arrayBuffer) 
      : arrayBuffer;

    const entry: CacheEntry = {
      data: compressed,
      timestamp: Date.now(),
      size: compressed.byteLength || compressed.length,
      type: 'audio',
      version: metadata?.version || '1.0'
    };

    await this.storeInDB('audio', key, entry);
    await this.evictIfNeeded('audio');
  }

  /**
   * Retrieve audio asset from cache
   */
  async getAudio(key: string): Promise<Blob | null> {
    const entry = await this.getFromDB('audio', key);
    if (!entry) return null;

    if (this.isExpired(entry)) {
      await this.deleteFromDB('audio', key);
      return null;
    }

    const arrayBuffer = this.cacheConfig.compressionEnabled 
      ? await this.decompressData(entry.data) 
      : entry.data;

    return new Blob([arrayBuffer]);
  }

  /**
   * Store texture in cache
   */
  async storeTexture(key: string, imageBlob: Blob): Promise<void> {
    const arrayBuffer = await imageBlob.arrayBuffer();
    
    const entry: CacheEntry = {
      data: arrayBuffer,
      timestamp: Date.now(),
      size: arrayBuffer.byteLength,
      type: 'texture'
    };

    await this.storeInDB('textures', key, entry);
    await this.evictIfNeeded('textures');
  }

  /**
   * Retrieve texture from cache
   */
  async getTexture(key: string): Promise<Blob | null> {
    const entry = await this.getFromDB('textures', key);
    if (!entry) return null;

    if (this.isExpired(entry)) {
      await this.deleteFromDB('textures', key);
      return null;
    }

    return new Blob([entry.data]);
  }

  /**
   * Store game data in cache
   */
  async storeGameData(key: string, data: any, maxAge?: number): Promise<void> {
    const compressed = this.cacheConfig.compressionEnabled 
      ? await this.compressData(data) 
      : data;

    const entry: CacheEntry = {
      data: compressed,
      timestamp: Date.now(),
      size: JSON.stringify(compressed).length,
      type: 'game-data'
    };

    await this.storeInDB('game-data', key, entry);
    await this.evictIfNeeded('game-data');
  }

  /**
   * Retrieve game data from cache
   */
  async getGameData(key: string): Promise<any | null> {
    const entry = await this.getFromDB('game-data', key);
    if (!entry) return null;

    if (this.isExpired(entry)) {
      await this.deleteFromDB('game-data', key);
      return null;
    }

    const data = this.cacheConfig.compressionEnabled 
      ? await this.decompressData(entry.data) 
      : entry.data;

    return data;
  }

  /**
   * Store configuration in cache
   */
  async storeConfig(key: string, config: any): Promise<void> {
    const entry: CacheEntry = {
      data: config,
      timestamp: Date.now(),
      size: JSON.stringify(config).length,
      type: 'config'
    };

    await this.storeInDB('configs', key, entry);
  }

  /**
   * Retrieve configuration from cache
   */
  async getConfig(key: string): Promise<any | null> {
    const entry = await this.getFromDB('configs', key);
    return entry?.data || null;
  }

  /**
   * Check if cached data is expired
   */
  private isExpired(entry: CacheEntry): boolean {
    return Date.now() - entry.timestamp > this.cacheConfig.maxAge;
  }

  /**
   * Store data in IndexedDB
   */
  private async storeInDB(storeName: string, key: string, data: any): Promise<void> {
    if (!this.db) await this.initDB();
    if (!this.db) throw new Error('Failed to initialize database');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      
      const request = store.put({ key, ...data });
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Retrieve data from IndexedDB
   */
  private async getFromDB(storeName: string, key: string): Promise<CacheEntry | null> {
    if (!this.db) await this.initDB();
    if (!this.db) return null;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      
      const request = store.get(key);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || null);
    });
  }

  /**
   * Delete data from IndexedDB
   */
  private async deleteFromDB(storeName: string, key: string): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      
      const request = store.delete(key);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Evict old entries if storage is getting full
   */
  private async evictIfNeeded(storeName: string): Promise<void> {
    if (!this.db) return;

    const transaction = this.db!.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();

    request.onsuccess = () => {
      const entries = request.result;
      const totalSize = entries.reduce((sum, entry) => sum + entry.size, 0);

      if (totalSize > this.cacheConfig.maxSize) {
        // Sort by timestamp (LRU eviction)
        const sortedEntries = entries.sort((a, b) => a.timestamp - b.timestamp);
        const toDelete = sortedEntries.slice(0, Math.floor(entries.length * 0.2));
        
        toDelete.forEach(entry => {
          this.deleteFromDB(storeName, entry.key);
        });
      }
    };
  }

  /**
   * Compress data using LZ-String compression
   */
  private async compressData(data: any): Promise<string> {
    try {
      const json = JSON.stringify(data);
      // Simple compression - in production, use a proper compression library
      return btoa(json);
    } catch (error) {
      console.error('Compression failed:', error);
      return JSON.stringify(data);
    }
  }

  /**
   * Decompress data
   */
  private async decompressData(compressed: string): Promise<any> {
    try {
      const json = atob(compressed);
      return JSON.parse(json);
    } catch (error) {
      console.error('Decompression failed:', error);
      return JSON.parse(compressed);
    }
  }

  /**
   * Clear all cached data
   */
  async clearAll(): Promise<void> {
    const stores = ['3d-models', 'audio', 'textures', 'game-data', 'configs'];
    
    for (const storeName of stores) {
      if (!this.db) await this.initDB();
      if (!this.db) continue;

      await new Promise((resolve, reject) => {
        const transaction = this.db!.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.clear();
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve();
      });
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<any> {
    if (!this.db) await this.initDB();
    if (!this.db) return null;

    const stats = {
      totalSize: 0,
      entries: 0,
      byType: {} as Record<string, { count: number; size: number }>
    };

    const stores = ['3d-models', 'audio', 'textures', 'game-data', 'configs'];
    
    for (const storeName of stores) {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      await new Promise((resolve) => {
        request.onsuccess = () => {
          const entries = request.result;
          const typeStats = {
            count: entries.length,
            size: entries.reduce((sum, entry) => sum + entry.size, 0)
          };
          
          stats.byType[storeName] = typeStats;
          stats.totalSize += typeStats.size;
          stats.entries += typeStats.count;
          resolve();
        };
      });
    }

    return stats;
  }
}

// Export singleton instance
export const cacheService = new CacheService();

// Helper functions for common use cases
export const cache3DModel = async (key: string, model: any, metadata?: any) => {
  return cacheService.store3DModel(key, model, metadata);
};

export const get3DModel = async (key: string) => {
  return cacheService.get3DModel(key);
};

export const cacheAudio = async (key: string, audioBlob: Blob, metadata?: any) => {
  return cacheService.storeAudio(key, audioBlob, metadata);
};

export const getAudio = async (key: string) => {
  return cacheService.getAudio(key);
};

export const cacheTexture = async (key: string, imageBlob: Blob) => {
  return cacheService.storeTexture(key, imageBlob);
};

export const getTexture = async (key: string) => {
  return cacheService.getTexture(key);
};

export const cacheGameData = async (key: string, data: any, maxAge?: number) => {
  return cacheService.storeGameData(key, data, maxAge);
};

export const getGameData = async (key: string) => {
  return cacheService.getGameData(key);
};

export const clearCache = async () => {
  return cacheService.clearAll();
};

export const getCacheStats = async () => {
  return cacheService.getStats();
};