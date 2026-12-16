import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { Project } from '../data/rodeoData';

interface InfiniteGridGalleryProps {
  projects: Project[];
  onSelectProject: (project: Project) => void;
  coordXRef?: React.RefObject<HTMLSpanElement | null>;
  coordYRef?: React.RefObject<HTMLSpanElement | null>;
  isTilted?: boolean;
  isPaused?: boolean;
}

interface VirtualCard {
  key: string;
  project: Project;
  baseX: number;
  baseY: number;
}

export const InfiniteGridGallery: React.FC<InfiniteGridGalleryProps> = React.memo(({
  projects,
  onSelectProject,
  coordXRef,
  coordYRef,
  isTilted = true,
  isPaused = false,
}) => {
  const outerWrapperRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Track window dimensions for responsive sizing
  const [winDim, setWinDim] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    let resizeTimer: number;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        setWinDim({ width: window.innerWidth, height: window.innerHeight });
      }, 120);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const isMobile = winDim.width < 768;

  // Smooth position and target coordinates
  const posRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const totalCoordsRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const lastTimeRef = useRef(0);
  const isTouchRef = useRef(false);
  const hasMovedRef = useRef(false);
  const isPausedRef = useRef(isPaused);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // Sizing & Layout: medium-large cinematic cards with generous breathing room
  const CARD_WIDTH = isMobile
    ? Math.min(245, Math.floor(winDim.width * 0.65))
    : 340;
  const CARD_HEIGHT = isMobile ? 168 : 230;

  const GAP_X = isMobile ? 28 : 52;
  const GAP_Y = isMobile ? 32 : 52;

  const CARD_SPAN_X = CARD_WIDTH + GAP_X;

  const CARD_TEXT_HEIGHT = isMobile ? 58 : 66;
  const CARD_MARGIN_Y = isMobile ? 8 : 12;
  const CARD_TOTAL_HEIGHT = CARD_HEIGHT + CARD_MARGIN_Y + CARD_TEXT_HEIGHT;
  const ITEM_SPAN_Y = CARD_TOTAL_HEIGHT + GAP_Y;

  // Render ONLY enough cards to cover the viewport + 1 off-screen wrap buffer on each side
  // (~24 cards on mobile, ~35 on laptop instead of 500!)
  const COLS = Math.max(
    isMobile ? 4 : 5,
    Math.ceil((winDim.width * 1.15) / CARD_SPAN_X) + 2
  );
  const ROWS = Math.max(
    4,
    Math.ceil((winDim.height * 1.15) / ITEM_SPAN_Y) + 2
  );

  const TOTAL_WIDTH = COLS * CARD_SPAN_X;
  const TOTAL_HEIGHT = ROWS * ITEM_SPAN_Y;

  // Flat list of virtualized cards that wrap individually in 2D space
  const cards = useMemo<VirtualCard[]>(() => {
    const staggerPatternDesktop = [0, 64, 128, 36];
    const staggerPatternMobile = [0, 38, 76];
    const list: VirtualCard[] = [];

    for (let colIdx = 0; colIdx < COLS; colIdx++) {
      const colStagger = isMobile
        ? staggerPatternMobile[colIdx % staggerPatternMobile.length]
        : staggerPatternDesktop[colIdx % staggerPatternDesktop.length];

      for (let rowIdx = 0; rowIdx < ROWS; rowIdx++) {
        const globalIndex = (rowIdx * COLS + colIdx) % projects.length;
        const project = projects[globalIndex];
        list.push({
          key: `${colIdx}-${rowIdx}-${project.id}`,
          project,
          baseX: colIdx * CARD_SPAN_X,
          baseY: rowIdx * ITEM_SPAN_Y + colStagger,
        });
      }
    }
    return list;
  }, [COLS, ROWS, CARD_SPAN_X, ITEM_SPAN_Y, projects, isMobile]);

  // Reset refs array length when card count changes
  cardRefs.current.length = cards.length;

  // Frame-rate independent physics loop with per-card GPU toroidal wrapping & ZERO React re-renders
  useEffect(() => {
    let animId: number;
    let lastFrameTime = performance.now();
    let lastHudUpdate = 0;

    const halfW = TOTAL_WIDTH / 2;
    const halfH = TOTAL_HEIGHT / 2;
    const halfCardW = CARD_WIDTH / 2;
    const halfCardH = CARD_TOTAL_HEIGHT / 2;

    const tick = (now: number) => {
      animId = requestAnimationFrame(tick);

      if (isPausedRef.current) {
        lastFrameTime = now;
        return;
      }

      // Clamp delta time so tab switches or hiccups never cause big jumps
      const dtMs = Math.min(32, Math.max(1, now - lastFrameTime));
      const dtScale = dtMs / 16.6667;
      lastFrameTime = now;

      // Frame-rate independent exponential smoothing
      const baseLerp = isMobile ? 0.15 : 0.12;
      const lerpFactor = 1 - Math.pow(1 - baseLerp, dtScale);

      if (!isDraggingRef.current) {
        // Smooth, brisk automatic scrolling to the right
        targetRef.current.x -= 1.85 * dtScale;
      }

      const dx = (targetRef.current.x - posRef.current.x) * lerpFactor;
      const dy = (targetRef.current.y - posRef.current.y) * lerpFactor;

      posRef.current.x += dx;
      posRef.current.y += dy;

      totalCoordsRef.current.x += dx;
      totalCoordsRef.current.y += dy;

      // Keep posRef bounded so floating-point precision never drifts over long sessions
      if (posRef.current.x < -TOTAL_WIDTH || posRef.current.x > TOTAL_WIDTH) {
        const shiftX = Math.trunc(posRef.current.x / TOTAL_WIDTH) * TOTAL_WIDTH;
        posRef.current.x -= shiftX;
        targetRef.current.x -= shiftX;
      }
      if (posRef.current.y < -TOTAL_HEIGHT || posRef.current.y > TOTAL_HEIGHT) {
        const shiftY = Math.trunc(posRef.current.y / TOTAL_HEIGHT) * TOTAL_HEIGHT;
        posRef.current.y -= shiftY;
        targetRef.current.y -= shiftY;
      }

      const px = posRef.current.x;
      const py = posRef.current.y;

      // Direct GPU transform update for the small pool of ~24-35 cards
      for (let i = 0; i < cards.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const card = cards[i];

        let wx = (card.baseX + px) % TOTAL_WIDTH;
        if (wx < 0) wx += TOTAL_WIDTH;
        wx -= halfW + halfCardW;

        let wy = (card.baseY + py) % TOTAL_HEIGHT;
        if (wy < 0) wy += TOTAL_HEIGHT;
        wy -= halfH + halfCardH;

        el.style.transform = `translate3d(${wx}px, ${wy}px, 0)`;
      }

      // Throttled direct DOM text update for HUD coordinates (~10Hz, ZERO React re-renders)
      if (now - lastHudUpdate > 100) {
        lastHudUpdate = now;
        if (coordXRef?.current) {
          const rx = Math.round(totalCoordsRef.current.x);
          coordXRef.current.textContent = `X: ${rx > 0 ? `+${rx}` : rx}`;
        }
        if (coordYRef?.current) {
          const ry = Math.round(totalCoordsRef.current.y);
          coordYRef.current.textContent = `Y: ${ry > 0 ? `+${ry}` : ry}`;
        }
      }
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [cards, TOTAL_WIDTH, TOTAL_HEIGHT, CARD_WIDTH, CARD_TOTAL_HEIGHT, coordXRef, coordYRef, isMobile]);

  // Handle Drag Start
  const handleStart = useCallback((clientX: number, clientY: number, isTouch: boolean) => {
    isDraggingRef.current = true;
    isTouchRef.current = isTouch;
    dragStartRef.current = { x: clientX, y: clientY };
    lastMouseRef.current = { x: clientX, y: clientY };
    lastTimeRef.current = performance.now();
    velocityRef.current = { x: 0, y: 0 };
    hasMovedRef.current = false;
  }, []);

  // Handle Drag Move
  const handleMove = useCallback((clientX: number, clientY: number) => {
    if (!isDraggingRef.current) return;

    const dx = clientX - lastMouseRef.current.x;
    const dy = clientY - lastMouseRef.current.y;
    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);

    lastMouseRef.current = { x: clientX, y: clientY };
    lastTimeRef.current = now;

    if (Math.hypot(clientX - dragStartRef.current.x, clientY - dragStartRef.current.y) > 8) {
      hasMovedRef.current = true;
    }

    const sensitivity = isTouchRef.current ? 2.5 : 1.35;
    targetRef.current.x += dx * sensitivity;
    targetRef.current.y += dy * sensitivity;

    velocityRef.current = {
      x: (dx / dt) * 16,
      y: (dy / dt) * 16,
    };
  }, []);

  // Handle Drag End with momentum flick throw
  const handleEnd = useCallback(() => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      const throwMultiplier = isTouchRef.current ? 16 : 4;
      targetRef.current.x += velocityRef.current.x * throwMultiplier;
      targetRef.current.y += velocityRef.current.y * throwMultiplier;
    }
  }, []);

  // Native non-passive touch event listeners for smooth mobile swiping
  useEffect(() => {
    const el = outerWrapperRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        handleStart(e.touches[0].clientX, e.touches[0].clientY, true);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && isDraggingRef.current) {
        e.preventDefault();
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchEnd = () => {
      handleEnd();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [handleStart, handleMove, handleEnd]);

  // Trackpad / Wheel scroll handling
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (isPausedRef.current) return;
      e.preventDefault();
      const deltaX = e.shiftKey ? e.deltaY : e.deltaX;
      const deltaY = e.shiftKey ? 0 : e.deltaY;

      targetRef.current.x -= deltaX * 1.1;
      targetRef.current.y -= deltaY * 1.1;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, []);

  // Keyboard navigation & centering
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPausedRef.current) return;
      if (e.key === 'ArrowRight') targetRef.current.x -= 260;
      if (e.key === 'ArrowLeft') targetRef.current.x += 260;
      if (e.key === 'ArrowDown') targetRef.current.y -= 260;
      if (e.key === 'ArrowUp') targetRef.current.y += 260;
      if (e.key === 'c' || e.key === 'C') {
        targetRef.current = { x: 0, y: 0 };
        totalCoordsRef.current = { x: 0, y: 0 };
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCardClick = useCallback(
    (project: Project) => {
      if (!hasMovedRef.current) {
        onSelectProject(project);
      }
    },
    [onSelectProject]
  );

  return (
    <div
      ref={outerWrapperRef}
      className="relative w-screen h-screen overflow-hidden select-none bg-[#070707] cursor-grab active:cursor-grabbing touch-none"
      onMouseDown={(e) => handleStart(e.clientX, e.clientY, false)}
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
    >
      {/* Container with 3-degree tilted analog skew */}
      <div
        className={`w-full h-full origin-center ${
          isTilted ? (isMobile ? 'rotate-[2deg] scale-[1.04]' : 'rotate-[3deg] scale-[1.08]') : 'rotate-0 scale-100'
        }`}
      >
        <div className="relative w-full h-full">
          {cards.map((card, idx) => (
            <div
              key={card.key}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className="absolute top-1/2 left-1/2 will-change-transform"
              style={{
                width: CARD_WIDTH,
                contain: 'layout style paint',
              }}
            >
              <ProjectTile
                project={card.project}
                onSelect={handleCardClick}
                width={CARD_WIDTH}
                height={CARD_HEIGHT}
                textHeight={CARD_TEXT_HEIGHT}
                marginY={CARD_MARGIN_Y}
                isMobile={isMobile}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

interface ProjectTileProps {
  project: Project;
  onSelect: (project: Project) => void;
  width: number;
  height: number;
  textHeight: number;
  marginY: number;
  isMobile: boolean;
}

const ProjectTile: React.FC<ProjectTileProps> = React.memo(({
  project,
  onSelect,
  width,
  height,
  textHeight,
  marginY,
  isMobile,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);

  const handleMouseEnter = () => {
    if (isMobile) return;
    setIsHovered(true);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    if (isMobile) return;
    setIsHovered(false);
    setVideoLoaded(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  return (
    <div
      onClick={() => onSelect(project)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group relative cursor-pointer flex flex-col"
      style={{ width }}
    >
      {/* Media Window */}
      <div
        className="relative overflow-hidden rounded-[2px] bg-neutral-900 border border-neutral-800/80 transition-colors duration-200 group-hover:border-[#ff2203]/80"
        style={{ height }}
      >
        {/* Poster photo */}
        <img
          src={project.cover}
          alt={project.title}
          decoding="async"
          draggable={false}
          className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out md:group-hover:scale-105 ${
            isHovered && videoLoaded ? 'opacity-0' : 'opacity-100'
          }`}
        />

        {/* Hover Autoplay Video Loop (desktop only) */}
        {!isMobile && isHovered && project.videoUrl && (
          <video
            ref={videoRef}
            src={project.videoUrl}
            playsInline
            loop
            muted
            autoPlay
            preload="metadata"
            onLoadedData={() => setVideoLoaded(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Lightweight bottom gradient */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/70 via-transparent to-black/15" />

        {/* Top format tag (no backdrop-blur for 60fps GPU compositing) */}
        <div className="absolute top-3 left-3 md:top-3.5 md:left-3.5 z-10 flex items-center gap-1.5">
          <span className="px-2 py-0.5 bg-black/80 text-[9px] md:text-[10px] font-mono tracking-widest text-neutral-300 border border-white/10 uppercase">
            {project.category}
          </span>
          {project.awards && project.awards.length > 0 && (
            <span className="px-1.5 py-0.5 bg-[#ff2203]/90 text-[9px] md:text-[10px] font-mono tracking-widest text-white uppercase">
              AWARD
            </span>
          )}
        </div>

        {/* Hover Center Play Button for desktop */}
        {!isMobile && isHovered && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-black/80 border border-white/25 flex items-center justify-center text-white">
              <svg className="w-5 h-5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        )}

        {/* Bottom runtime duration */}
        <div className="absolute bottom-2.5 right-2.5 md:bottom-3 md:right-3 text-[10px] md:text-[11px] font-mono text-neutral-300 bg-black/80 px-2 py-0.5 border border-white/10">
          {project.duration}
        </div>
      </div>

      {/* Typography beneath card with exact fixed height for seamless vertical strides */}
      <div
        className="flex flex-col justify-start overflow-hidden"
        style={{ marginTop: `${marginY}px`, height: `${textHeight}px` }}
      >
        <div className="text-[10px] md:text-[11px] font-mono tracking-widest text-neutral-400 uppercase flex items-center justify-between">
          <span className="truncate">{project.category}</span>
          <span className="text-neutral-500 shrink-0 ml-1">{project.year}</span>
        </div>
        <h3 className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-white uppercase group-hover:text-[#ff2203] transition-colors leading-tight truncate mt-0.5">
          {project.title}
        </h3>
        <p className="text-[11px] md:text-xs text-neutral-400 tracking-wide truncate mt-0.5">
          {project.client} · Dir. {project.director}
        </p>
      </div>
    </div>
  );
});
