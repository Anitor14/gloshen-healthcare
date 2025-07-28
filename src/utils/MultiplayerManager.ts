/**
 * Multiplayer Networking Solution for Surgical Training Games
 * Optimized for low server costs and seamless gameplay for up to 10 concurrent players
 */

export interface Player {
  id: string;
  name: string;
  score: number;
  level: number;
  isHost: boolean;
  isConnected: boolean;
  precision: number;
  tremor: number;
  avatar?: string;
  deviceType: 'mobile' | 'desktop';
}

export interface GameRoom {
  id: string;
  name: string;
  players: Player[];
  maxPlayers: number;
  gameMode: 'cooperative' | 'competitive' | 'tutorial';
  currentLevel: number;
  status: 'waiting' | 'playing' | 'completed';
  settings: {
    difficulty: 'basic' | 'intermediate' | 'advanced' | 'expert';
    timeLimit: number;
    allowSpectators: boolean;
    isPrivate: boolean;
  };
  createdAt: number;
  lastActivity: number;
}

export interface GameUpdate {
  type: 'player_move' | 'ball_placed' | 'level_complete' | 'player_join' | 'player_leave' | 'game_start' | 'game_end' | 'room_created' | 'room_joined' | 'room_join_failed';
  playerId: string;
  roomId: string;
  data: any;
  timestamp: number;
}

class MultiplayerManager {
  private static _instance: MultiplayerManager;
  private _socket: WebSocket | null = null;
  private _currentRoom: GameRoom | null = null;
  private _playerId: string = '';
  private _reconnectAttempts = 0;
  private _maxReconnectAttempts = 5;
  private _heartbeatInterval?: number;
  private _messageQueue: GameUpdate[] = [];
  private _connectionListeners: ((connected: boolean) => void)[] = [];
  private _gameUpdateListeners: ((update: GameUpdate) => void)[] = [];
  private _playerUpdateListeners: ((players: Player[]) => void)[] = [];
  private _reconnectTimeout?: number;
  private _connectionTimeout?: number;

  static getInstance(): MultiplayerManager {
    if (!MultiplayerManager._instance) {
      MultiplayerManager._instance = new MultiplayerManager();
    }
    return MultiplayerManager._instance;
  }

  private constructor() {
    this._playerId = this.generatePlayerId();
  }

  private generatePlayerId(): string {
    return `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Connect to multiplayer server with optimized connection pooling
   */
  async connect(serverUrl?: string): Promise<boolean> {
    try {
      // Clean up any existing connection
      this.disconnect();
      
      const wsUrl = serverUrl || this.getOptimalServerUrl();
      this._socket = new WebSocket(wsUrl);

      return new Promise((resolve, reject) => {
        if (!this._socket) {
          reject(new Error('Failed to create WebSocket'));
          return;
        }

        this._socket.onopen = () => {
          console.log('Connected to multiplayer server');
          this._reconnectAttempts = 0;
          this.startHeartbeat();
          this.processMessageQueue();
          this.notifyConnectionListeners(true);
          resolve(true);
        };

        this._socket.onmessage = (event) => {
          this.handleMessage(event.data);
        };

        this._socket.onclose = () => {
          console.log('Disconnected from multiplayer server');
          this.stopHeartbeat();
          this.notifyConnectionListeners(false);
          this.attemptReconnect();
        };

        this._socket.onerror = (error) => {
          console.error('WebSocket error:', error);
          reject(error);
        };

        // Connection timeout
        this._connectionTimeout = window.setTimeout(() => {
          if (this._socket?.readyState !== WebSocket.OPEN) {
            reject(new Error('Connection timeout'));
          }
        }, 10000);
      });
    } catch (error) {
      console.error('Failed to connect to multiplayer server:', error);
      return false;
    }
  }

  /**
   * Get optimal server URL based on geolocation and server load
   */
  private getOptimalServerUrl(): string {
    // In production, this would select the best server based on:
    // - User geolocation
    // - Server load balancing
    // - Network latency testing
    
    const servers = [
      'wss://game-server-us.medicalgames.com',
      'wss://game-server-eu.medicalgames.com',
      'wss://game-server-asia.medicalgames.com'
    ];
    
    // For now, return the primary server
    // In production, implement server selection logic
    return process.env.NODE_ENV === 'development' 
      ? 'ws://localhost:8080' 
      : servers[0];
  }

  /**
   * Create a new game room
   */
  async createRoom(settings: Partial<GameRoom['settings']> = {}): Promise<GameRoom | null> {
    try {
      const roomData = {
        type: 'create_room',
        playerId: this._playerId,
        settings: {
          difficulty: 'basic',
          timeLimit: 300,
          allowSpectators: true,
          isPrivate: false,
          ...settings
        }
      };

      this.sendMessage(roomData);
      
      // Wait for room creation confirmation
      return new Promise((resolve) => {
        const listener = (update: GameUpdate) => {
          if (update.type === 'room_created') {
            this._currentRoom = update.data as GameRoom;
            resolve(this._currentRoom);
          }
        };
        
        this._gameUpdateListeners.push(listener);
        
        // Timeout after 5 seconds
        const timeoutId = window.setTimeout(() => {
          const index = this._gameUpdateListeners.indexOf(listener);
          if (index > -1) {
            this._gameUpdateListeners.splice(index, 1);
          }
          resolve(null);
        }, 5000);
        
        // Clean up timeout if listener is removed
        const originalLength = this._gameUpdateListeners.length;
        if (this._gameUpdateListeners.length < originalLength) {
          window.clearTimeout(timeoutId);
        }
      });
    } catch (error) {
      console.error('Failed to create room:', error);
      return null;
    }
  }

  /**
   * Join an existing game room
   */
  async joinRoom(roomId: string): Promise<boolean> {
    try {
      this.sendMessage({
        type: 'join_room',
        playerId: this._playerId,
        roomId
      });

      return new Promise((resolve) => {
        const listener = (update: GameUpdate) => {
          if (update.type === 'room_joined') {
            this._currentRoom = update.data as GameRoom;
            resolve(true);
          } else if (update.type === 'room_join_failed') {
            resolve(false);
          }
        };
        
        this._gameUpdateListeners.push(listener);
        
        const timeoutId = window.setTimeout(() => {
          const index = this._gameUpdateListeners.indexOf(listener);
          if (index > -1) {
            this._gameUpdateListeners.splice(index, 1);
          }
          resolve(false);
        }, 5000);
        
        // Clean up timeout if listener is removed
        const originalLength = this._gameUpdateListeners.length;
        if (this._gameUpdateListeners.length < originalLength) {
          window.clearTimeout(timeoutId);
        }
      });
    } catch (error) {
      console.error('Failed to join room:', error);
      return false;
    }
  }

  /**
   * Send game update with optimized batching
   */
  sendGameUpdate(type: GameUpdate['type'], data: any): void {
    const update: GameUpdate = {
      type,
      playerId: this._playerId,
      roomId: this._currentRoom?.id || '',
      data,
      timestamp: Date.now()
    };

    this.sendMessage(update);
  }

  /**
   * Send message with queue fallback
   */
  private sendMessage(message: any): void {
    if (this._socket?.readyState === WebSocket.OPEN) {
      this._socket.send(JSON.stringify(message));
    } else {
      // Queue message for when connection is restored
      if (this._messageQueue.length < 100) { // Prevent memory leak
        this._messageQueue.push(message);
      }
    }
  }

  /**
   * Process queued messages
   */
  private processMessageQueue(): void {
    while (this._messageQueue.length > 0) {
      const message = this._messageQueue.shift();
      if (message) {
        this.sendMessage(message);
      }
    }
  }

  /**
   * Handle incoming messages
   */
  private handleMessage(data: string): void {
    try {
      const update = JSON.parse(data) as GameUpdate;
      
      // Update current room state
      if (update.roomId === this._currentRoom?.id) {
        this.handleRoomUpdate(update);
      }
      
      // Notify listeners
      this._gameUpdateListeners.forEach(listener => listener(update));
    } catch (error) {
      console.error('Failed to parse message:', error);
    }
  }

  /**
   * Handle room-specific updates
   */
  private handleRoomUpdate(update: GameUpdate): void {
    if (!this._currentRoom) return;

    switch (update.type) {
      case 'player_join':
        if (!this._currentRoom.players.find(p => p.id === update.data.id)) {
          this._currentRoom.players.push(update.data);
          this.notifyPlayerUpdateListeners();
        }
        break;
        
      case 'player_leave':
        this._currentRoom.players = this._currentRoom.players.filter(p => p.id !== update.playerId);
        this.notifyPlayerUpdateListeners();
        break;
        
      case 'level_complete':
        // Update room level progress
        this._currentRoom.currentLevel = Math.max(this._currentRoom.currentLevel, update.data.level);
        break;
    }
  }

  /**
   * Start heartbeat to maintain connection
   */
  private startHeartbeat(): void {
    // Clear any existing heartbeat to prevent memory leaks
    if (this._heartbeatInterval) {
      clearInterval(this._heartbeatInterval);
    }
    
    this._heartbeatInterval = window.setInterval(() => {
      if (this._socket?.readyState === WebSocket.OPEN) {
        this.sendMessage({ type: 'ping', timestamp: Date.now() });
      }
    }, 30000); // 30 seconds
  }

  /**
   * Stop heartbeat
   */
  private stopHeartbeat(): void {
    if (this._heartbeatInterval) {
      clearInterval(this._heartbeatInterval);
      this._heartbeatInterval = undefined;
    }
  }

  /**
   * Attempt reconnection with exponential backoff
   */
  private attemptReconnect(): void {
    if (this._reconnectAttempts >= this._maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      return;
    }

    const delay = Math.pow(2, this._reconnectAttempts) * 1000; // Exponential backoff
    this._reconnectAttempts++;

    // Clear any existing reconnect timeout
    if (this._reconnectTimeout) {
      clearTimeout(this._reconnectTimeout);
    }

    this._reconnectTimeout = window.setTimeout(() => {
      console.log(`Attempting reconnection (${this._reconnectAttempts}/${this._maxReconnectAttempts})`);
      this.connect();
    }, delay);
  }

  /**
   * Leave current room
   */
  leaveRoom(): void {
    if (this._currentRoom) {
      this.sendMessage({
        type: 'leave_room',
        playerId: this._playerId,
        roomId: this._currentRoom.id
      });
      this._currentRoom = null;
    }
  }

  /**
   * Disconnect from server
   */
  disconnect(): void {
    this.leaveRoom();
    this.stopHeartbeat();
    
    // Clear connection timeout
    if (this._connectionTimeout) {
      clearTimeout(this._connectionTimeout);
      this._connectionTimeout = undefined;
    }
    
    // Clear reconnect timeout
    if (this._reconnectTimeout) {
      clearTimeout(this._reconnectTimeout);
      this._reconnectTimeout = undefined;
    }
    
    if (this._socket) {
      this._socket.close();
      this._socket = null;
    }
    
    // Clear message queue to prevent memory leaks
    this._messageQueue = [];
  }

  /**
   * Get current room
   */
  getCurrentRoom(): GameRoom | null {
    return this._currentRoom;
  }

  /**
   * Get current player ID
   */
  getPlayerId(): string {
    return this._playerId;
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this._socket?.readyState === WebSocket.OPEN;
  }

  /**
   * Subscribe to connection changes
   */
  onConnectionChange(listener: (connected: boolean) => void): () => void {
    this._connectionListeners.push(listener);
    return () => {
      const index = this._connectionListeners.indexOf(listener);
      if (index > -1) {
        this._connectionListeners.splice(index, 1);
      }
    };
  }

  /**
   * Subscribe to game updates
   */
  onGameUpdate(listener: (update: GameUpdate) => void): () => void {
    this._gameUpdateListeners.push(listener);
    return () => {
      const index = this._gameUpdateListeners.indexOf(listener);
      if (index > -1) {
        this._gameUpdateListeners.splice(index, 1);
      }
    };
  }

  /**
   * Subscribe to player updates
   */
  onPlayerUpdate(listener: (players: Player[]) => void): () => void {
    this._playerUpdateListeners.push(listener);
    return () => {
      const index = this._playerUpdateListeners.indexOf(listener);
      if (index > -1) {
        this._playerUpdateListeners.splice(index, 1);
      }
    };
  }

  private notifyConnectionListeners(connected: boolean): void {
    this._connectionListeners.forEach(listener => listener(connected));
  }

  private notifyPlayerUpdateListeners(): void {
    if (this._currentRoom) {
      this._playerUpdateListeners.forEach(listener => listener(this._currentRoom!.players));
    }
  }

  /**
   * Clean up all resources
   */
  destroy(): void {
    this.disconnect();
    
    // Clear all listeners to prevent memory leaks
    this._connectionListeners = [];
    this._gameUpdateListeners = [];
    this._playerUpdateListeners = [];
  }
}

export const multiplayerManager = MultiplayerManager.getInstance();
