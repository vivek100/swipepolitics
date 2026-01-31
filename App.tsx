import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Settings, BarChart3, RotateCcw } from 'lucide-react';
import MockApi from './services/mockApi';
import { Video, FeedResponse, UserSettings } from './types';
import { SwipeableVideo } from './components/SwipeableVideo';
import { SettingsSheet } from './components/SettingsSheet';
import { CommentsSheet } from './components/CommentsSheet';
import { AnalyticsModal } from './components/AnalyticsModal';
import { Button, SkeletonCard } from './components/ui';

const App: React.FC = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null);
  
  // Ref for the active card to trigger animations from keyboard events
  const activeCardRef = useRef<{ swipe: (dir: 'left' | 'right') => Promise<void> }>(null);

  // UI State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  // Initialize
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    const sid = MockApi.getSessionId();
    const settings = await MockApi.getSettings(sid);
    setUserSettings(settings);
    
    // Reset feed
    const feed = await MockApi.getFeed({ cursor: 0, limit: 3 });
    setVideos(feed.items);
    setHasMore(feed.nextCursor !== null);
    setCursor(feed.nextCursor || 0);
    setActiveVideoId(feed.items[0]?.id || null);
    setLoading(false);
  };

  const loadMore = async () => {
    if (!hasMore) return;
    // Don't set global loading, just append
    const feed = await MockApi.getFeed({ cursor: cursor, limit: 3 });
    setVideos(prev => [...prev, ...feed.items]);
    setHasMore(feed.nextCursor !== null);
    setCursor(feed.nextCursor || cursor);
  };

  const handleSwipe = useCallback(async (direction: 'left' | 'right') => {
    if (!activeVideoId) return;

    // 1. Persist Vote (Mock API call)
    const currentVideoId = activeVideoId;
    const sid = MockApi.getSessionId();
    // We fire and forget the vote so the UI feels snappy, 
    // or we could await it if we wanted strict consistency.
    MockApi.vote(currentVideoId, direction === 'right' ? 'like' : 'dislike', sid);

    // 2. Logic to determine next video
    const currentIndex = videos.findIndex(v => v.id === currentVideoId);
    const nextVideo = videos[currentIndex + 1];

    if (nextVideo) {
      setActiveVideoId(nextVideo.id);
    } else {
      setActiveVideoId(null); // End of loaded feed
    }

    // 3. Trigger Load More if near end
    if (currentIndex >= videos.length - 2) {
      loadMore();
    }
  }, [activeVideoId, videos, cursor, hasMore]);

  // Keyboard Support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSettingsOpen || isCommentsOpen || isAnalyticsOpen || !activeVideoId) return;
      
      if (e.key === 'ArrowRight') {
        activeCardRef.current?.swipe('right');
      } else if (e.key === 'ArrowLeft') {
        activeCardRef.current?.swipe('left');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeVideoId, isSettingsOpen, isCommentsOpen, isAnalyticsOpen]);

  // If no videos match filters
  if (!loading && videos.length === 0) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h2 className="text-2xl font-bold">No Videos Found</h2>
        <p className="text-zinc-400">Try adjusting your topic or difficulty settings.</p>
        <Button onClick={() => setIsSettingsOpen(true)} variant="outline">
          <Settings className="mr-2 h-4 w-4" /> Open Settings
        </Button>
        <Button onClick={loadInitialData} variant="ghost">
          <RotateCcw className="mr-2 h-4 w-4" /> Refresh
        </Button>
        
        <SettingsSheet 
            isOpen={isSettingsOpen} 
            onClose={() => setIsSettingsOpen(false)} 
            onSettingsChanged={loadInitialData} 
        />
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full max-w-md mx-auto bg-black overflow-hidden flex flex-col">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-40 p-4 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
        <div className="pointer-events-auto">
           <h1 className="text-2xl font-black tracking-tighter text-white drop-shadow-lg">
             Swipe<span className="text-primary">Learn</span>
           </h1>
        </div>
        <div className="flex gap-3 pointer-events-auto">
          <button onClick={() => setIsAnalyticsOpen(true)} className="p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur transition-colors">
            <BarChart3 className="text-white w-5 h-5" />
          </button>
          <button onClick={() => setIsSettingsOpen(true)} className="p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur transition-colors">
            <Settings className="text-white w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Feed Area */}
      <main className="flex-1 relative w-full h-full">
        {loading ? (
            <div className="w-full h-full p-4 pt-20">
              <SkeletonCard />
            </div>
        ) : (
          <div className="relative w-full h-full">
            {/* Render stack of videos. We only render current + next for performance */}
            {activeVideoId && videos.map((video, index) => {
               // Only render if it's the active one or the immediate next one
               const activeIndex = videos.findIndex(v => v.id === activeVideoId);
               if (index < activeIndex || index > activeIndex + 1) return null;

               const isActive = video.id === activeVideoId;
               
               return (
                 <div key={video.id} className="absolute inset-0 p-2 z-10" style={{ zIndex: isActive ? 20 : 10 }}>
                    <SwipeableVideo 
                      // Pass ref only to active card to prevent controlling the wrong one
                      innerRef={isActive ? activeCardRef as any : null}
                      video={video}
                      isActive={isActive}
                      onSwipe={handleSwipe}
                      onCommentsClick={() => {
                        if(userSettings?.enableComments) setIsCommentsOpen(true);
                      }}
                      showSocialScore={userSettings?.showSocialScore ?? true}
                    />
                 </div>
               );
            })}
            
            {/* End of Feed State */}
            {!activeVideoId && !hasMore && (
               <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 z-0">
                  <h3 className="text-xl font-bold mb-2">You're all caught up!</h3>
                  <p className="text-zinc-400 mb-6">Check back later for more content.</p>
                  <Button onClick={loadInitialData}>Start Over</Button>
               </div>
            )}
          </div>
        )}
      </main>

      {/* Modals & Sheets */}
      <SettingsSheet 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        onSettingsChanged={loadInitialData} 
      />
      
      <CommentsSheet 
        isOpen={isCommentsOpen} 
        onClose={() => setIsCommentsOpen(false)}
        videoId={activeVideoId}
      />
      
      <AnalyticsModal 
        isOpen={isAnalyticsOpen} 
        onClose={() => setIsAnalyticsOpen(false)} 
      />
    </div>
  );
};

export default App;