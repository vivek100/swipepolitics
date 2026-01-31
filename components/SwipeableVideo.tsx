import React, { useState, useRef, useEffect } from 'react';
import { motion, useMotionValue, useTransform, useAnimation, PanInfo } from 'framer-motion';
import { ThumbsUp, ThumbsDown, MessageCircle, MoreHorizontal, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { Video, VideoStats } from '../types';
import { Badge, Button } from './ui';

interface SwipeableVideoProps {
  video: Video;
  isActive: boolean;
  onSwipe: (direction: 'left' | 'right') => void;
  onCommentsClick: () => void;
  showSocialScore: boolean;
  // Ref to expose programmatic swipe to parent (optional, but good for keyboard control)
  innerRef?: React.RefObject<{ swipe: (dir: 'left' | 'right') => Promise<void> }>;
}

const SWIPE_THRESHOLD = 100;

export const SwipeableVideo: React.FC<SwipeableVideoProps> = ({ 
  video, isActive, onSwipe, onCommentsClick, showSocialScore, innerRef 
}) => {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Motion Values
  const x = useMotionValue(0);
  const y = useMotionValue(0); // Add Y motion value for vertical drag feel
  const controls = useAnimation();
  
  // Transform x into rotation and opacity for overlays
  const rotate = useTransform(x, [-200, 200], [-15, 15]);
  const opacityLike = useTransform(x, [0, 150], [0, 1]);
  const opacityDislike = useTransform(x, [0, -150], [0, 1]);
  const scale = useTransform(x, [-200, 0, 200], [0.9, 1, 0.9]);

  // Handle Play/Pause based on Active State
  useEffect(() => {
    if (isActive) {
      // Small timeout to allow transition to finish
      const timer = setTimeout(() => {
        setPlaying(true);
        videoRef.current?.play().catch(e => console.log("Autoplay blocked", e));
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setPlaying(false);
      videoRef.current?.pause();
      // Reset position
      x.set(0); 
      y.set(0);
      controls.start({ x: 0, y: 0, opacity: 1, scale: 1 });
    }
  }, [isActive, x, y, controls]);

  // Expose swipe method for keyboard control
  React.useImperativeHandle(innerRef as any, () => ({
    swipe: async (dir: 'left' | 'right') => {
        await executeSwipe(dir);
    }
  }));

  const executeSwipe = async (direction: 'left' | 'right') => {
      if (isAnimating) return;
      setIsAnimating(true);
      const targetX = direction === 'right' ? 500 : -500;
      const targetRot = direction === 'right' ? 20 : -20;
      
      // Animate off screen
      await controls.start({ 
          x: targetX, 
          rotate: targetRot,
          opacity: 0, 
          transition: { duration: 0.3, ease: "easeInOut" } 
      });
      
      onSwipe(direction);
      setIsAnimating(false);
  };

  // Handle Drag End
  const handleDragEnd = async (_: any, info: PanInfo) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;

    if (offset > SWIPE_THRESHOLD || velocity > 500) {
      await executeSwipe('right');
    } else if (offset < -SWIPE_THRESHOLD || velocity < -500) {
      await executeSwipe('left');
    } else {
      // Snap back if threshold not met
      controls.start({ x: 0, y: 0, opacity: 1, rotate: 0 });
    }
  };

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (playing) {
      videoRef.current?.pause();
    } else {
      videoRef.current?.play();
    }
    setPlaying(!playing);
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMuted(!muted);
  };

  const handleAction = (e: React.MouseEvent, action: () => void) => {
    e.stopPropagation();
    action();
  }

  return (
    <motion.div
      style={{ x, y, rotate, scale }}
      // Allow dragging in both directions for fluid feel, but logic is primarily X-axis
      drag={isActive && !isAnimating ? true : false} 
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.6} // Add elasticity for that "rubber band" feel on Y-axis
      onDragEnd={handleDragEnd}
      animate={controls}
      className="absolute inset-0 w-full h-full bg-black rounded-xl overflow-hidden shadow-2xl touch-none"
    >
      {/* Video Element */}
      <div className="relative w-full h-full" onClick={togglePlay}>
        <video
          ref={videoRef}
          src={video.videoUrl}
          poster={video.posterUrl}
          className="w-full h-full object-cover"
          loop
          playsInline
          muted={muted}
        />
        
        {/* Play/Pause Overlay Indicator */}
        {!playing && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
            <Play className="w-16 h-16 text-white/80 fill-white/80" />
          </div>
        )}

        {/* Swipe Feedback Overlays */}
        <motion.div style={{ opacity: opacityLike }} className="absolute top-10 left-10 border-4 border-green-500 rounded-lg p-2 transform -rotate-12 z-20 pointer-events-none">
          <span className="text-4xl font-bold text-green-500 uppercase tracking-widest">LIKE</span>
        </motion.div>
        <motion.div style={{ opacity: opacityDislike }} className="absolute top-10 right-10 border-4 border-red-500 rounded-lg p-2 transform rotate-12 z-20 pointer-events-none">
          <span className="text-4xl font-bold text-red-500 uppercase tracking-widest">NOPE</span>
        </motion.div>

        {/* UI Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/90 pointer-events-none" />
        
        {/* Top Controls */}
        <div className="absolute top-4 right-4 z-30 pointer-events-auto">
            <button onClick={toggleMute} onPointerDownCapture={e => e.stopPropagation()} className="p-2 bg-black/40 backdrop-blur rounded-full text-white">
                {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
        </div>

        {/* Bottom Content */}
        <div 
          className="absolute bottom-0 left-0 right-0 p-6 z-30 pointer-events-auto"
          onPointerDownCapture={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between mb-4">
            <div>
               <div className="flex gap-2 mb-2">
                 <Badge className="bg-primary/80 border-transparent text-white">{video.topic}</Badge>
                 <Badge className="bg-secondary/80 border-transparent text-gray-300">{video.level}</Badge>
               </div>
               <h2 className="text-xl font-bold text-white leading-tight drop-shadow-md">{video.title}</h2>
               <p className="text-sm text-gray-300 mt-1 line-clamp-2">
                 {video.captions[0]?.text || "Watch to learn more..."}
               </p>
            </div>
            
            {/* Action Buttons Column */}
            <div className="flex flex-col gap-4 items-center">
                {showSocialScore && (
                    <div className="flex flex-col items-center">
                        <div className="w-12 h-12 rounded-full bg-zinc-800/80 backdrop-blur flex items-center justify-center mb-1">
                           <ThumbsUp size={24} className={video.stats.likes > 0 ? "text-green-400" : "text-white"} />
                        </div>
                        <span className="text-xs font-bold">{video.stats.likes}</span>
                    </div>
                )}

                <div className="flex flex-col items-center">
                    <button 
                      onClick={(e) => handleAction(e, onCommentsClick)} 
                      className="w-12 h-12 rounded-full bg-zinc-800/80 backdrop-blur flex items-center justify-center mb-1 active:scale-90 transition-transform"
                    >
                       <MessageCircle size={24} className="text-white" />
                    </button>
                    <span className="text-xs font-bold">{video.stats.commentsCount}</span>
                </div>

                <div className="flex flex-col items-center">
                     <button className="w-12 h-12 rounded-full bg-zinc-800/80 backdrop-blur flex items-center justify-center mb-1 active:scale-90 transition-transform">
                       <MoreHorizontal size={24} className="text-white" />
                    </button>
                </div>
            </div>
          </div>
          
          {/* Manual Control Buttons (Alternative to swipe) */}
          <div className="flex gap-4 w-full">
             <Button 
                variant="destructive" 
                className="flex-1 bg-red-500/80 hover:bg-red-600/90 h-12 text-lg backdrop-blur-sm transition-transform active:scale-95" 
                onClick={(e) => handleAction(e, () => executeSwipe('left'))}
             >
                <ThumbsDown className="mr-2" /> No
             </Button>
             <Button 
                variant="primary" 
                className="flex-1 bg-green-500/80 hover:bg-green-600/90 h-12 text-lg backdrop-blur-sm transition-transform active:scale-95" 
                onClick={(e) => handleAction(e, () => executeSwipe('right'))}
             >
                <ThumbsUp className="mr-2" /> Yes
             </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};