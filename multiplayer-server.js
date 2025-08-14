// Production-Ready Socket.IO Server for Multiplayer Medical Games
// This version integrates with Supabase for authentication and data persistence.

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

// -----------------------------------------------------------------------------
// Server and Supabase Setup
// -----------------------------------------------------------------------------

const app = express();
const server = http.createServer(app);

// Initialize Supabase client
// These should be set as environment variables in your deployment environment.
const supabaseUrl = process.env.SUPABASE_URL || 'http://localhost:54321'; // Replace with your Supabase URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key'; // Replace with your service role key
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Enable CORS
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:8082", "http://localhost:5173"], // Adjust for your frontend URL
  credentials: true
}));

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:8082", "http://localhost:5173"],
    methods: ["GET", "POST"],
    credentials: true
  }
});

// -----------------------------------------------------------------------------
// Middleware for Socket.IO Authentication
// -----------------------------------------------------------------------------
// This middleware runs for every incoming connection.
// It validates the Supabase JWT provided by the client.
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error: No token provided.'));
  }
  try {
    // Use the local Supabase client to validate the token
    const { data: { user }, error } = await createClient(supabaseUrl, token).auth.getUser(token);
    if (error || !user) {
      return next(new Error('Authentication error: Invalid token.'));
    }
    socket.user = user; // Attach the authenticated user object to the socket
    next();
  } catch (err) {
    return next(new Error('Authentication error: ' + err.message));
  }
});


// -----------------------------------------------------------------------------
// Socket.IO Connection Handling
// -----------------------------------------------------------------------------
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}, User ID: ${socket.user.id}`);

  // Helper to fetch user profile
  const getUserProfile = async (userId) => {
    const { data, error } = await supabase.from('profiles').select('id, full_name, avatar_url').eq('id', userId).single();
    if (error) throw error;
    return data;
  };

  // Handle Room Creation
  socket.on('create_room', async (roomData, callback) => {
    try {
      const profile = await getUserProfile(socket.user.id);
      const { data: newRoom, error } = await supabase
        .from('game_sessions')
        .insert({ game_name: roomData.gameType, settings: roomData.settings }) // Assumes 'settings' is a jsonb column
        .select()
        .single();
      
      if (error) throw error;

      console.log(`Room created in DB: ${newRoom.id} by ${profile.full_name}`);
      callback({ success: true, room: newRoom });
    } catch (error) {
      console.error('Error creating room:', error);
      callback({ success: false, error: error.message });
    }
  });

  // Handle Joining Room
  socket.on('join_room', async ({ roomId }, callback) => {
    try {
      // Add participant to the database
      const { error } = await supabase
        .from('game_participants')
        .insert({ session_id: roomId, user_id: socket.user.id });

      if (error) throw error;

      const profile = await getUserProfile(socket.user.id);
      socket.join(roomId);

      console.log(`Player ${profile.full_name} joined room ${roomId}`);

      // Notify player they joined and broadcast to others
      callback({ success: true });
      socket.to(roomId).emit('player_joined', { userId: socket.user.id, profile });
    } catch (error) {
      console.error('Error joining room:', error);
      callback({ success: false, error: error.message });
    }
  });

  // Handle Leaving Room
  socket.on('leave_room', async (roomId) => {
    try {
      await supabase
        .from('game_participants')
        .delete()
        .match({ session_id: roomId, user_id: socket.user.id });
      
      socket.leave(roomId);
      socket.to(roomId).emit('player_left', { userId: socket.user.id });
      console.log(`Player ${socket.user.id} left room ${roomId}`);
    } catch (error) {
      console.error('Error leaving room:', error);
    }
  });

  // Handle Game Actions
  socket.on('game_action', ({ roomId, action }) => {
    // Broadcast action to all other players in the room
    socket.to(roomId).emit('game_action', { userId: socket.user.id, action });
  });

  // Handle Chat Messages
  // Note: For a full implementation, chat messages should also be persisted to the database.
  socket.on('chat_message', async ({ roomId, message }) => {
    const profile = await getUserProfile(socket.user.id);
    const chatMessage = {
      ...message,
      senderId: socket.user.id,
      senderName: profile.full_name,
      timestamp: new Date().toISOString()
    };
    io.to(roomId).emit('chat_message', chatMessage);
    // TODO: Persist chatMessage to a 'chat_messages' table in Supabase.
  });

  // Handle Disconnect
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}, User ID: ${socket.user.id}`);
    // The 'leave_room' event should be explicitly called by the client before disconnecting
    // to properly handle cleanup in the database.
  });
});

// -----------------------------------------------------------------------------
// API Endpoints & Server Start
// -----------------------------------------------------------------------------

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    connections: io.engine.clientsCount
  });
});

// Get available rooms via API
app.get('/api/rooms', async (req, res) => {
  const { data, error } = await supabase
    .from('game_sessions')
    .select(`
      id,
      game_name,
      created_at,
      settings,
      participants:game_participants(count)
    `);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ rooms: data });
});

// Start server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🎮 Multiplayer Medical Games Server running on port ${PORT}`);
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
