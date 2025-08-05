/**
 * Multiplayer Networking Solution for Fertility Simulator
 * Supports real-time collaboration and competitive gameplay
 */

import { io, Socket } from 'socket.io-client';
import React from 'react';

export interface Player {
  id: string;
  name: string;
  avatar?: string;
  score: number;
  currentLevel: number;
  isReady: boolean;
  lastActive: number;
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting';
}

export interface GameRoom {
  id: string;
  name: string;
  maxPlayers: number;
  currentPlayers: number;
  gameMode: 'collaborative' | 'competitive' | 'practice';
  isPrivate: boolean;
  gameState: 'lobby' | 'playing' | 'paused' | 'completed';
  currentLevel: number;
  startTime?: number;
  endTime?: number;
}

export interface GameEvent {
  type: 'answer_submitted' | 'level_completed' | 'hint_used' | 'player_joined' | 'player_left' | 'game_started' | 'game_ended';
  playerId: string;
  timestamp: number;
  data: Record<string, unknown>;
}

export interface MultiplayerGameState {
  room: GameRoom;
  players: Player[];
  currentLevel: number;
  timeRemaining?: number;
  leaderboard: Array<{
    playerId: string;
    playerName: string;
    score: number;
    correctAnswers: number;
    avgResponseTime: number;
  }>;
}

type EventHandler = (data?: unknown) => void;

class MultiplayerNetworkManager {
  private socket: Socket | null = null;
  private currentRoom: GameRoom | null = null;
  private currentPlayer: Player | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private eventHandlers: Map<string, EventHandler[]> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;

  constructor(private serverUrl: string = 'ws://localhost:3001') {
    this.initializeEventHandlers();
  }

  private initializeEventHandlers() {
    // Initialize empty arrays for each event type
    const eventTypes = [
      'connected',
      'disconnected',
      'room_joined',
      'room_left',
      'player_joined',
      'player_left',
      'game_started',
      'game_ended',
      'level_changed',
      'answer_submitted',
      'leaderboard_updated',
      'error'
    ];

    eventTypes.forEach(eventType => {
      this.eventHandlers.set(eventType, []);
    });
  }

  // Connection Management
  public async connect(playerName: string, avatar?: string): Promise<boolean> {
    try {
      this.socket = io(this.serverUrl, {
        transports: ['websocket', 'polling'],
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000
      });

      return new Promise((resolve, reject) => {
        if (!this.socket) {
          reject(new Error('Failed to create socket connection'));
          return;
        }

        this.socket.on('connect', () => {
          console.log('Connected to multiplayer server');
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          
          // Register player
          this.socket?.emit('register_player', {
            name: playerName,
            avatar: avatar || this.generateDefaultAvatar(playerName)
          });

          this.emit('connected');
          resolve(true);
        });

        this.socket.on('disconnect', (reason) => {
          console.log('Disconnected from server:', reason);
          this.stopHeartbeat();
          this.emit('disconnected', { reason });
          
          if (reason === 'io server disconnect') {
            // Server disconnected, try to reconnect
            this.handleReconnection();
          }
        });

        this.socket.on('connect_error', (error) => {
          console.error('Connection error:', error);
          this.emit('error', { type: 'connection', error: error.message });
          reject(error);
        });

        this.socket.on('player_registered', (player: Player) => {
          this.currentPlayer = player;
          console.log('Player registered:', player);
        });

        // Game event handlers
        this.setupGameEventHandlers();

        // Connection timeout
        setTimeout(() => {
          if (!this.socket?.connected) {
            reject(new Error('Connection timeout'));
          }
        }, 10000);
      });
    } catch (error) {
      console.error('Failed to connect:', error);
      return false;
    }
  }

  private setupGameEventHandlers() {
    if (!this.socket) return;

    // Room events
    this.socket.on('room_joined', (data: { room: GameRoom; players: Player[] }) => {
      this.currentRoom = data.room;
      this.emit('room_joined', data);
    });

    this.socket.on('room_left', () => {
      this.currentRoom = null;
      this.emit('room_left');
    });

    this.socket.on('player_joined', (player: Player) => {
      this.emit('player_joined', player);
    });

    this.socket.on('player_left', (playerId: string) => {
      this.emit('player_left', { playerId });
    });

    // Game events
    this.socket.on('game_started', (gameState: MultiplayerGameState) => {
      this.emit('game_started', gameState);
    });

    this.socket.on('game_ended', (results: MultiplayerGameState) => {
      this.emit('game_ended', results);
    });

    this.socket.on('level_changed', (levelData: { level: number; timeLimit?: number }) => {
      this.emit('level_changed', levelData);
    });

    this.socket.on('answer_submitted', (data: { playerId: string; isCorrect: boolean; responseTime: number }) => {
      this.emit('answer_submitted', data);
    });

    this.socket.on('leaderboard_updated', (leaderboard: MultiplayerGameState['leaderboard']) => {
      this.emit('leaderboard_updated', leaderboard);
    });

    // Error handling
    this.socket.on('error', (error: { type: string; message: string }) => {
      console.error('Server error:', error);
      this.emit('error', error);
    });
  }

  private handleReconnection() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.emit('error', { type: 'reconnection_failed', message: 'Unable to reconnect to server' });
      return;
    }

    this.reconnectAttempts++;
    console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      if (this.socket && !this.socket.connected) {
        this.socket.connect();
      }
    }, 1000 * this.reconnectAttempts);
  }

  private startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit('heartbeat', { timestamp: Date.now() });
      }
    }, 30000); // Send heartbeat every 30 seconds
  }

  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private generateDefaultAvatar(name: string): string {
    // Generate a simple avatar based on name
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase();
    const colorIndex = name.length % colors.length;
    
    return `data:image/svg+xml,${encodeURIComponent(`
      <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="20" fill="${colors[colorIndex]}"/>
        <text x="20" y="26" text-anchor="middle" fill="white" font-family="Arial" font-size="14" font-weight="bold">${initials}</text>
      </svg>
    `)}`;
  }

  // Room Management
  public async createRoom(roomName: string, maxPlayers: number = 4, gameMode: GameRoom['gameMode'] = 'competitive', isPrivate: boolean = false): Promise<GameRoom | null> {
    if (!this.socket?.connected) {
      throw new Error('Not connected to server');
    }

    return new Promise((resolve, reject) => {
      this.socket?.emit('create_room', {
        name: roomName,
        maxPlayers,
        gameMode,
        isPrivate
      });

      const timeout = setTimeout(() => {
        reject(new Error('Room creation timeout'));
      }, 5000);

      this.socket?.once('room_created', (room: GameRoom) => {
        clearTimeout(timeout);
        this.currentRoom = room;
        resolve(room);
      });

      this.socket?.once('room_creation_failed', (error: { message: string }) => {
        clearTimeout(timeout);
        reject(new Error(error.message));
      });
    });
  }

  public async joinRoom(roomId: string, password?: string): Promise<GameRoom | null> {
    if (!this.socket?.connected) {
      throw new Error('Not connected to server');
    }

    return new Promise((resolve, reject) => {
      this.socket?.emit('join_room', { roomId, password });

      const timeout = setTimeout(() => {
        reject(new Error('Room join timeout'));
      }, 5000);

      this.socket?.once('room_joined', (data: { room: GameRoom; players: Player[] }) => {
        clearTimeout(timeout);
        this.currentRoom = data.room;
        resolve(data.room);
      });

      this.socket?.once('room_join_failed', (error: { message: string }) => {
        clearTimeout(timeout);
        reject(new Error(error.message));
      });
    });
  }

  public async leaveRoom(): Promise<void> {
    if (!this.socket?.connected || !this.currentRoom) return;

    this.socket.emit('leave_room');
    this.currentRoom = null;
  }

  public async getRoomList(): Promise<GameRoom[]> {
    if (!this.socket?.connected) {
      throw new Error('Not connected to server');
    }

    return new Promise((resolve, reject) => {
      this.socket?.emit('get_room_list');

      const timeout = setTimeout(() => {
        reject(new Error('Get room list timeout'));
      }, 5000);

      this.socket?.once('room_list', (rooms: GameRoom[]) => {
        clearTimeout(timeout);
        resolve(rooms);
      });
    });
  }

  // Game Actions
  public submitAnswer(questionId: string, answer: string, responseTime: number): void {
    if (!this.socket?.connected || !this.currentRoom) return;

    this.socket.emit('submit_answer', {
      questionId,
      answer,
      responseTime,
      timestamp: Date.now()
    });
  }

  public useHint(questionId: string): void {
    if (!this.socket?.connected || !this.currentRoom) return;

    this.socket.emit('use_hint', {
      questionId,
      timestamp: Date.now()
    });
  }

  public setPlayerReady(isReady: boolean): void {
    if (!this.socket?.connected || !this.currentRoom) return;

    this.socket.emit('set_ready', { isReady });
  }

  public startGame(): void {
    if (!this.socket?.connected || !this.currentRoom) return;

    this.socket.emit('start_game');
  }

  // Event Management
  public on(eventType: string, handler: EventHandler): void {
    const handlers = this.eventHandlers.get(eventType) || [];
    handlers.push(handler);
    this.eventHandlers.set(eventType, handlers);
  }

  public off(eventType: string, handler: EventHandler): void {
    const handlers = this.eventHandlers.get(eventType) || [];
    const index = handlers.indexOf(handler);
    if (index > -1) {
      handlers.splice(index, 1);
      this.eventHandlers.set(eventType, handlers);
    }
  }

  private emit(eventType: string, data?: unknown): void {
    const handlers = this.eventHandlers.get(eventType) || [];
    handlers.forEach(handler => {
      try {
        handler(data);
      } catch (error) {
        console.error(`Error in event handler for ${eventType}:`, error);
      }
    });
  }

  // Utility Methods
  public isConnected(): boolean {
    return this.socket?.connected || false;
  }

  public getCurrentRoom(): GameRoom | null {
    return this.currentRoom;
  }

  public getCurrentPlayer(): Player | null {
    return this.currentPlayer;
  }

  public disconnect(): void {
    this.stopHeartbeat();
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.currentRoom = null;
    this.currentPlayer = null;
  }

  // Connection Quality Monitoring
  public getConnectionQuality(): 'excellent' | 'good' | 'poor' | 'offline' {
    if (!this.socket?.connected) return 'offline';

    const ping = this.socket.ping;
    if (ping < 50) return 'excellent';
    if (ping < 150) return 'good';
    return 'poor';
  }

  public getPing(): number {
    return this.socket?.ping || -1;
  }
}

// Singleton instance
export const multiplayerManager = new MultiplayerNetworkManager();

// React Hook for Multiplayer
export function useMultiplayer() {
  const [isConnected, setIsConnected] = React.useState(false);
  const [currentRoom, setCurrentRoom] = React.useState<GameRoom | null>(null);
  const [players, setPlayers] = React.useState<Player[]>([]);
  const [gameState, setGameState] = React.useState<MultiplayerGameState | null>(null);

  React.useEffect(() => {
    const handleConnected = () => setIsConnected(true);
    const handleDisconnected = () => setIsConnected(false);
    const handleRoomJoined = (data: { room: GameRoom; players: Player[] }) => {
      setCurrentRoom(data.room);
      setPlayers(data.players);
    };
    const handleRoomLeft = () => {
      setCurrentRoom(null);
      setPlayers([]);
      setGameState(null);
    };
    const handleGameStarted = (newGameState: MultiplayerGameState) => {
      setGameState(newGameState);
    };

    multiplayerManager.on('connected', handleConnected);
    multiplayerManager.on('disconnected', handleDisconnected);
    multiplayerManager.on('room_joined', handleRoomJoined);
    multiplayerManager.on('room_left', handleRoomLeft);
    multiplayerManager.on('game_started', handleGameStarted);

    return () => {
      multiplayerManager.off('connected', handleConnected);
      multiplayerManager.off('disconnected', handleDisconnected);
      multiplayerManager.off('room_joined', handleRoomJoined);
      multiplayerManager.off('room_left', handleRoomLeft);
      multiplayerManager.off('game_started', handleGameStarted);
    };
  }, []);

  return {
    isConnected,
    currentRoom,
    players,
    gameState,
    connect: multiplayerManager.connect.bind(multiplayerManager),
    createRoom: multiplayerManager.createRoom.bind(multiplayerManager),
    joinRoom: multiplayerManager.joinRoom.bind(multiplayerManager),
    leaveRoom: multiplayerManager.leaveRoom.bind(multiplayerManager),
    getRoomList: multiplayerManager.getRoomList.bind(multiplayerManager),
    submitAnswer: multiplayerManager.submitAnswer.bind(multiplayerManager),
    useHint: multiplayerManager.useHint.bind(multiplayerManager),
    setPlayerReady: multiplayerManager.setPlayerReady.bind(multiplayerManager),
    startGame: multiplayerManager.startGame.bind(multiplayerManager),
    disconnect: multiplayerManager.disconnect.bind(multiplayerManager),
    getConnectionQuality: multiplayerManager.getConnectionQuality.bind(multiplayerManager),
    getPing: multiplayerManager.getPing.bind(multiplayerManager)
  };
}
