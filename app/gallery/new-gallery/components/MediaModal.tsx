import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GalleryItem } from '../data/galleryMedia';

interface MediaModalProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export const MediaModal: React.FC<MediaModalProps> = ({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const item = activeIndex !== null ? items[activeIndex] : null;
  const hasVideo = Boolean(item?.video);

  // Reset player state when switching items
  useEffect(() => {
    setIsPlaying(true);
    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
  }, [activeIndex]);

  const togglePlay = useCallback(() => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ' && videoRef.current) {
        e.preventDefault();
        togglePlay();
      }
      if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, items.length, onClose, onChangeIndex, togglePlay]);

  if (activeIndex === null || !item) return null;

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const cur = videoRef.current.currentTime;
    const dur = videoRef.current.duration || 1;
    setCurrentTime(cur);
    setDuration(dur);
    setProgress((cur / dur) * 100);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    videoRef.current.currentTime = pos * (videoRef.current.duration || 1);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const prevIndex = (activeIndex - 1 + items.length) % items.length;
  const nextIndex = (activeIndex + 1) % items.length;

  return (
    <div
      ref={containerRef}
      role="dialog" aria-modal="true" aria-label={item.caption}
      className="fixed inset-0 z-[600] bg-black text-white flex flex-col justify-between overflow-hidden"
    >
      {/* Top Bar */}
      <div className="relative z-30 px-6 py-5 md:px-10 flex items-center justify-between bg-gradient-to-b from-black/90 to-transparent">
        <span className="text-xs font-mono tracking-widest text-neutral-400">
          {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
        </span>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleFullscreen}
            className="px-3 py-1.5 bg-neutral-900 border border-neutral-800 hover:border-[#ff2203] text-xs font-mono uppercase tracking-wider text-white transition-colors hidden sm:block cursor-pointer"
          >
            FULLSCREEN
          </button>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-neutral-900 border border-neutral-800 text-white flex items-center justify-center hover:bg-[#ff2203] transition-colors cursor-pointer"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Main Media Area */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden px-4 sm:px-16">
        {hasVideo ? (
          <video
            key={item.video}
            ref={videoRef}
            src={item.video}
            poster={item.image}
            autoPlay
            loop
            playsInline
            muted={isMuted}
            onTimeUpdate={handleTimeUpdate}
            onClick={togglePlay}
            className="max-w-full max-h-full object-contain cursor-pointer"
          />
        ) : (
          <img
            src={item.image}
            alt={item.caption}
            className="max-w-full max-h-full object-contain select-none"
          />
        )}

        {/* Play overlay when paused */}
        {hasVideo && !isPlaying && (
          <div
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer"
          >
            <div className="w-20 h-20 rounded-full bg-[#ff2203] text-white flex items-center justify-center shadow-2xl pl-1">
              <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        )}

        {/* Prev / Next Navigation Arrows */}
        {items.length > 1 && (
          <>
            <button
              onClick={() => onChangeIndex(prevIndex)}
              className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/60 hover:bg-[#ff2203] border border-white/15 rounded-full text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Previous"
            >
              ←
            </button>
            <button
              onClick={() => onChangeIndex(nextIndex)}
              className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/60 hover:bg-[#ff2203] border border-white/15 rounded-full text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Next"
            >
              →
            </button>
          </>
        )}
      </div>

      {/* Bottom Caption & Video Controls */}
      <div className="relative z-30 px-6 py-5 md:px-10 bg-gradient-to-t from-black/95 to-transparent flex flex-col gap-3">
        {hasVideo && (
          <div
            onClick={handleSeek}
            className="w-full h-2 bg-neutral-800 hover:h-2.5 cursor-pointer transition-all relative rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-[#ff2203]"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-2xl font-bold uppercase tracking-tight text-white">
              {item.caption}
            </h2>
            {hasVideo && (
              <span className="text-xs font-mono text-neutral-400">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            )}
          </div>

          {hasVideo && (
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="px-3 py-1.5 bg-neutral-900 border border-neutral-800 hover:border-[#ff2203] text-xs font-mono uppercase tracking-wider text-white transition-colors cursor-pointer"
              >
                {isPlaying ? 'PAUSE' : 'PLAY'}
              </button>
              <button
                onClick={toggleMute}
                className="px-3 py-1.5 bg-neutral-900 border border-neutral-800 hover:border-[#ff2203] text-xs font-mono uppercase tracking-wider text-white transition-colors cursor-pointer"
              >
                {isMuted ? 'UNMUTE' : 'MUTE'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
