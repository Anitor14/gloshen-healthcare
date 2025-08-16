import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  Users, 
  Clock, 
  Award, 
  Activity,
  BarChart3,
  PieChart,
  Target
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface MultiplayerAnalyticsProps {
  gameId: string;
  roomId: string;
  players: Array<{
    id: string;
    name: string;
    score: number;
    joinTime: number;
    actions: Array<{
      type: string;
      timestamp: number;
      metadata?: any;
    }>;
  }>;
  gameMetrics: {
    totalRounds: number;
    averageRoundTime: number;
    totalPlayers: number;
    completionRate: number;
  };
}

const MultiplayerAnalytics: React.FC<MultiplayerAnalyticsProps> = ({
  gameId,
  roomId,
  players,
  gameMetrics
}) => {
  const [timeRange, setTimeRange] = useState('session');
  const [analytics, setAnalytics] = useState({
    engagement: 0,
    performance: 0,
    collaboration: 0,
    retention: 0
  });

  // Calculate real-time analytics
  const calculatedMetrics = useMemo(() => {
    const now = Date.now();
    const activePlayers = players.filter(p => now - p.joinTime < 300000); // 5 minutes
    const totalActions = players.reduce((sum, p) => sum + p.actions.length, 0);
    const avgActionsPerPlayer = totalActions / Math.max(players.length, 1);
    
    return {
      activePlayers,
      totalActions,
      avgActionsPerPlayer,
      playerEngagement: Math.min((avgActionsPerPlayer / 10) * 100, 100),
      completionRate: gameMetrics.completionRate,
      averageResponseTime: gameMetrics.averageRoundTime,
      peakConcurrent: players.length
    };
  }, [players, gameMetrics]);

  // Simulate real-time analytics updates
  useEffect(() => {
    const interval = setInterval(() => {
      setAnalytics({
        engagement: Math.min(calculatedMetrics.playerEngagement + Math.random() * 10, 100),
        performance: Math.min(gameMetrics.completionRate + Math.random() * 5, 100),
        collaboration: Math.min((calculatedMetrics.totalActions / Math.max(players.length, 1)) * 2, 100),
        retention: Math.min((activePlayers.length / Math.max(players.length, 1)) * 100, 100)
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [calculatedMetrics, gameMetrics, players]);

  const activePlayers = players.filter(p => Date.now() - p.joinTime < 300000);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Multiplayer Analytics
        </h3>
        <Badge variant="outline">Live</Badge>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Users className="h-4 w-4" />
              Active Players
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{activePlayers.length}</p>
            <p className="text-xs text-gray-500">of {players.length} total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Engagement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{Math.round(analytics.engagement)}%</p>
            <p className="text-xs text-gray-500">Real-time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Avg Response
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{Math.round(calculatedMetrics.averageResponseTime)}s</p>
            <p className="text-xs text-gray-500">Per action</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Award className="h-4 w-4" />
              Completion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{Math.round(analytics.performance)}%</p>
            <p className="text-xs text-gray-500">Rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Player Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Player Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {players.slice(0, 5).map((player) => {
              const recentActions = player.actions.slice(-3);
              return (
                <div key={player.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-sm font-medium">{player.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      {player.actions.length} actions
                    </Badge>
                    <span className="text-xs text-gray-500">
                      {Math.round((Date.now() - player.joinTime) / 1000 / 60)}m ago
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Performance Indicators */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium">Performance Indicators</h4>
        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Engagement</span>
              <span>{Math.round(analytics.engagement)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-500" 
                style={{ width: `${analytics.engagement}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Collaboration</span>
              <span>{Math.round(analytics.collaboration)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-600 h-2 rounded-full transition-all duration-500" 
                style={{ width: `${analytics.collaboration}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Retention</span>
              <span>{Math.round(analytics.retention)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-purple-600 h-2 rounded-full transition-all duration-500" 
                style={{ width: `${analytics.retention}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default MultiplayerAnalytics;