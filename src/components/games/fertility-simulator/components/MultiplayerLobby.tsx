/**
 * Multiplayer Lobby Component
 * Handles room creation, joining, and player management
 */

import React, { useState, useEffect } from 'react';
import { useMultiplayer, GameRoom, Player } from '../multiplayer/MultiplayerManager';

const MultiplayerLobby: React.FC = () => {
  const {
    isConnected,
    currentRoom,
    players,
    connect,
    createRoom,
    joinRoom,
    getRoomList,
    setPlayerReady,
    startGame,
    disconnect,
    getConnectionQuality,
    getPing
  } = useMultiplayer();

  const [playerName, setPlayerName] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomList, setRoomList] = useState<GameRoom[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');

  // Connection management
  useEffect(() => {
    if (isConnected) {
      setConnectionStatus('connected');
      loadRoomList();
    } else {
      setConnectionStatus('disconnected');
    }
  }, [isConnected]);

  const loadRoomList = async () => {
    try {
      const rooms = await getRoomList();
      setRoomList(rooms);
    } catch (error) {
      console.error('Failed to load room list:', error);
    }
  };

  const handleConnect = async () => {
    if (!playerName.trim()) {
      alert('Please enter a player name');
      return;
    }

    setConnectionStatus('connecting');
    try {
      await connect(playerName);
    } catch (error) {
      console.error('Failed to connect:', error);
      setConnectionStatus('disconnected');
      alert('Failed to connect to multiplayer server');
    }
  };

  const handleCreateRoom = async () => {
    if (!roomName.trim()) {
      alert('Please enter a room name');
      return;
    }

    try {
      await createRoom(roomName, 4, 'competitive', false);
    } catch (error) {
      console.error('Failed to create room:', error);
      alert('Failed to create room');
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    try {
      await joinRoom(roomId);
    } catch (error) {
      console.error('Failed to join room:', error);
      alert('Failed to join room');
    }
  };

  const handleReadyToggle = () => {
    const newReadyState = !isReady;
    setIsReady(newReadyState);
    setPlayerReady(newReadyState);
  };

  const handleStartGame = () => {
    if (players.every(p => p.isReady)) {
      startGame();
    } else {
      alert('All players must be ready to start the game');
    }
  };

  // Connection screen
  if (!isConnected) {
    return (
      <div className="multiplayer-lobby min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
        <div className="max-w-md mx-auto pt-16">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">
                Join Multiplayer
              </h2>
              <p className="text-gray-600">
                Connect to play with others in real-time
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Player Name
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter your name"
                  maxLength={20}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <button
                onClick={handleConnect}
                disabled={connectionStatus === 'connecting' || !playerName.trim()}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-200"
              >
                {connectionStatus === 'connecting' ? 'Connecting...' : 'Connect to Server'}
              </button>
            </div>

            <div className="mt-6 text-center text-sm text-gray-500">
              Server: localhost:3001
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Room lobby screen
  if (currentRoom) {
    return (
      <div className="multiplayer-lobby min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
        <div className="max-w-4xl mx-auto pt-8">
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            {/* Room Header */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold mb-2">{currentRoom.name}</h2>
                  <p className="opacity-90">
                    {currentRoom.gameMode} • {players.length}/{currentRoom.maxPlayers} players
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-sm opacity-75">Connection Quality</div>
                  <div className={`text-lg font-semibold ${
                    getConnectionQuality() === 'excellent' ? 'text-green-200' :
                    getConnectionQuality() === 'good' ? 'text-yellow-200' :
                    'text-red-200'
                  }`}>
                    {getConnectionQuality().toUpperCase()} ({getPing()}ms)
                  </div>
                </div>
              </div>
            </div>

            {/* Players List */}
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Players</h3>
              <div className="grid md:grid-cols-2 gap-4 mb-6">
                {players.map((player) => (
                  <div
                    key={player.id}
                    className={`flex items-center p-4 rounded-lg border-2 ${
                      player.isReady 
                        ? 'border-green-200 bg-green-50' 
                        : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold mr-3">
                      {player.name[0].toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-800">{player.name}</div>
                      <div className="text-sm text-gray-600">
                        Score: {player.score} • Level: {player.currentLevel}
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                      player.isReady
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {player.isReady ? 'Ready' : 'Not Ready'}
                    </div>
                  </div>
                ))}
              </div>

              {/* Ready Controls */}
              <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                <button
                  onClick={handleReadyToggle}
                  className={`px-6 py-2 rounded-lg font-medium transition-colors duration-200 ${
                    isReady
                      ? 'bg-yellow-500 hover:bg-yellow-600 text-white'
                      : 'bg-green-500 hover:bg-green-600 text-white'
                  }`}
                >
                  {isReady ? 'Cancel Ready' : 'Ready Up'}
                </button>

                <div className="flex space-x-2">
                  <button
                    onClick={handleStartGame}
                    disabled={!players.every(p => p.isReady)}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-2 px-6 rounded-lg transition-colors duration-200"
                  >
                    Start Game
                  </button>
                  
                  <button
                    onClick={() => window.location.reload()}
                    className="bg-gray-500 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
                  >
                    Leave Room
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Room list screen
  return (
    <div className="multiplayer-lobby min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-6xl mx-auto pt-8">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold mb-2">Game Rooms</h2>
                <p className="opacity-90">Welcome, {playerName}!</p>
              </div>
              <button
                onClick={disconnect}
                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
              >
                Disconnect
              </button>
            </div>
          </div>

          <div className="p-6">
            {/* Create Room */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Create New Room</h3>
              <div className="flex space-x-4">
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Room name"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={handleCreateRoom}
                  disabled={!roomName.trim()}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-2 px-6 rounded-lg transition-colors duration-200"
                >
                  Create Room
                </button>
              </div>
            </div>

            {/* Room List */}
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Available Rooms</h3>
                <button
                  onClick={loadRoomList}
                  className="text-blue-600 hover:text-blue-800 font-medium"
                >
                  Refresh
                </button>
              </div>

              {roomList.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <div className="text-4xl mb-4">🏠</div>
                  <p className="text-lg">No rooms available</p>
                  <p className="text-sm">Create a new room to get started!</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {roomList.map((room) => (
                    <div
                      key={room.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors duration-200"
                    >
                      <div>
                        <h4 className="font-medium text-gray-800">{room.name}</h4>
                        <p className="text-sm text-gray-600">
                          {room.gameMode} • {room.currentPlayers}/{room.maxPlayers} players
                        </p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                          room.gameState === 'lobby' ? 'bg-green-100 text-green-800' :
                          room.gameState === 'playing' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {room.gameState}
                        </div>
                        <button
                          onClick={() => handleJoinRoom(room.id)}
                          disabled={room.currentPlayers >= room.maxPlayers || room.gameState !== 'lobby'}
                          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
                        >
                          {room.currentPlayers >= room.maxPlayers ? 'Full' : 'Join'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MultiplayerLobby;
