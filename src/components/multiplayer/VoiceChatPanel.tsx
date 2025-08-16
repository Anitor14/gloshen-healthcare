import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Mic, MicOff, Volume2, VolumeX, Settings, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { VoiceChatService } from '../../services/multiplayerService';

interface VoiceChatPanelProps {
  isVoiceChatEnabled: boolean;
  onToggleVoiceChat: () => void;
  participants: Array<{
    id: string;
    name: string;
    isSpeaking: boolean;
    isMuted: boolean;
  }>;
}

const VoiceChatPanel: React.FC<VoiceChatPanelProps> = ({
  isVoiceChatEnabled,
  onToggleVoiceChat,
  participants
}) => {
  const [micVolume, setMicVolume] = useState([75]);
  const [speakerVolume, setSpeakerVolume] = useState([80]);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [audioSettings, setAudioSettings] = useState({
    noiseSuppression: true,
    echoCancellation: true,
    autoGainControl: true
  });

  const handleMicVolumeChange = useCallback((value: number[]) => {
    setMicVolume(value);
    VoiceChatService.setMicrophoneVolume(value[0] / 100);
  }, []);

  const handleSpeakerVolumeChange = useCallback((value: number[]) => {
    setSpeakerVolume(value);
    VoiceChatService.setSpeakerVolume(value[0] / 100);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(!isMuted);
    VoiceChatService.toggleMute();
  }, [isMuted]);

  const toggleDeafen = useCallback(() => {
    setIsDeafened(!isDeafened);
    VoiceChatService.toggleDeafen();
  }, [isDeafened]);

  const updateAudioSetting = useCallback((setting: string, value: boolean) => {
    setAudioSettings(prev => ({ ...prev, [setting]: value }));
    VoiceChatService.updateAudioConstraints({ [setting]: value });
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Users className="h-5 w-5" />
          Voice Chat
        </h3>
        <Badge variant={isVoiceChatEnabled ? "default" : "secondary"}>
          {isVoiceChatEnabled ? "Connected" : "Disconnected"}
        </Badge>
      </div>

      {/* Voice Chat Controls */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Button
            variant={isMuted ? "destructive" : "outline"}
            size="sm"
            onClick={toggleMute}
            className="flex-1"
          >
            {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {isMuted ? "Unmute" : "Mute"}
          </Button>
          <Button
            variant={isDeafened ? "destructive" : "outline"}
            size="sm"
            onClick={toggleDeafen}
            className="flex-1"
          >
            {isDeafened ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {isDeafened ? "Undeafen" : "Deafen"}
          </Button>
        </div>

        {/* Volume Controls */}
        <div className="space-y-3">
          <div>
            <Label className="text-sm font-medium">Microphone Volume</Label>
            <Slider
              value={micVolume}
              onValueChange={handleMicVolumeChange}
              max={100}
              step={1}
              className="mt-2"
            />
            <span className="text-xs text-gray-500">{micVolume[0]}%</span>
          </div>
          <div>
            <Label className="text-sm font-medium">Speaker Volume</Label>
            <Slider
              value={speakerVolume}
              onValueChange={handleSpeakerVolumeChange}
              max={100}
              step={1}
              className="mt-2"
            />
            <span className="text-xs text-gray-500">{speakerVolume[0]}%</span>
          </div>
        </div>

        {/* Audio Settings */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Audio Enhancement</Label>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="noise-suppression" className="text-sm">Noise Suppression</Label>
              <Switch
                id="noise-suppression"
                checked={audioSettings.noiseSuppression}
                onCheckedChange={(checked) => updateAudioSetting('noiseSuppression', checked)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="echo-cancellation" className="text-sm">Echo Cancellation</Label>
              <Switch
                id="echo-cancellation"
                checked={audioSettings.echoCancellation}
                onCheckedChange={(checked) => updateAudioSetting('echoCancellation', checked)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="auto-gain" className="text-sm">Auto Gain Control</Label>
              <Switch
                id="auto-gain"
                checked={audioSettings.autoGainControl}
                onCheckedChange={(checked) => updateAudioSetting('autoGainControl', checked)}
              />
            </div>
          </div>
        </div>

        {/* Participants List */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Participants ({participants.length})</Label>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {participants.map((participant) => (
              <div
                key={participant.id}
                className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded"
              >
                <span className="text-sm font-medium">{participant.name}</span>
                <div className="flex items-center gap-1">
                  {participant.isSpeaking && (
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  )}
                  {participant.isMuted && (
                    <MicOff className="h-3 w-3 text-red-500" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default VoiceChatPanel;