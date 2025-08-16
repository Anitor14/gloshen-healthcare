import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

interface VirtualScrollListProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  overscan?: number;
  className?: string;
  onScroll?: (scrollTop: number) => void;
  onItemClick?: (item: T, index: number) => void;
  emptyState?: React.ReactNode;
  loadingState?: React.ReactNode;
  isLoading?: boolean;
}

interface ScrollMetrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

const VirtualScrollList = <T,>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  overscan = 5,
  className = '',
  onScroll,
  onItemClick,
  emptyState,
  loadingState,
  isLoading = false
}: VirtualScrollListProps<T>) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollMetrics, setScrollMetrics] = useState<ScrollMetrics>({
    scrollTop: 0,
    scrollHeight: items.length * itemHeight,
    clientHeight: containerHeight
  });

  // Calculate visible range
  const visibleRange = useMemo(() => {
    const { scrollTop, clientHeight } = scrollMetrics;
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      items.length,
      Math.ceil((scrollTop + clientHeight) / itemHeight) + overscan
    );
    
    return { startIndex, endIndex };
  }, [scrollMetrics, itemHeight, items.length, overscan]);

  // Visible items
  const visibleItems = useMemo(() => {
    const { startIndex, endIndex } = visibleRange;
    return items.slice(startIndex, endIndex);
  }, [items, visibleRange]);

  // Offset for the container
  const offsetTop = useMemo(() => {
    return visibleRange.startIndex * itemHeight;
  }, [visibleRange.startIndex, itemHeight]);

  // Handle scroll events
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    setScrollMetrics({ scrollTop, scrollHeight, clientHeight });
    onScroll?.(scrollTop);
  }, [onScroll]);

  // Handle item click
  const handleItemClick = useCallback((item: T, index: number) => {
    onItemClick?.(item, visibleRange.startIndex + index);
  }, [onItemClick, visibleRange.startIndex]);

  // Update scroll height when items change
  useEffect(() => {
    setScrollMetrics(prev => ({
      ...prev,
      scrollHeight: items.length * itemHeight
    }));
  }, [items.length, itemHeight]);

  // Scroll to specific item
  const scrollToItem = useCallback((index: number) => {
    if (containerRef.current) {
      const scrollTop = index * itemHeight;
      containerRef.current.scrollTop = scrollTop;
    }
  }, [itemHeight]);

  // Scroll to top
  const scrollToTop = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, []);

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, []);

  if (isLoading) {
    return (
      <div 
        className={`virtual-scroll-container ${className}`}
        style={{ height: containerHeight, overflow: 'hidden' }}
      >
        {loadingState || (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        )}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div 
        className={`virtual-scroll-container ${className}`}
        style={{ height: containerHeight, overflow: 'hidden' }}
      >
        {emptyState || (
          <div className="flex items-center justify-center h-full text-gray-500">
            No items to display
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`virtual-scroll-container ${className}`}
      style={{ height: containerHeight, overflow: 'auto' }}
      onScroll={handleScroll}
    >
      <div
        className="virtual-scroll-spacer"
        style={{ height: scrollMetrics.scrollHeight }}
      >
        <div
          className="virtual-scroll-content"
          style={{ transform: `translateY(${offsetTop}px)` }}
        >
          {visibleItems.map((item, index) => (
            <div
              key={visibleRange.startIndex + index}
              className="virtual-scroll-item"
              style={{ height: itemHeight }}
              onClick={() => handleItemClick(item, index)}
            >
              {renderItem(item, visibleRange.startIndex + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Hook for managing virtual scroll state
export const useVirtualScroll = <T,>(
  items: T[],
  options: {
    itemHeight: number;
    containerHeight: number;
    overscan?: number;
  }
) => {
  const [scrollTop, setScrollTop] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  // Filter items based on search query
  const filteredItems = useMemo(() => {
    if (!searchQuery) return items;
    
    return items.filter(item => {
      const searchableText = JSON.stringify(item).toLowerCase();
      return searchableText.includes(searchQuery.toLowerCase());
    });
  }, [items, searchQuery]);

  // Calculate visible range
  const visibleRange = useMemo(() => {
    const { itemHeight, containerHeight, overscan = 5 } = options;
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      filteredItems.length,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    );
    
    return { startIndex, endIndex };
  }, [scrollTop, filteredItems.length, options]);

  // Visible items
  const visibleItems = useMemo(() => {
    const { startIndex, endIndex } = visibleRange;
    return filteredItems.slice(startIndex, endIndex);
  }, [filteredItems, visibleRange]);

  // Offset calculation
  const offsetTop = useMemo(() => {
    return visibleRange.startIndex * options.itemHeight;
  }, [visibleRange.startIndex, options.itemHeight]);

  // Total height
  const totalHeight = useMemo(() => {
    return filteredItems.length * options.itemHeight;
  }, [filteredItems.length, options.itemHeight]);

  return {
    items: visibleItems,
    offsetTop,
    totalHeight,
    scrollTop,
    setScrollTop,
    searchQuery,
    setSearchQuery,
    filteredItems,
    visibleRange
  };
};

// Specialized leaderboard component
export const LeaderboardVirtualScroll = <T extends { id: string | number; score: number; rank?: number }>({
  players,
  containerHeight = 400,
  itemHeight = 60,
  onPlayerClick,
  currentUserId
}: {
  players: T[];
  containerHeight?: number;
  itemHeight?: number;
  onPlayerClick?: (player: T) => void;
  currentUserId?: string | number;
}) => {
  const sortedPlayers = useMemo(() => 
    [...players].sort((a, b) => (b.score || 0) - (a.score || 0)),
    [players]
  );

  const renderPlayer = useCallback((player: T, index: number) => {
    const rank = index + 1;
    const isCurrentUser = player.id === currentUserId;

    return (
      <div 
        className={`flex items-center justify-between p-4 border-b ${
          isCurrentUser ? 'bg-blue-50 border-blue-200' : 'border-gray-200'
        } hover:bg-gray-50 transition-colors`}
      >
        <div className="flex items-center space-x-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
            rank <= 3 ? 'bg-yellow-400 text-yellow-900' : 'bg-gray-200 text-gray-700'
          }`}>
            {rank}
          </div>
          <div>
            <div className="font-medium text-gray-900">{player.id}</div>
            {isCurrentUser && <div className="text-xs text-blue-600">You</div>}
          </div>
        </div>
        <div className="text-lg font-semibold text-gray-900">
          {player.score.toLocaleString()}
        </div>
      </div>
    );
  }, [currentUserId]);

  return (
    <VirtualScrollList
      items={sortedPlayers}
      itemHeight={itemHeight}
      containerHeight={containerHeight}
      renderItem={renderPlayer}
      onItemClick={onPlayerClick ? (player) => onPlayerClick(player) : undefined}
      className="border rounded-lg"
    />
  );
};

// Game list virtual scroll
export const GameListVirtualScroll = <T extends { id: string; title: string; description: string; players: number; thumbnail?: string }>({
  games,
  containerHeight = 500,
  itemHeight = 120,
  onGameClick
}: {
  games: T[];
  containerHeight?: number;
  itemHeight?: number;
  onGameClick?: (game: T) => void;
}) => {
  const renderGame = useCallback((game: T) => (
    <div className="p-4 border-b border-gray-200 hover:bg-gray-50 transition-colors">
      <div className="flex space-x-4">
        {game.thumbnail && (
          <img 
            src={game.thumbnail} 
            alt={game.title}
            className="w-16 h-16 rounded-lg object-cover"
          />
        )}
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900">{game.title}</h3>
          <p className="text-sm text-gray-600 mt-1">{game.description}</p>
          <p className="text-xs text-gray-500 mt-2">
            {game.players.toLocaleString()} players
          </p>
        </div>
      </div>
    </div>
  ), []);

  return (
    <VirtualScrollList
      items={games}
      itemHeight={itemHeight}
      containerHeight={containerHeight}
      renderItem={renderGame}
      onItemClick={onGameClick ? (game) => onGameClick(game) : undefined}
      className="border rounded-lg"
    />
  );
};

export default VirtualScrollList;