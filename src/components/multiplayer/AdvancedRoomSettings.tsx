import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  Settings, 
  Lock, 
  Users, 
  Clock, 
  Shield,
  Eye,
  EyeOff,
  Copy,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface AdvancedRoomSettingsProps {
  roomId: string;
  currentSettings: {
    maxPlayers: number;
    isPrivate: boolean;
    password?: string;
    allowSpectators: boolean;
    timeLimit: number;
    difficulty: 'easy' | 'medium' | 'hard';
    allowVoiceChat: boolean;
    requireApproval: boolean;
  };
  onSettingsUpdate: (settings: any) => void;
  isHost: boolean;
}

const AdvancedRoomSettings: React.FC<AdvancedRoomSettingsProps> = ({
  roomId,
  currentSettings,
  onSettingsUpdate,
  isHost
}) => {
  const [settings, setSettings] = useState(currentSettings);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSettingChange = useCallback((key: string, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    onSettingsUpdate(newSettings);
  }, [settings, onSettingsUpdate]);

  const handleCopyRoomId = useCallback(() => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    toast.success('Room ID copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  }, [roomId]);

  const generatePassword = useCallback(() => {
    const password = Math.random().toString(36).substring(2, 10).toUpperCase();
    handleSettingChange('password', password);
  }, [handleSettingChange]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Room Settings
        </h3>
        <Badge variant={isHost ? "default" : "secondary"}>
          {isHost ? "Host" : "Guest"}
        </Badge>
      </div>

      {/* Room Info */}
      <div className="space-y-3">
        <div>
          <Label className="text-sm font-medium">Room ID</Label>
          <div className="flex gap-2 mt-1">
            <Input 
              value={roomId} 
              readOnly 
              className="bg-gray-50 dark:bg-gray-700 text-sm"
            />
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleCopyRoomId}
              className="flex items-center gap-1"
            >
              {copied ? (
                <Check className="h-3 w-3" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        </div>
      </div>

      {/* Privacy Settings */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium">Privacy</h4>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            <Label htmlFor="private-room" className="text-sm">Private Room</Label>
          </div>
          <Switch
            id="private-room"
            checked={settings.isPrivate}
            onCheckedChange={(checked) => handleSettingChange('isPrivate', checked)}
            disabled={!isHost}
          />
        </div>

        {settings.isPrivate && (
          <div className="space-y-2 pl-6">
            <Label className="text-sm">Room Password</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={settings.password || ''}
                  onChange={(e) => handleSettingChange('password', e.target.value)}
                  placeholder="Enter password"
                  className="text-sm"
                  disabled={!isHost}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 p-0"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-3 w-3" />
                  ) : (
                    <Eye className="h-3 w-3" />
                  )}
                </Button>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={generatePassword}
                disabled={!isHost}
              >
                Generate
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            <Label htmlFor="allow-spectators" className="text-sm">Allow Spectators</Label>
          </div>
          <Switch
            id="allow-spectators"
            checked={settings.allowSpectators}
            onCheckedChange={(checked) => handleSettingChange('allowSpectators', checked)}
            disabled={!isHost}
          />
        </div>
      </div>

      {/* Player Settings */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium">Players</h4>
        
        <div>
          <Label className="text-sm">Max Players: {settings.maxPlayers}</Label>
          <Slider
            value={[settings.maxPlayers]}
            onValueChange={([value]) => handleSettingChange('maxPlayers', value)}
            min={2}
            max={10}
            step={1}
            disabled={!isHost}
            className="mt-2"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <Label htmlFor="require-approval" className="text-sm">Require Approval</Label>
          </div>
          <Switch
            id="require-approval"
            checked={settings.requireApproval}
            onCheckedChange={(checked) => handleSettingChange('requireApproval', checked)}
            disabled={!isHost}
          />
        </div>
      </div>

      {/* Game Settings */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium">Game Options</h4>
        
        <div>
          <Label className="text-sm">Difficulty</Label>
          <Select
            value={settings.difficulty}
            onValueChange={(value: 'easy' | 'medium' | 'hard') => handleSettingChange('difficulty', value)}
            disabled={!isHost}
          >
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="easy">Easy</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="text-sm">Time Limit: {settings.timeLimit} minutes</Label>
          <Slider
            value={[settings.timeLimit]}
            onValueChange={([value]) => handleSettingChange('timeLimit', value)}
            min={5}
            max={60}
            step={5}
            disabled={!isHost}
            className="mt-2"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            <Label htmlFor="voice-chat" className="text-sm">Voice Chat</Label>
          </div>
          <Switch
            id="voice-chat"
            checked={settings.allowVoiceChat}
            onCheckedChange={(checked) => handleSettingChange('allowVoiceChat', checked)}
            disabled={!isHost}
          />
        </div>
      </div>

      {!isHost && (
        <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Only the host can modify room settings.
          </p>
        </div>
      )}
    </motion.div>
  );
};

export default AdvancedRoomSettings;