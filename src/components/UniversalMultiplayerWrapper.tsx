import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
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
  MoreHorizontal,
  X,
  Gamepad2,
  Zap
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
import { toast } from 'sonner';
import useMultiplayer, { MultiplayerHookOptions } from '../hooks/useMultiplayer';
import { VoiceChatService } from '../services/multiplayerService';

// Dynamic imports for game-specific components
const VoiceChatPanel = lazy(() => import('./multiplayer/VoiceChatPanel'));
const GameSpecificUI = lazy(() => import('./multiplayer/GameSpecificUI'));
const MultiplayerAnalytics = lazy(() => import('./multiplayer/MultiplayerAnalytics'));
const AdvancedRoomSettings = lazy(() => import('./multiplayer/AdvancedRoomSettings'));

// Loading component for dynamic imports
const ComponentLoader = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center justify-center p-4">
    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
    <span className="ml-2 text-sm text-gray-500">Loading...</span>
  </div>
);

interface UniversalMultiplayerWrapperProps {
  gameTitle: string;
  gameType: string;
  gameId: string;
  children: React.ReactNode;
  onGameStateChange?: (state: any) => void;
  onPlayerAction?: (action: any) => void;
  multiplayerOptions?: Partial<MultiplayerHookOptions>;
  showMultiplayerButton?: boolean;
  className?: string;
}

export const UniversalMultiplayerWrapper: React.FC<UniversalMultiplayerWrapperProps> = ({
  gameTitle,
  gameType,
  gameId,
  children,
  onGameStateChange,
  onPlayerAction,
  multiplayerOptions = {},
  showMultiplayerButton = true,
  className = ''
}) => {
  const [isMultiplayerPanelVisible, setIsMultiplayerPanelVisible] = useState(false);
  const [voiceChatService] = useState(() => {
    try {
      return new VoiceChatService();
    } catch (error) {
      console.warn('VoiceChatService initialization failed:', error);
      return null;
    }
  });
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [showRoomSettings, setShowRoomSettings] = useState(false);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [activeTab, setActiveTab] = useState<'rooms' | 'players' | 'chat'>('rooms');

  const { state, actions, isHost, isInRoom, playerCount, maxPlayers } = useMultiplayer({
    gameType,
    gameId,
    enableVoiceChat: true,
    enableTextChat: true,
    maxPlayers: 8,
    onGameStateChange,
    onPlayerAction,
    ...multiplayerOptions
  });

  // Initialize voice chat when component mounts
  useEffect(() => {
    if (voiceChatService) {
      try {
        voiceChatService.initialize();
      } catch (error) {
        console.warn('VoiceChat initialization failed:', error);
      }
    }
    return () => {
      if (voiceChatService) {
        try {
          voiceChatService.cleanup?.();
        } catch (error) {
          console.warn('VoiceChat cleanup failed:', error);
        }
      }
    };
  }, [voiceChatService]);

  // Handle game state changes
  useEffect(() => {
    if (state.currentRoom && onGameStateChange) {
      onGameStateChange({
        type: 'multiplayer_state_update',
        room: state.currentRoom,
        players: state.players,
        isHost,
        playerCount
      });
    }
  }, [state.currentRoom, state.players, isHost, playerCount, onGameStateChange]);

  const handleCreateRoom = useCallback(async () => {
    if (!newRoomName.trim()) {
      toast.error('Please enter a room name');
      return;
    }

    const room = await actions.createRoom(newRoomName, {
      gameTitle,
      allowObservers: true,
      showScores: true,
      allowHints: true
    });

    if (room) {
      toast.success(`Room "${newRoomName}" created successfully!`);
      setNewRoomName('');
      setShowCreateRoom(false);
      setActiveTab('players');
    }
  }, [actions, newRoomName, gameTitle]);

  const handleJoinRoom = useCallback(async (roomId: string) => {
    const success = await actions.joinRoom(roomId);
    if (success) {
      toast.success('Joined room successfully!');
      setActiveTab('players');
    }
  }, [actions]);

  const handleLeaveRoom = useCallback(async () => {
    const success = await actions.leaveRoom();
    if (success) {
      toast.success('Left room successfully');
      setActiveTab('rooms');
    }
  }, [actions]);

  const handleSendMessage = useCallback(() => {
    if (!chatInput.trim()) return;
    actions.sendChatMessage(chatInput);
    setChatInput('');
  }, [actions, chatInput]);

  const handleVoiceToggle = useCallback(() => {
    if (!voiceChatService) {
      toast.error('Voice chat not available');
      return;
    }
    try {
      const newMuted = voiceChatService.toggleMute();
      setIsMuted(newMuted);
      toast.success(newMuted ? 'Microphone muted' : 'Microphone unmuted');
    } catch (error) {
      console.warn('Voice toggle failed:', error);
      toast.error('Voice chat error');
    }
  }, [voiceChatService]);

  const handleDeafenToggle = useCallback(() => {
    if (!voiceChatService) {
      toast.error('Voice chat not available');
      return;
    }
    try {
      const newDeafened = voiceChatService.toggleDeafen();
      setIsDeafened(newDeafened);
      toast.success(newDeafened ? 'Audio deafened' : 'Audio enabled');
    } catch (error) {
      console.warn('Deafen toggle failed:', error);
      toast.error('Voice chat error');
    }
  }, [voiceChatService]);

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'host':
        return <Crown className="w-3 h-3 text-yellow-500" />;
      case 'instructor':
        return <Trophy className="w-3 h-3 text-blue-500" />;
      default:
        return null;
    }
  };

  const getRoleBadgeColor = (role: string) => {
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

  const getUserTypeIcon = (userType: string) => {
    switch (userType) {
      case 'PROFESSIONAL':
        return '👨‍⚕️';
      case 'STUDENT':
        return '👨‍🎓';
      case 'CLIENT':
        return '👤';
      default:
        return '🎮';
    }
  };

  return (
    <div className={`relative ${className}`}>
      {/* Main Game Content */}
      <div className={isMultiplayerPanelVisible ? 'pr-96' : ''}>
        {children}
      </div>

      {/* Multiplayer Button */}
      {showMultiplayerButton && (
        <motion.button
          onClick={() => setIsMultiplayerPanelVisible(!isMultiplayerPanelVisible)}
          className={`fixed top-24 right-6 z-40 p-3 rounded-full shadow-lg transition-all duration-300 ${
            isInRoom 
              ? 'bg-gradient-to-r from-green-500 to-emerald-600' 
              : 'bg-gradient-to-r from-blue-500 to-purple-600'
          } text-white hover:scale-110`}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="relative">
            <Users className="w-6 h-6" />
            {isInRoom && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse" />
            )}
            {playerCount > 1 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {playerCount}
              </span>
            )}
          </div>
        </motion.button>
      )}

      {/* Multiplayer Panel */}
      <AnimatePresence>
        {isMultiplayerPanelVisible && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-96 bg-white dark:bg-gray-900 shadow-2xl z-50 border-l border-gray-200 dark:border-gray-700"
          >
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-blue-500 to-purple-600 text-white">
                <div className="flex items-center space-x-2">
                  <Gamepad2 className="w-5 h-5" />
                  <div>
                    <h2 className="font-semibold">Multiplayer</h2>
                    <p className="text-xs opacity-90">{gameTitle}</p>
                  </div>
                  {state.isConnected ? (
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Connected
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-red-100 text-red-800">
                      {state.isLoading ? 'Connecting...' : 'Offline'}
                    </Badge>
                  )}
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setIsMultiplayerPanelVisible(false)} 
                  className="text-white hover:bg-white/20"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* Error Display */}
              {state.error && (
                <div className="p-4 bg-red-50 border-b border-red-200 text-red-700">
                  <p className="text-sm">{state.error}</p>
                </div>
              )}

              {/* Tab Navigation */}
              <div className="flex border-b border-gray-200 dark:border-gray-700">
                {['rooms', 'players', 'chat'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as any)}
                    className={`flex-1 py-2 px-4 text-sm font-medium capitalize transition-colors ${
                      activeTab === tab
                        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                  >
                    {tab}
                    {tab === 'chat' && state.chatMessages.length > 0 && (
                      <Badge variant="secondary" className="ml-2 bg-red-100 text-red-800">
                        {state.chatMessages.length}
                      </Badge>
                    )}
                    {tab === 'players' && isInRoom && (
                      <Badge variant="secondary" className="ml-2 bg-green-100 text-green-800">
                        {playerCount}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>

              {/* Content */}
              <div className="flex-1 overflow-hidden">
                {activeTab === 'rooms' && (
                  <div className="p-4 space-y-4">
                    {state.currentRoom ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold dark:text-white">{state.currentRoom.name}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {playerCount}/{maxPlayers} players
                            </p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              {isHost && (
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
                        {state.currentRoom.settings?.enableVoiceChat && (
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

                        {/* Room Stats */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                            <div className="text-lg font-bold text-blue-600">{gameType}</div>
                            <div className="text-xs text-gray-500">Game Type</div>
                          </div>
                          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                            <div className="text-lg font-bold text-green-600">{playerCount}</div>
                            <div className="text-xs text-gray-500">Active Players</div>
                          </div>
                        </div>

                        {/* Dynamic Voice Chat Panel */}
                        <Suspense fallback={<ComponentLoader />}>
                          <VoiceChatPanel
                            isVoiceChatEnabled={state.currentRoom.settings?.enableVoiceChat ?? true}
                            onToggleVoiceChat={() => {}}
                            participants={state.players.map(p => ({
                              id: p.id,
                              name: p.name,
                              isSpeaking: false,
                              isMuted: false
                            }))}
                          />
                        </Suspense>

                        {/* Dynamic Game Specific UI */}
                        <Suspense fallback={<ComponentLoader />}>
                          <GameSpecificUI
                            gameType={gameType.toLowerCase().replace(/\s+/g, '-')}
                            gameState={{
                              totalTime: 0,
                              correctAnswers: 0,
                              totalQuestions: 0,
                              streak: 0
                            }}
                            players={state.players}
                            onGameAction={(action, data) => {
                              console.log('Game action:', action, data);
                            }}
                          />
                        </Suspense>

                        {/* Dynamic Multiplayer Analytics */}
                        <Suspense fallback={<ComponentLoader />}>
                          <MultiplayerAnalytics
                            gameId={gameId}
                            roomId={state.currentRoom.id}
                            players={state.players.map(p => ({
                              id: p.id,
                              name: p.name,
                              score: p.score || 0,
                              joinTime: Date.now(),
                              actions: []
                            }))}
                            gameMetrics={{
                              totalRounds: 0,
                              averageRoundTime: 0,
                              totalPlayers: playerCount,
                              completionRate: 0
                            }}
                          />
                        </Suspense>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold dark:text-white">Available Rooms</h3>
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
                                  Create a multiplayer room for {gameTitle}.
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
                                <Button onClick={handleCreateRoom} className="w-full" disabled={state.isLoading}>
                                  {state.isLoading ? 'Creating...' : 'Create Room'}
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>

                        <ScrollArea className="h-64">
                          <div className="space-y-2">
                            {state.availableRooms.length === 0 ? (
                              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                                <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                <p>No rooms available</p>
                                <p className="text-sm">Create the first room!</p>
                              </div>
                            ) : (
                              state.availableRooms.map((room) => (
                                <div
                                  key={room.id}
                                  className="p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                                  onClick={() => handleJoinRoom(room.id)}
                                >
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <h4 className="font-medium dark:text-white">{room.name}</h4>
                                      <p className="text-sm text-gray-500 dark:text-gray-400">
                                        {room.participants.length}/{room.maxPlayers} players
                                      </p>
                                    </div>
                                    <div className="flex items-center space-x-1">
                                      {room.settings?.enableVoiceChat && <Mic className="w-3 h-3 text-gray-400" />}
                                      {room.settings?.enableTextChat && <MessageCircle className="w-3 h-3 text-gray-400" />}
                                      <Zap className="w-3 h-3 text-yellow-500" />
                                    </div>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </ScrollArea>

                        <Button onClick={actions.refreshRooms} variant="outline" className="w-full" disabled={state.isLoading}>
                          {state.isLoading ? 'Loading...' : 'Refresh Rooms'}
                        </Button>

                        {/* Dynamic Advanced Room Settings */}
                        <Suspense fallback={<ComponentLoader />}>
                          <AdvancedRoomSettings
                            roomId={state.currentRoom?.id || ''}
                            currentSettings={{
                              maxPlayers: maxPlayers,
                              isPrivate: false,
                              allowSpectators: true,
                              timeLimit: 30,
                              difficulty: 'medium',
                              allowVoiceChat: true,
                              requireApproval: false
                            }}
                            onSettingsUpdate={(settings) => {
                              console.log('Settings updated:', settings);
                            }}
                            isHost={isHost}
                          />
                        </Suspense>
                      </div>
                    )}
                  </div>
                )

                {activeTab === 'players' && state.currentRoom && (
                  <div className="p-4">
                    <h3 className="font-semibold mb-4 dark:text-white">
                      Players ({playerCount}/{maxPlayers})
                    </h3>
                    <ScrollArea className="h-80">
                      <div className="space-y-2">
                        {state.players.map((player) => (
                          <div key={player.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={player.avatar} />
                              <AvatarFallback>
                                {getUserTypeIcon((player as any).userType || 'guest')}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <p className="font-medium truncate dark:text-white">{player.name}</p>
                                {getRoleIcon(player.role)}
                              </div>
                              <div className="flex items-center space-x-2">
                                <Badge variant="secondary" className={getRoleBadgeColor(player.role)}>
                                  {player.role}
                                </Badge>
                                <span className="text-xs text-gray-500">Level {player.level || 1}</span>
                                <span className="text-xs text-gray-500">{(player as any).userType || 'Guest'}</span>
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

                {activeTab === 'chat' && state.currentRoom && (
                  <div className="flex flex-col h-full">
                    <ScrollArea className="flex-1 p-4">
                      <div className="space-y-3">
                        {state.chatMessages.length === 0 ? (
                          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                            <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                            <p>No messages yet</p>
                            <p className="text-sm">Start the conversation!</p>
                          </div>
                        ) : (
                          state.chatMessages.map((message) => (
                            <div key={message.id} className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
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
                              <p className="text-sm dark:text-gray-300">{message.content}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                    <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                      <div className="flex space-x-2">
                        <Input
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder="Type a message..."
                          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                          className="flex-1"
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
                    Configure the multiplayer room settings for {gameTitle}.
                  </DialogDescription>
                </DialogHeader>
                {state.currentRoom && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="allowObservers">Allow Observers</Label>
                      <Switch
                        id="allowObservers"
                        checked={state.currentRoom.settings?.allowObservers}
                        onCheckedChange={(checked) => {
                          // Handle room settings update
                          toast.success(checked ? 'Observers allowed' : 'Observers disabled');
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="enableVoiceChat">Voice Chat</Label>
                      <Switch
                        id="enableVoiceChat"
                        checked={state.currentRoom.settings?.enableVoiceChat}
                        onCheckedChange={(checked) => {
                          toast.success(checked ? 'Voice chat enabled' : 'Voice chat disabled');
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="showScores">Show Scores</Label>
                      <Switch
                        id="showScores"
                        checked={state.currentRoom.settings?.showScores}
                        onCheckedChange={(checked) => {
                          toast.success(checked ? 'Scores visible' : 'Scores hidden');
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="allowHints">Allow Hints</Label>
                      <Switch
                        id="allowHints"
                        checked={state.currentRoom.settings?.allowHints}
                        onCheckedChange={(checked) => {
                          toast.success(checked ? 'Hints allowed' : 'Hints disabled');
                        }}
                      />
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UniversalMultiplayerWrapper;
