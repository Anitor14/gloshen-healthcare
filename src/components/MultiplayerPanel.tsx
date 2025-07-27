import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  Crown, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Settings, 
  MessageCircle,
  Trophy,
  Clock,
  UserPlus,
  UserMinus,
  Play,
  Pause,
  MoreHorizontal
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import MultiplayerService, { 
  GameRoom, 
  Player, 
  ChatMessage, 
  RoomSettings,
  VoiceChatService 
} from '../services/multiplayerService';

interface MultiplayerPanelProps {
  isVisible: boolean;
  onClose: () => void;
  gameType: 'locum-practice' | 'fracture-fury' | 'diagnosis-detective';
  onGameStateChange?: (state: any) => void;
}

export const MultiplayerPanel: React.FC<MultiplayerPanelProps> = ({
  isVisible,
  onClose,
  gameType,
  onGameStateChange
}) => {
  const [multiplayerService] = useState(() => MultiplayerService.getInstance());
  const [voiceChatService] = useState(() => new VoiceChatService());
  const [currentRoom, setCurrentRoom] = useState<GameRoom | null>(null);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [availableRooms, setAvailableRooms] = useState<GameRoom[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [showRoomSettings, setShowRoomSettings] = useState(false);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [activeTab, setActiveTab] = useState<'rooms' | 'players' | 'chat'>('rooms');

  useEffect(() => {
    if (!isVisible) return;

    // Set up event listeners
    const handleConnectionStatus = ({ connected }: { connected: boolean }) => {
      setIsConnected(connected);
    };

    const handleRoomJoined = ({ room, player }: { room: GameRoom; player: Player }) => {
      setCurrentRoom(room);
      setCurrentPlayer(player);
      setActiveTab('players');
    };

    const handleRoomLeft = () => {
      setCurrentRoom(null);
      setCurrentPlayer(null);
      setChatMessages([]);
      setActiveTab('rooms');
    };

    const handlePlayerJoined = (player: Player) => {
      if (currentRoom) {
        setCurrentRoom(prev => prev ? {
          ...prev,
          participants: [...prev.participants, player]
        } : null);
      }
    };

    const handlePlayerLeft = ({ playerId }: { playerId: string }) => {
      if (currentRoom) {
        setCurrentRoom(prev => prev ? {
          ...prev,
          participants: prev.participants.filter(p => p.id !== playerId)
        } : null);
      }
    };

    const handleChatMessage = (message: ChatMessage) => {
      setChatMessages(prev => [...prev, message]);
    };

    const handleGameAction = (action: any) => {
      if (onGameStateChange) {
        onGameStateChange(action);
      }
    };

    // Register event listeners
    multiplayerService.on('connection_status', handleConnectionStatus);
    multiplayerService.on('room_joined', handleRoomJoined);
    multiplayerService.on('room_left', handleRoomLeft);
    multiplayerService.on('player_joined', handlePlayerJoined);
    multiplayerService.on('player_left', handlePlayerLeft);
    multiplayerService.on('chat_message', handleChatMessage);
    multiplayerService.on('game_action', handleGameAction);

    // Initialize voice chat
    voiceChatService.initialize();

    // Load available rooms
    loadAvailableRooms();

    return () => {
      multiplayerService.off('connection_status', handleConnectionStatus);
      multiplayerService.off('room_joined', handleRoomJoined);
      multiplayerService.off('room_left', handleRoomLeft);
      multiplayerService.off('player_joined', handlePlayerJoined);
      multiplayerService.off('player_left', handlePlayerLeft);
      multiplayerService.off('chat_message', handleChatMessage);
      multiplayerService.off('game_action', handleGameAction);
    };
  }, [isVisible, currentRoom, multiplayerService, voiceChatService, onGameStateChange]);

  const loadAvailableRooms = useCallback(async () => {
    try {
      const rooms = await multiplayerService.getAvailableRooms(gameType);
      setAvailableRooms(rooms);
    } catch (error) {
      console.error('Failed to load rooms:', error);
    }
  }, [multiplayerService, gameType]);

  const handleCreateRoom = useCallback(async () => {
    if (!newRoomName.trim()) return;

    try {
      const room = await multiplayerService.createRoom({
        name: newRoomName,
        gameType,
        maxPlayers: 8
      });

      await multiplayerService.joinRoom(room.id, {
        name: 'Host Player',
        role: 'host'
      });

      setNewRoomName('');
      setShowCreateRoom(false);
    } catch (error) {
      console.error('Failed to create room:', error);
    }
  }, [multiplayerService, newRoomName, gameType]);

  const handleJoinRoom = useCallback(async (roomId: string) => {
    try {
      await multiplayerService.joinRoom(roomId, {
        name: 'Player',
        level: 15
      });
    } catch (error) {
      console.error('Failed to join room:', error);
    }
  }, [multiplayerService]);

  const handleLeaveRoom = useCallback(async () => {
    try {
      await multiplayerService.leaveRoom();
    } catch (error) {
      console.error('Failed to leave room:', error);
    }
  }, [multiplayerService]);

  const handleSendMessage = useCallback(() => {
    if (!chatInput.trim() || !currentRoom) return;

    multiplayerService.sendChatMessage(chatInput, 'text');
    setChatInput('');
  }, [multiplayerService, chatInput, currentRoom]);

  const handleVoiceToggle = useCallback(() => {
    const newMuted = voiceChatService.toggleMute();
    setIsMuted(newMuted);
  }, [voiceChatService]);

  const handleDeafenToggle = useCallback(() => {
    const newDeafened = voiceChatService.toggleDeafen();
    setIsDeafened(newDeafened);
  }, [voiceChatService]);

  const getRoleIcon = (role: Player['role']) => {
    switch (role) {
      case 'host':
        return <Crown className="w-3 h-3 text-yellow-500" />;
      case 'instructor':
        return <Trophy className="w-3 h-3 text-blue-500" />;
      default:
        return null;
    }
  };

  const getRoleBadgeColor = (role: Player['role']) => {
    switch (role) {
      case 'host':
        return 'bg-yellow-100 text-yellow-800';
      case 'instructor':
        return 'bg-blue-100 text-blue-800';
      case 'observer':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-green-100 text-green-800';
    }
  };

  if (!isVisible) return null;

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl z-50 border-l border-gray-200"
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-purple-600 text-white">
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5" />
            <h2 className="font-semibold">Multiplayer</h2>
            {isConnected ? (
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Connected
              </Badge>
            ) : (
              <Badge variant="secondary" className="bg-red-100 text-red-800">
                Offline
              </Badge>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="text-white hover:bg-white/20">
            ×
          </Button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200">
          {['rooms', 'players', 'chat'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`flex-1 py-2 px-4 text-sm font-medium capitalize transition-colors ${
                activeTab === tab
                  ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab}
              {tab === 'chat' && chatMessages.length > 0 && (
                <Badge variant="secondary" className="ml-2 bg-red-100 text-red-800">
                  {chatMessages.length}
                </Badge>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'rooms' && (
            <div className="p-4 space-y-4">
              {currentRoom ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">{currentRoom.name}</h3>
                      <p className="text-sm text-gray-500">
                        {currentRoom.participants.length}/{currentRoom.maxPlayers} players
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        {currentPlayer?.role === 'host' && (
                          <>
                            <DropdownMenuItem onClick={() => setShowRoomSettings(true)}>
                              <Settings className="w-4 h-4 mr-2" />
                              Room Settings
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                          </>
                        )}
                        <DropdownMenuItem onClick={handleLeaveRoom} className="text-red-600">
                          <UserMinus className="w-4 h-4 mr-2" />
                          Leave Room
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {/* Voice Controls */}
                  {currentRoom.settings.enableVoiceChat && (
                    <div className="flex space-x-2">
                      <Button
                        variant={isMuted ? "destructive" : "outline"}
                        size="sm"
                        onClick={handleVoiceToggle}
                        className="flex-1"
                      >
                        {isMuted ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                        {isMuted ? 'Unmute' : 'Mute'}
                      </Button>
                      <Button
                        variant={isDeafened ? "destructive" : "outline"}
                        size="sm"
                        onClick={handleDeafenToggle}
                        className="flex-1"
                      >
                        {isDeafened ? <VolumeX className="w-4 h-4 mr-2" /> : <Volume2 className="w-4 h-4 mr-2" />}
                        {isDeafened ? 'Undeafen' : 'Deafen'}
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Available Rooms</h3>
                    <Dialog open={showCreateRoom} onOpenChange={setShowCreateRoom}>
                      <DialogTrigger asChild>
                        <Button size="sm">
                          <UserPlus className="w-4 h-4 mr-2" />
                          Create Room
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Create New Room</DialogTitle>
                          <DialogDescription>
                            Create a multiplayer room for {gameType.replace('-', ' ')} game.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="roomName">Room Name</Label>
                            <Input
                              id="roomName"
                              value={newRoomName}
                              onChange={(e) => setNewRoomName(e.target.value)}
                              placeholder="Enter room name..."
                              onKeyPress={(e) => e.key === 'Enter' && handleCreateRoom()}
                            />
                          </div>
                          <Button onClick={handleCreateRoom} className="w-full">
                            Create Room
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>

                  <ScrollArea className="h-64">
                    <div className="space-y-2">
                      {availableRooms.map((room) => (
                        <div
                          key={room.id}
                          className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                          onClick={() => handleJoinRoom(room.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium">{room.name}</h4>
                              <p className="text-sm text-gray-500">
                                {room.participants.length}/{room.maxPlayers} players
                              </p>
                            </div>
                            <div className="flex items-center space-x-1">
                              {room.settings.enableVoiceChat && <Mic className="w-3 h-3 text-gray-400" />}
                              {room.settings.enableTextChat && <MessageCircle className="w-3 h-3 text-gray-400" />}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>

                  <Button onClick={loadAvailableRooms} variant="outline" className="w-full">
                    Refresh Rooms
                  </Button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'players' && currentRoom && (
            <div className="p-4">
              <h3 className="font-semibold mb-4">
                Players ({currentRoom.participants.length}/{currentRoom.maxPlayers})
              </h3>
              <ScrollArea className="h-80">
                <div className="space-y-2">
                  {currentRoom.participants.map((player) => (
                    <div key={player.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={player.avatar} />
                        <AvatarFallback>{player.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <p className="font-medium truncate">{player.name}</p>
                          {getRoleIcon(player.role)}
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="secondary" className={getRoleBadgeColor(player.role)}>
                            {player.role}
                          </Badge>
                          <span className="text-xs text-gray-500">Level {player.level}</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        {player.isOnline ? (
                          <div className="w-2 h-2 bg-green-500 rounded-full" />
                        ) : (
                          <div className="w-2 h-2 bg-gray-300 rounded-full" />
                        )}
                        {player.isReady && (
                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                            Ready
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

          {activeTab === 'chat' && currentRoom && (
            <div className="flex flex-col h-full">
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-3">
                  {chatMessages.map((message) => (
                    <div key={message.id} className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-medium text-gray-600">
                          {message.senderName}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </span>
                        {message.type !== 'text' && (
                          <Badge variant="secondary" className="text-xs">
                            {message.type}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm">{message.content}</p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <div className="p-4 border-t border-gray-200">
                <div className="flex space-x-2">
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type a message..."
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <Button onClick={handleSendMessage} size="sm">
                    Send
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Room Settings Dialog */}
      <Dialog open={showRoomSettings} onOpenChange={setShowRoomSettings}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Room Settings</DialogTitle>
            <DialogDescription>
              Configure the multiplayer room settings.
            </DialogDescription>
          </DialogHeader>
          {currentRoom && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="allowObservers">Allow Observers</Label>
                <Switch
                  id="allowObservers"
                  checked={currentRoom.settings.allowObservers}
                  onCheckedChange={(checked) => {
                    multiplayerService.updateRoomSettings({ allowObservers: checked });
                  }}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="enableVoiceChat">Voice Chat</Label>
                <Switch
                  id="enableVoiceChat"
                  checked={currentRoom.settings.enableVoiceChat}
                  onCheckedChange={(checked) => {
                    multiplayerService.updateRoomSettings({ enableVoiceChat: checked });
                  }}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="showScores">Show Scores</Label>
                <Switch
                  id="showScores"
                  checked={currentRoom.settings.showScores}
                  onCheckedChange={(checked) => {
                    multiplayerService.updateRoomSettings({ showScores: checked });
                  }}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="allowHints">Allow Hints</Label>
                <Switch
                  id="allowHints"
                  checked={currentRoom.settings.allowHints}
                  onCheckedChange={(checked) => {
                    multiplayerService.updateRoomSettings({ allowHints: checked });
                  }}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default MultiplayerPanel;
