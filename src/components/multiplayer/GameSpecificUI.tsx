import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Gamepad2, 
  Trophy, 
  Clock, 
  Zap, 
  Target, 
  Heart, 
  Brain, 
  Microscope,
  Stethoscope,
  Activity,
  Users,
  Star
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface GameSpecificUIProps {
  gameType: string;
  gameState: any;
  players: Array<{
    id: string;
    name: string;
    score: number;
    level: number;
    status: 'active' | 'idle' | 'disconnected';
    avatar?: string;
  }>;
  onGameAction: (action: string, data?: any) => void;
}

const GameSpecificUI: React.FC<GameSpecificUIProps> = ({
  gameType,
  gameState,
  players,
  onGameAction
}) => {
  const [selectedTab, setSelectedTab] = useState('leaderboard');
  const [gameStats, setGameStats] = useState({
    totalTime: 0,
    correctAnswers: 0,
    totalQuestions: 0,
    streak: 0
  });

  // Game-specific configurations
  const gameConfig = useMemo(() => {
    const configs = {
      'clot-quest': {
        icon: Activity,
        color: 'bg-red-500',
        features: ['diagnosis', 'treatment', 'lab-results'],
        metrics: ['accuracy', 'speed', 'clinical-reasoning']
      },
      'diagnosis-detective': {
        icon: Brain,
        color: 'bg-blue-500',
        features: ['case-analysis', 'differential-diagnosis', 'evidence-review'],
        metrics: ['diagnostic-accuracy', 'time-to-diagnosis', 'evidence-utilization']
      },
      'fracture-fury': {
        icon: Target,
        color: 'bg-orange-500',
        features: ['fracture-identification', 'treatment-planning', 'surgical-technique'],
        metrics: ['identification-speed', 'treatment-accuracy', 'surgical-precision']
      },
      'virtual-laboratory': {
        icon: Microscope,
        color: 'bg-green-500',
        features: ['sample-analysis', 'test-interpretation', 'quality-control'],
        metrics: ['analytical-accuracy', 'efficiency', 'quality-score']
      },
      'surgical-training': {
        icon: Stethoscope,
        color: 'bg-purple-500',
        features: ['procedure-execution', 'instrument-handling', 'patient-safety'],
        metrics: ['precision', 'safety-score', 'completion-time']
      }
    };
    return configs[gameType as keyof typeof configs] || configs['clot-quest'];
  }, [gameType]);

  const IconComponent = gameConfig.icon;

  // Calculate leaderboard with rankings
  const leaderboard = useMemo(() => {
    return players
      .sort((a, b) => b.score - a.score)
      .map((player, index) => ({
        ...player,
        rank: index + 1,
        badge: index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : null
      }));
  }, [players]);

  // Game-specific action handlers
  const handleGameAction = useCallback((action: string, data?: any) => {
    onGameAction(action, { ...data, timestamp: Date.now(), gameType });
  }, [onGameAction, gameType]);

  const handleHint = useCallback(() => {
    handleGameAction('request-hint');
  }, [handleGameAction]);

  const handleSkip = useCallback(() => {
    handleGameAction('skip-question');
  }, [handleGameAction]);

  const handlePause = useCallback(() => {
    handleGameAction('pause-game');
  }, [handleGameAction]);

  // Real-time stats update
  useEffect(() => {
    if (gameState) {
      setGameStats({
        totalTime: gameState.totalTime || 0,
        correctAnswers: gameState.correctAnswers || 0,
        totalQuestions: gameState.totalQuestions || 0,
        streak: gameState.streak || 0
      });
    }
  }, [gameState]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 space-y-4"
    >
      {/* Game Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${gameConfig.color}`}>
            <IconComponent className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold capitalize">
              {gameType.replace('-', ' ')}
            </h3>
            <p className="text-sm text-gray-500">
              {players.length} player{players.length !== 1 ? 's' : ''} connected
            </p>
          </div>
        </div>
        <Badge variant="outline" className="flex items-center gap-1">
          <Users className="h-3 w-3" />
          Multiplayer
        </Badge>
      </div>

      {/* Game Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          <TabsTrigger value="stats">Stats</TabsTrigger>
          <TabsTrigger value="actions">Actions</TabsTrigger>
        </TabsList>

        {/* Leaderboard Tab */}
        <TabsContent value="leaderboard" className="space-y-3">
          <div className="space-y-2">
            {leaderboard.map((player) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 text-sm font-bold">
                    {player.rank}
                  </div>
                  <div>
                    <p className="font-medium">{player.name}</p>
                    <p className="text-xs text-gray-500">Level {player.level}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-lg">{player.score}</span>
                  {player.badge && (
                    <div className={`w-4 h-4 rounded-full ${
                      player.badge === 'gold' ? 'bg-yellow-400' :
                      player.badge === 'silver' ? 'bg-gray-400' :
                      'bg-orange-400'
                    }`} />
                  )}
                  <Badge 
                    variant={player.status === 'active' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {player.status}
                  </Badge>
                </div>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        {/* Stats Tab */}
        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {Math.floor(gameStats.totalTime / 60)}:{(gameStats.totalTime % 60).toString().padStart(2, '0')}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Accuracy
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {gameStats.totalQuestions > 0 
                    ? Math.round((gameStats.correctAnswers / gameStats.totalQuestions) * 100)
                    : 0}%
                </p>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Current Streak
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Progress value={Math.min(gameStats.streak * 10, 100)} className="flex-1" />
                <span className="text-sm font-medium">{gameStats.streak}</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Actions Tab */}
        <TabsContent value="actions" className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleHint}
              className="flex items-center gap-2"
            >
              <Star className="h-4 w-4" />
              Hint
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleSkip}
              className="flex items-center gap-2"
            >
              <Clock className="h-4 w-4" />
              Skip
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handlePause}
              className="flex items-center gap-2 col-span-2"
            >
              <Gamepad2 className="h-4 w-4" />
              Pause Game
            </Button>
          </div>
          
          {/* Game-specific features */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Game Features
            </h4>
            <div className="flex flex-wrap gap-1">
              {gameConfig.features.map((feature) => (
                <Badge key={feature} variant="secondary" className="text-xs">
                  {feature.replace('-', ' ')}
                </Badge>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};

export default GameSpecificUI;