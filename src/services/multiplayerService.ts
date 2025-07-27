// Comprehensive Multiplayer Service for Medical Simulation Games
import { io, Socket } from 'socket.io-client';

export interface GameRoom {
  id: string;
  name: string;
  hostId: string;
  participants: Player[];
  gameType: 'locum-practice' | 'fracture-fury' | 'diagnosis-detective';
  maxPlayers: number;
  isActive: boolean;
  gameState: any;
  settings: RoomSettings;
  createdAt: string;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  role: 'host' | 'participant' | 'observer' | 'instructor';
  isReady: boolean;
  isOnline: boolean;
  score: number;
  level: number;
  medicalSpecialty?: string;
  permissions: PlayerPermissions;
}

export interface PlayerPermissions {
  canModifyGameState: boolean;
  canControlFlow: boolean;
  canViewAnswers: boolean;
  canGiveHints: boolean;
  canKickPlayers: boolean;
}

export interface RoomSettings {
  allowObservers: boolean;
  requireApproval: boolean;
  enableVoiceChat: boolean;
  enableTextChat: boolean;
  showScores: boolean;
  allowHints: boolean;
  timeLimit?: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'adaptive';
}

export interface GameAction {
  type: 'ANSWER_SELECTED' | 'PHASE_CHANGE' | 'HINT_REQUESTED' | 'SCORE_UPDATE' | 'GAME_STATE_SYNC';
  playerId: string;
  timestamp: number;
  data: any;
  gamePhase?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  type: 'text' | 'hint' | 'system' | 'medical_note';
  timestamp: number;
  isPrivate?: boolean;
  recipientId?: string;
}

export interface SyncedGameState {
  currentLevel: number;
  gamePhase: string;
  inGamePhase: string;
  selectedAnswers: { [playerId: string]: any };
  scores: { [playerId: string]: number };
  timeRemaining?: number;
  sharedNotes: string[];
  lockedAnswers: { [playerId: string]: boolean };
}

export class MultiplayerService {
  private static instance: MultiplayerService;
  private socket: Socket | null = null;
  private currentRoom: GameRoom | null = null;
  private currentPlayer: Player | null = null;
  private eventCallbacks: Map<string, Function[]> = new Map();
  private connectionStatus = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  private constructor() {
    this.initializeSocket();
  }

  public static getInstance(): MultiplayerService {
    if (!MultiplayerService.instance) {
      MultiplayerService.instance = new MultiplayerService();
    }
    return MultiplayerService.instance;
  }

  private initializeSocket() {
    // In production, this would connect to your Socket.IO server
    // Use import.meta.env for Vite environment variables
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'ws://localhost:3001';
    
    try {
      this.socket = io(socketUrl, {
        transports: ['websocket', 'polling'],
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
      });

      this.setupSocketListeners();
    } catch (error) {
      console.warn('Socket.IO server not available, using local simulation mode');
      this.simulateConnection();
    }
  }

  private setupSocketListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.connectionStatus = true;
      this.reconnectAttempts = 0;
      this.emit('connection_status', { connected: true });
    });

    this.socket.on('disconnect', () => {
      this.connectionStatus = false;
      this.emit('connection_status', { connected: false });
    });

    this.socket.on('reconnect', () => {
      this.emit('reconnected', {});
      if (this.currentRoom) {
        this.rejoinRoom(this.currentRoom.id);
      }
    });

    this.socket.on('room_joined', (data: { room: GameRoom, player: Player }) => {
      this.currentRoom = data.room;
      this.currentPlayer = data.player;
      this.emit('room_joined', data);
    });

    this.socket.on('room_left', () => {
      this.currentRoom = null;
      this.emit('room_left', {});
    });

    this.socket.on('player_joined', (player: Player) => {
      if (this.currentRoom) {
        this.currentRoom.participants.push(player);
        this.emit('player_joined', player);
      }
    });

    this.socket.on('player_left', (playerId: string) => {
      if (this.currentRoom) {
        this.currentRoom.participants = this.currentRoom.participants.filter(p => p.id !== playerId);
        this.emit('player_left', { playerId });
      }
    });

    this.socket.on('game_action', (action: GameAction) => {
      this.emit('game_action', action);
    });

    this.socket.on('game_state_sync', (gameState: SyncedGameState) => {
      this.emit('game_state_sync', gameState);
    });

    this.socket.on('chat_message', (message: ChatMessage) => {
      this.emit('chat_message', message);
    });

    this.socket.on('room_settings_updated', (settings: RoomSettings) => {
      if (this.currentRoom) {
        this.currentRoom.settings = settings;
        this.emit('room_settings_updated', settings);
      }
    });

    this.socket.on('error', (error: any) => {
      console.error('Socket error:', error);
      this.emit('error', error);
    });
  }

  private simulateConnection() {
    // Fallback simulation for offline/development mode
    this.connectionStatus = true;
    setTimeout(() => {
      this.emit('connection_status', { connected: true });
    }, 1000);
  }

  // Public API Methods
  public connect(): void {
    if (!this.socket || !this.socket.connected) {
      this.initializeSocket();
    }
  }

  public isConnected(): boolean {
    return this.connectionStatus && (!this.socket || this.socket.connected);
  }

  public async createRoom(roomData: Partial<GameRoom>): Promise<GameRoom> {
    const room: GameRoom = {
      id: `room_${Date.now()}`,
      name: roomData.name || 'Medical Simulation Room',
      hostId: this.getCurrentPlayerId(),
      participants: [],
      gameType: roomData.gameType || 'locum-practice',
      maxPlayers: roomData.maxPlayers || 8,
      isActive: false,
      gameState: {},
      settings: {
        allowObservers: true,
        requireApproval: false,
        enableVoiceChat: true,
        enableTextChat: true,
        showScores: true,
        allowHints: true,
        difficulty: 'medium',
        ...roomData.settings
      },
      createdAt: new Date().toISOString()
    };

    if (this.socket && this.connectionStatus) {
      return new Promise((resolve, reject) => {
        this.socket!.emit('create_room', room, (response: any) => {
          if (response.success) {
            resolve(response.room);
          } else {
            reject(new Error(response.error));
          }
        });
      });
    } else {
      // Simulate room creation
      this.currentRoom = room;
      return Promise.resolve(room);
    }
  }

  public async joinRoom(roomId: string, playerData: Partial<Player>): Promise<void> {
    const player: Player = {
      id: this.getCurrentPlayerId(),
      name: playerData.name || 'Anonymous Player',
      avatar: playerData.avatar || '/api/placeholder/50/50',
      role: 'participant',
      isReady: false,
      isOnline: true,
      score: 0,
      level: playerData.level || 1,
      medicalSpecialty: playerData.medicalSpecialty,
      permissions: {
        canModifyGameState: false,
        canControlFlow: false,
        canViewAnswers: false,
        canGiveHints: false,
        canKickPlayers: false
      },
      ...playerData
    };

    if (this.socket && this.connectionStatus) {
      return new Promise((resolve, reject) => {
        this.socket!.emit('join_room', { roomId, player }, (response: any) => {
          if (response.success) {
            resolve();
          } else {
            reject(new Error(response.error));
          }
        });
      });
    } else {
      // Simulate joining
      this.currentPlayer = player;
      this.emit('room_joined', { room: this.currentRoom, player });
      return Promise.resolve();
    }
  }

  public async leaveRoom(): Promise<void> {
    if (this.socket && this.connectionStatus && this.currentRoom) {
      this.socket.emit('leave_room', this.currentRoom.id);
    }
    this.currentRoom = null;
    this.currentPlayer = null;
    this.emit('room_left', {});
  }

  public async rejoinRoom(roomId: string): Promise<void> {
    if (this.currentPlayer) {
      await this.joinRoom(roomId, this.currentPlayer);
    }
  }

  public sendGameAction(action: Omit<GameAction, 'playerId' | 'timestamp'>): void {
    const fullAction: GameAction = {
      ...action,
      playerId: this.getCurrentPlayerId(),
      timestamp: Date.now()
    };

    if (this.socket && this.connectionStatus && this.currentRoom) {
      this.socket.emit('game_action', {
        roomId: this.currentRoom.id,
        action: fullAction
      });
    }

    // Emit locally for immediate feedback
    this.emit('game_action', fullAction);
  }

  public syncGameState(gameState: Partial<SyncedGameState>): void {
    if (this.socket && this.connectionStatus && this.currentRoom) {
      this.socket.emit('sync_game_state', {
        roomId: this.currentRoom.id,
        gameState
      });
    }
  }

  public sendChatMessage(content: string, type: ChatMessage['type'] = 'text', recipientId?: string): void {
    const message: ChatMessage = {
      id: `msg_${Date.now()}`,
      senderId: this.getCurrentPlayerId(),
      senderName: this.currentPlayer?.name || 'Anonymous',
      content,
      type,
      timestamp: Date.now(),
      isPrivate: !!recipientId,
      recipientId
    };

    if (this.socket && this.connectionStatus && this.currentRoom) {
      this.socket.emit('chat_message', {
        roomId: this.currentRoom.id,
        message
      });
    }

    // Emit locally
    this.emit('chat_message', message);
  }

  public updateRoomSettings(settings: Partial<RoomSettings>): void {
    if (this.isHost() && this.socket && this.connectionStatus && this.currentRoom) {
      this.socket.emit('update_room_settings', {
        roomId: this.currentRoom.id,
        settings
      });
    }
  }

  public setPlayerReady(ready: boolean): void {
    if (this.currentPlayer) {
      this.currentPlayer.isReady = ready;
      this.sendGameAction({
        type: 'GAME_STATE_SYNC',
        data: { playerReady: ready }
      });
    }
  }

  public kickPlayer(playerId: string): void {
    if (this.isHost() && this.socket && this.connectionStatus && this.currentRoom) {
      this.socket.emit('kick_player', {
        roomId: this.currentRoom.id,
        playerId
      });
    }
  }

  public async getAvailableRooms(gameType?: string): Promise<GameRoom[]> {
    if (this.socket && this.connectionStatus) {
      return new Promise((resolve) => {
        this.socket!.emit('get_rooms', { gameType }, (response: any) => {
          resolve(response.rooms || []);
        });
      });
    } else {
      // Return mock rooms for development
      return Promise.resolve([
        {
          id: 'demo_room_1',
          name: 'Medical Emergency Practice',
          hostId: 'host_1',
          participants: [
            {
              id: 'player_1',
              name: 'Dr. Sarah Chen',
              avatar: '/api/placeholder/50/50',
              role: 'host',
              isReady: true,
              isOnline: true,
              score: 0,
              level: 15,
              medicalSpecialty: 'Emergency Medicine',
              permissions: {
                canModifyGameState: true,
                canControlFlow: true,
                canViewAnswers: true,
                canGiveHints: true,
                canKickPlayers: true
              }
            }
          ],
          gameType: 'locum-practice',
          maxPlayers: 6,
          isActive: false,
          gameState: {},
          settings: {
            allowObservers: true,
            requireApproval: false,
            enableVoiceChat: true,
            enableTextChat: true,
            showScores: true,
            allowHints: true,
            difficulty: 'medium'
          },
          createdAt: new Date().toISOString()
        }
      ]);
    }
  }

  // Utility Methods

  public getCurrentRoom(): GameRoom | null {
    return this.currentRoom;
  }

  public getCurrentPlayer(): Player | null {
    return this.currentPlayer;
  }

  public isHost(): boolean {
    return this.currentPlayer?.role === 'host' || 
           (this.currentRoom?.hostId === this.getCurrentPlayerId());
  }

  private getCurrentPlayerId(): string {
    // In a real app, this would be from authentication
    return localStorage.getItem('playerId') || 
           `player_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Event Management

  public on(event: string, callback: Function): void {
    if (!this.eventCallbacks.has(event)) {
      this.eventCallbacks.set(event, []);
    }
    this.eventCallbacks.get(event)!.push(callback);
  }

  public off(event: string, callback: Function): void {
    const callbacks = this.eventCallbacks.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: any): void {
    const callbacks = this.eventCallbacks.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${event} callback:`, error);
        }
      });
    }
  }

  public updatePlayerStatus(status: { isReady?: boolean; isOnline?: boolean }): void {
    if (this.currentPlayer) {
      this.currentPlayer = { ...this.currentPlayer, ...status };
      if (this.socket) {
        this.socket.emit('player_status_update', { playerId: this.currentPlayer.id, status });
      }
    }
  }

  public async promotePlayer(playerId: string, role: Player['role']): Promise<boolean> {
    try {
      if (this.socket && this.isHost()) {
        this.socket.emit('promote_player', { playerId, role });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to promote player:', error);
      return false;
    }
  }

  // Cleanup

  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
    }
    this.currentRoom = null;
    this.currentPlayer = null;
    this.connectionStatus = false;
    this.eventCallbacks.clear();
  }

  public destroy(): void {
    this.disconnect();
    MultiplayerService.instance = null as any;
  }
}

// Voice Chat Integration (WebRTC)
export class VoiceChatService {
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private localStream: MediaStream | null = null;
  private isMuted = false;
  private isDeafened = false;

  public async initialize(): Promise<boolean> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      return true;
    } catch (error) {
      console.error('Failed to initialize voice chat:', error);
      return false;
    }
  }

  public async connectToPeer(peerId: string): Promise<void> {
    const peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });

    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, this.localStream!);
      });
    }

    peerConnection.ontrack = (event) => {
      const remoteAudio = new Audio();
      remoteAudio.srcObject = event.streams[0];
      remoteAudio.play().catch(console.error);
    };

    this.peerConnections.set(peerId, peerConnection);
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(track => {
        track.enabled = !this.isMuted;
      });
    }
    return this.isMuted;
  }

  public toggleDeafen(): boolean {
    this.isDeafened = !this.isDeafened;
    // Implementation for deafening would pause all remote audio elements
    return this.isDeafened;
  }

  public cleanup(): void {
    this.peerConnections.forEach(pc => pc.close());
    this.peerConnections.clear();
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }
  }
}

export default MultiplayerService;
