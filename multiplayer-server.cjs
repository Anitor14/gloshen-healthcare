// Mock Socket.IO Server for Development - Multiplayer Medical Games
// This simulates a real-time multiplayer backend for local development

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Enable CORS for all origins during development
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:8082", "http://localhost:5173"],
  credentials: true
}));

const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:8082", "http://localhost:5173"],
    methods: ["GET", "POST"],
    credentials: true
  }
});

// In-memory storage for development
const gameRooms = new Map();
const playerSessions = new Map();

class GameRoom {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.hostId = data.hostId;
    this.participants = [];
    this.gameType = data.gameType;
    this.maxPlayers = data.maxPlayers || 8;
    this.isActive = false;
    this.gameState = {};
    this.settings = {
      allowObservers: true,
      requireApproval: false,
      enableVoiceChat: true,
      enableTextChat: true,
      showScores: true,
      allowHints: true,
      difficulty: 'medium',
      ...data.settings
    };
    this.createdAt = new Date().toISOString();
    this.chatHistory = [];
  }

  addPlayer(player) {
    if (this.participants.length < this.maxPlayers) {
      this.participants.push(player);
      return true;
    }
    return false;
  }

  removePlayer(playerId) {
    this.participants = this.participants.filter(p => p.id !== playerId);
    if (this.hostId === playerId && this.participants.length > 0) {
      // Transfer host to next player
      this.hostId = this.participants[0].id;
      this.participants[0].role = 'host';
    }
  }

  getPublicData() {
    return {
      id: this.id,
      name: this.name,
      hostId: this.hostId,
      participants: this.participants.map(p => ({
        ...p,
        // Don't send sensitive data
      })),
      gameType: this.gameType,
      maxPlayers: this.maxPlayers,
      isActive: this.isActive,
      settings: this.settings,
      createdAt: this.createdAt,
      playerCount: this.participants.length
    };
  }
}

class Player {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.avatar = data.avatar || '/api/placeholder/50/50';
    this.role = data.role || 'participant';
    this.isReady = false;
    this.isOnline = true;
    this.score = 0;
    this.level = data.level || 1;
    this.medicalSpecialty = data.medicalSpecialty;
    this.permissions = {
      canModifyGameState: data.role === 'host' || data.role === 'instructor',
      canControlFlow: data.role === 'host',
      canViewAnswers: data.role === 'host' || data.role === 'instructor',
      canGiveHints: data.role === 'host' || data.role === 'instructor',
      canKickPlayers: data.role === 'host'
    };
    this.socketId = null;
  }
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  // Store socket reference
  socket.playerId = null;
  socket.roomId = null;

  // Handle room creation
  socket.on('create_room', (roomData, callback) => {
    try {
      const room = new GameRoom({
        id: `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        hostId: socket.id,
        ...roomData
      });

      gameRooms.set(room.id, room);
      
      console.log(`Room created: ${room.id} by ${socket.id}`);
      callback({ success: true, room: room.getPublicData() });
    } catch (error) {
      console.error('Error creating room:', error);
      callback({ success: false, error: error.message });
    }
  });

  // Handle joining room
  socket.on('join_room', ({ roomId, player }, callback) => {
    try {
      const room = gameRooms.get(roomId);
      if (!room) {
        callback({ success: false, error: 'Room not found' });
        return;
      }

      if (room.participants.length >= room.maxPlayers) {
        callback({ success: false, error: 'Room is full' });
        return;
      }

      const newPlayer = new Player({
        id: socket.id,
        ...player,
        role: room.participants.length === 0 ? 'host' : player.role || 'participant'
      });
      newPlayer.socketId = socket.id;

      // If this is the host, update room hostId
      if (newPlayer.role === 'host') {
        room.hostId = socket.id;
      }

      room.addPlayer(newPlayer);
      socket.join(roomId);
      socket.playerId = newPlayer.id;
      socket.roomId = roomId;

      playerSessions.set(socket.id, {
        playerId: newPlayer.id,
        roomId: roomId,
        player: newPlayer
      });

      console.log(`Player ${newPlayer.name} joined room ${roomId}`);

      // Notify player they joined
      callback({ success: true });
      socket.emit('room_joined', { room: room.getPublicData(), player: newPlayer });

      // Notify other players
      socket.to(roomId).emit('player_joined', newPlayer);

    } catch (error) {
      console.error('Error joining room:', error);
      callback({ success: false, error: error.message });
    }
  });

  // Handle leaving room
  socket.on('leave_room', (roomId) => {
    leaveRoom(socket, roomId);
  });

  // Handle game actions
  socket.on('game_action', ({ roomId, action }) => {
    const room = gameRooms.get(roomId);
    if (!room) return;

    console.log(`Game action in room ${roomId}:`, action.type);

    // Broadcast action to all players in room
    socket.to(roomId).emit('game_action', action);
  });

  // Handle game state synchronization
  socket.on('sync_game_state', ({ roomId, gameState }) => {
    const room = gameRooms.get(roomId);
    if (!room) return;

    room.gameState = { ...room.gameState, ...gameState };
    
    console.log(`Game state synced in room ${roomId}`);

    // Broadcast state to all players
    io.to(roomId).emit('game_state_sync', room.gameState);
  });

  // Handle chat messages
  socket.on('chat_message', ({ roomId, message }) => {
    const room = gameRooms.get(roomId);
    if (!room) return;

    room.chatHistory.push(message);

    // Keep chat history manageable
    if (room.chatHistory.length > 100) {
      room.chatHistory = room.chatHistory.slice(-50);
    }

    console.log(`Chat message in room ${roomId}: ${message.content}`);

    // Broadcast message to room
    io.to(roomId).emit('chat_message', message);
  });

  // Handle room settings update
  socket.on('update_room_settings', ({ roomId, settings }) => {
    const room = gameRooms.get(roomId);
    if (!room || room.hostId !== socket.id) return;

    room.settings = { ...room.settings, ...settings };

    console.log(`Room settings updated in ${roomId}`);

    // Broadcast settings update
    io.to(roomId).emit('room_settings_updated', room.settings);
  });

  // Handle kick player
  socket.on('kick_player', ({ roomId, playerId }) => {
    const room = gameRooms.get(roomId);
    if (!room || room.hostId !== socket.id) return;

    const playerSocket = [...io.sockets.sockets.values()]
      .find(s => s.playerId === playerId);

    if (playerSocket) {
      playerSocket.leave(roomId);
      playerSocket.emit('kicked_from_room', { roomId });
      socket.to(roomId).emit('player_left', playerId);
      
      room.removePlayer(playerId);
      playerSessions.delete(playerSocket.id);
      
      console.log(`Player ${playerId} kicked from room ${roomId}`);
    }
  });

  // Handle getting available rooms
  socket.on('get_rooms', ({ gameType }, callback) => {
    const availableRooms = Array.from(gameRooms.values())
      .filter(room => !gameType || room.gameType === gameType)
      .filter(room => room.participants.length < room.maxPlayers)
      .map(room => room.getPublicData());

    callback({ rooms: availableRooms });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    
    const session = playerSessions.get(socket.id);
    if (session) {
      leaveRoom(socket, session.roomId);
      playerSessions.delete(socket.id);
    }
  });

  // Helper function to handle leaving room
  function leaveRoom(socket, roomId) {
    if (!roomId) return;

    const room = gameRooms.get(roomId);
    if (!room) return;

    const session = playerSessions.get(socket.id);
    if (session) {
      room.removePlayer(session.playerId);
      socket.leave(roomId);
      socket.emit('room_left');
      socket.to(roomId).emit('player_left', session.playerId);

      console.log(`Player ${session.player.name} left room ${roomId}`);

      // Clean up empty rooms
      if (room.participants.length === 0) {
        gameRooms.delete(roomId);
        console.log(`Room ${roomId} deleted (empty)`);
      }
    }

    socket.roomId = null;
    socket.playerId = null;
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    rooms: gameRooms.size,
    connections: io.engine.clientsCount
  });
});

// Get rooms endpoint
app.get('/api/rooms', (req, res) => {
  const rooms = Array.from(gameRooms.values()).map(room => room.getPublicData());
  res.json({ rooms });
});

// Start server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🎮 Multiplayer Medical Games Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🏠 Rooms API: http://localhost:${PORT}/api/rooms`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
});

module.exports = { app, server, io };
