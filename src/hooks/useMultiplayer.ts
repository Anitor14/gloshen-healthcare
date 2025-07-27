import { useState, useEffect, useCallback } from 'react';
import MultiplayerService, { GameRoom, Player, ChatMessage } from '../services/multiplayerService';

export interface MultiplayerHookOptions {
  gameType: string;
  gameId: string;
  enableVoiceChat?: boolean;
  enableTextChat?: boolean;
  maxPlayers?: number;
  autoJoinRoom?: boolean;
  onGameStateChange?: (state: any) => void;
  onPlayerAction?: (action: any) => void;
}

export interface MultiplayerState {
  isConnected: boolean;
  currentRoom: GameRoom | null;
  currentPlayer: Player | null;
  players: Player[];
  chatMessages: ChatMessage[];
  availableRooms: GameRoom[];
  isLoading: boolean;
  error: string | null;
}

export interface MultiplayerActions {
  createRoom: (roomName: string, settings?: any) => Promise<GameRoom | null>;
  joinRoom: (roomId: string, playerInfo?: any) => Promise<boolean>;
  leaveRoom: () => Promise<boolean>;
  sendChatMessage: (message: string) => void;
  sendGameAction: (action: any) => void;
  refreshRooms: () => Promise<void>;
  updatePlayerStatus: (status: any) => void;
  kickPlayer: (playerId: string) => Promise<boolean>;
  promotePlayer: (playerId: string, role: Player['role']) => Promise<boolean>;
}

export const useMultiplayer = (options: MultiplayerHookOptions) => {
  const [multiplayerService] = useState(() => {
    try {
      return MultiplayerService.getInstance();
    } catch (error) {
      console.error('Failed to initialize multiplayer service:', error);
      return null;
    }
  });
  const [state, setState] = useState<MultiplayerState>({
    isConnected: false,
    currentRoom: null,
    currentPlayer: null,
    players: [],
    chatMessages: [],
    availableRooms: [],
    isLoading: false,
    error: multiplayerService ? null : 'Multiplayer service unavailable',
  });

  // Update state helper
  const updateState = useCallback((updates: Partial<MultiplayerState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  // Initialize multiplayer connection
  useEffect(() => {
    if (!multiplayerService) return;
    
    if (!multiplayerService.isConnected()) {
      multiplayerService.connect();
    }

    // Set up event listeners
    const handleConnectionStatus = ({ connected }: { connected: boolean }) => {
      updateState({ isConnected: connected, error: connected ? null : 'Connection lost' });
    };

    const handleRoomJoined = ({ room, player }: { room: GameRoom; player: Player }) => {
      updateState({
        currentRoom: room,
        currentPlayer: player,
        players: room.participants,
        isLoading: false,
        error: null
      });
    };

    const handleRoomLeft = () => {
      updateState({
        currentRoom: null,
        currentPlayer: null,
        players: [],
        chatMessages: [],
        isLoading: false
      });
    };

    const handlePlayerJoined = (player: Player) => {
      updateState({
        players: state.currentRoom ? [...state.currentRoom.participants, player] : [player]
      });
    };

    const handlePlayerLeft = ({ playerId }: { playerId: string }) => {
      updateState({
        players: state.players.filter(p => p.id !== playerId)
      });
    };

    const handleChatMessage = (message: ChatMessage) => {
      updateState({
        chatMessages: [...state.chatMessages, message]
      });
    };

    const handleGameAction = (action: any) => {
      if (options.onGameStateChange) {
        options.onGameStateChange(action);
      }
      if (options.onPlayerAction) {
        options.onPlayerAction(action);
      }
    };

    const handleRoomUpdated = (room: GameRoom) => {
      updateState({
        currentRoom: room,
        players: room.participants
      });
    };

    const handleError = (error: { message: string }) => {
      updateState({ error: error.message, isLoading: false });
    };

    // Register event listeners
    multiplayerService.on('connection_status', handleConnectionStatus);
    multiplayerService.on('room_joined', handleRoomJoined);
    multiplayerService.on('room_left', handleRoomLeft);
    multiplayerService.on('player_joined', handlePlayerJoined);
    multiplayerService.on('player_left', handlePlayerLeft);
    multiplayerService.on('chat_message', handleChatMessage);
    multiplayerService.on('game_action', handleGameAction);
    multiplayerService.on('room_updated', handleRoomUpdated);
    multiplayerService.on('error', handleError);

    // Load available rooms
    loadAvailableRooms();

    return () => {
      // Cleanup event listeners
      if (multiplayerService) {
        multiplayerService.off('connection_status', handleConnectionStatus);
        multiplayerService.off('room_joined', handleRoomJoined);
        multiplayerService.off('room_left', handleRoomLeft);
        multiplayerService.off('player_joined', handlePlayerJoined);
        multiplayerService.off('player_left', handlePlayerLeft);
        multiplayerService.off('chat_message', handleChatMessage);
        multiplayerService.off('game_action', handleGameAction);
        multiplayerService.off('room_updated', handleRoomUpdated);
        multiplayerService.off('error', handleError);
      }
    };
  }, [options.gameType, options.gameId]);

  // Load available rooms
  const loadAvailableRooms = useCallback(async () => {
    if (!multiplayerService) return;
    
    try {
      updateState({ isLoading: true });
      const rooms = await multiplayerService.getAvailableRooms(options.gameType);
      updateState({ availableRooms: rooms, isLoading: false });
    } catch (error) {
      updateState({ 
        error: error instanceof Error ? error.message : 'Failed to load rooms',
        isLoading: false 
      });
    }
  }, [multiplayerService, options.gameType]);

  // Actions
  const actions: MultiplayerActions = {
    createRoom: async (roomName: string, settings = {}) => {
      if (!multiplayerService) {
        updateState({ error: 'Multiplayer service unavailable' });
        return null;
      }
      
      try {
        updateState({ isLoading: true, error: null });
        const roomSettings = {
          name: roomName,
          gameType: options.gameType,
          gameId: options.gameId,
          maxPlayers: options.maxPlayers || 8,
          enableVoiceChat: options.enableVoiceChat ?? true,
          enableTextChat: options.enableTextChat ?? true,
          ...settings
        };
        
        const room = await multiplayerService.createRoom(roomSettings);
        
        // Auto-join the created room
        if (room) {
          const playerInfo = {
            name: localStorage.getItem('userName') || 'Host Player',
            role: 'host' as const,
            gameLevel: parseInt(localStorage.getItem('gameLevel') || '1'),
            userType: localStorage.getItem('userType') || 'professional'
          };
          
          await multiplayerService.joinRoom(room.id, playerInfo);
        }
        
        updateState({ isLoading: false });
        return room;
      } catch (error) {
        updateState({ 
          error: error instanceof Error ? error.message : 'Failed to create room',
          isLoading: false 
        });
        return null;
      }
    },

    joinRoom: async (roomId: string, playerInfo = {}) => {
      if (!multiplayerService) {
        updateState({ error: 'Multiplayer service unavailable' });
        return false;
      }
      
      try {
        updateState({ isLoading: true, error: null });
        const defaultPlayerInfo = {
          name: localStorage.getItem('userName') || 'Player',
          gameLevel: parseInt(localStorage.getItem('gameLevel') || '1'),
          userType: localStorage.getItem('userType') || 'student',
          ...playerInfo
        };
        
        await multiplayerService.joinRoom(roomId, defaultPlayerInfo);
        return true;
      } catch (error) {
        updateState({ 
          error: error instanceof Error ? error.message : 'Failed to join room',
          isLoading: false 
        });
        return false;
      }
    },

    leaveRoom: async () => {
      if (!multiplayerService) {
        updateState({ error: 'Multiplayer service unavailable' });
        return false;
      }
      
      try {
        updateState({ isLoading: true, error: null });
        await multiplayerService.leaveRoom();
        await loadAvailableRooms(); // Refresh available rooms
        return true;
      } catch (error) {
        updateState({ 
          error: error instanceof Error ? error.message : 'Failed to leave room',
          isLoading: false 
        });
        return false;
      }
    },

    sendChatMessage: (message: string) => {
      if (!multiplayerService) return;
      if (state.currentRoom && message.trim()) {
        multiplayerService.sendChatMessage(message, 'text');
      }
    },

    sendGameAction: (action: any) => {
      if (!multiplayerService) return;
      if (state.currentRoom) {
        const gameAction = {
          type: 'game_action',
          gameType: options.gameType,
          gameId: options.gameId,
          playerId: state.currentPlayer?.id,
          timestamp: Date.now(),
          ...action
        };
        multiplayerService.sendGameAction(gameAction);
      }
    },

    refreshRooms: loadAvailableRooms,

    updatePlayerStatus: (status: any) => {
      if (!multiplayerService) return;
      if (state.currentRoom && state.currentPlayer) {
        multiplayerService.updatePlayerStatus({
          playerId: state.currentPlayer.id,
          ...status
        });
      }
    },

    kickPlayer: async (playerId: string) => {
      if (!multiplayerService) return false;
      if (state.currentRoom && state.currentPlayer?.role === 'host') {
        try {
          await multiplayerService.kickPlayer(playerId);
          return true;
        } catch (error) {
          updateState({ 
            error: error instanceof Error ? error.message : 'Failed to kick player' 
          });
          return false;
        }
      }
      return false;
    },

    promotePlayer: async (playerId: string, role: Player['role']) => {
      if (!multiplayerService) return false;
      if (state.currentRoom && state.currentPlayer?.role === 'host') {
        try {
          await multiplayerService.promotePlayer(playerId, role);
          return true;
        } catch (error) {
          updateState({ 
            error: error instanceof Error ? error.message : 'Failed to promote player' 
          });
          return false;
        }
      }
      return false;
    }
  };

  return {
    state,
    actions,
    isHost: state.currentPlayer?.role === 'host',
    isInRoom: !!state.currentRoom,
    playerCount: state.players.length,
    maxPlayers: state.currentRoom?.maxPlayers || options.maxPlayers || 8
  };
};

export default useMultiplayer;
