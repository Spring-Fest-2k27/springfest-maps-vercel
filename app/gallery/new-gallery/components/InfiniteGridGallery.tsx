import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { GalleryItem } from '../data/galleryMedia';

interface InfiniteGridGalleryProps {
  items: GalleryItem[];
  onSelectItem: (index: number) => void;
  coordXRef?: React.RefObject<HTMLSpanElement | null>;
  coordYRef?: React.RefObject<HTMLSpanElement | null>;
  isTilted?: boolean;
  isPaused?: boolean;
}

interface VirtualCard {
  key: string;
  item: GalleryItem;
  itemIndex: number;
  baseX: number;
  baseY: number;
}

export const InfiniteGridGallery: React.FC<InfiniteGridGalleryProps> = React.memo(({
  items,
  onSelectItem,
  coordXRef,
  coordYRef,
  isTilted = true,
  isPaused = false,
}) => {
  const outerWrapperRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [winDim, setWinDim] = useState(() => ({
    width: 1200,
    height: 800,
  }));

  useEffect(() => {
    let resizeTimer: number;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        setWinDim({ width: outerWrapperRef.current?.clientWidth || window.innerWidth, height: outerWrapperRef.current?.clientHeight || window.innerHeight });
      }, 120);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const isMobile = winDim.width < 768;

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

  // Clean media + caption dimensions with generous spacing
  const CARD_WIDTH = isMobile
    ? Math.min(245, Math.floor(winDim.width * 0.65))
    : 340;
  const CARD_HEIGHT = isMobile ? 168 : 230;

  const GAP_X = isMobile ? 28 : 52;
  const GAP_Y = isMobile ? 32 : 52;

  const CARD_SPAN_X = CARD_WIDTH + GAP_X;
  const CAPTION_HEIGHT = isMobile ? 26 : 32;
  const CAPTION_MARGIN_Y = isMobile ? 8 : 10;
  const CARD_TOTAL_HEIGHT = CARD_HEIGHT + CAPTION_MARGIN_Y + CAPTION_HEIGHT;
  const ITEM_SPAN_Y = CARD_TOTAL_HEIGHT + GAP_Y;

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

  const cards = useMemo<VirtualCard[]>(() => {
    if (items.length === 0) return [];
    const staggerPatternDesktop = [0, 64, 128, 36];
    const staggerPatternMobile = [0, 38, 76];
    const list: VirtualCard[] = [];

    for (let colIdx = 0; colIdx < COLS; colIdx++) {
      const colStagger = isMobile
        ? staggerPatternMobile[colIdx % staggerPatternMobile.length]
        : staggerPatternDesktop[colIdx % staggerPatternDesktop.length];

      for (let rowIdx = 0; rowIdx < ROWS; rowIdx++) {
        const itemIndex = (rowIdx * COLS + colIdx) % items.length;
        list.push({
          key: `${colIdx}-${rowIdx}-${itemIndex}`,
          item: items[itemIndex],
          itemIndex,
          baseX: colIdx * CARD_SPAN_X,
          baseY: rowIdx * ITEM_SPAN_Y + colStagger,
        });
      }
    }
    return list;
  }, [COLS, ROWS, CARD_SPAN_X, ITEM_SPAN_Y, items, isMobile]);

  cardRefs.current.length = cards.length;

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

      const dtMs = Math.min(32, Math.max(1, now - lastFrameTime));
      const dtScale = dtMs / 16.6667;
      lastFrameTime = now;

      const baseLerp = isMobile ? 0.15 : 0.12;
      const lerpFactor = 1 - Math.pow(1 - baseLerp, dtScale);

      if (!isDraggingRef.current) {
        targetRef.current.x -= 1.85 * dtScale;
      }

      const dx = (targetRef.current.x - posRef.current.x) * lerpFactor;
      const dy = (targetRef.current.y - posRef.current.y) * lerpFactor;

      posRef.current.x += dx;
      posRef.current.y += dy;

      totalCoordsRef.current.x += dx;
      totalCoordsRef.current.y += dy;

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

  const handleStart = useCallback((clientX: number, clientY: number, isTouch: boolean) => {
    isDraggingRef.current = true;
    isTouchRef.current = isTouch;
    dragStartRef.current = { x: clientX, y: clientY };
    lastMouseRef.current = { x: clientX, y: clientY };
    lastTimeRef.current = performance.now();
    velocityRef.current = { x: 0, y: 0 };
    hasMovedRef.current = false;
  }, []);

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

  const handleEnd = useCallback(() => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      const throwMultiplier = isTouchRef.current ? 16 : 4;
      targetRef.current.x += velocityRef.current.x * throwMultiplier;
      targetRef.current.y += velocityRef.current.y * throwMultiplier;
    }
  }, []);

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

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (isPausedRef.current) return;
      e.preventDefault();
      const deltaX = e.shiftKey ? e.deltaY : e.deltaX;
      const deltaY = e.shiftKey ? 0 : e.deltaY;

      targetRef.current.x -= deltaX * 1.1;
      targetRef.current.y -= deltaY * 1.1;
    };

    const el = outerWrapperRef.current;
    el?.addEventListener('wheel', onWheel, { passive: false });
    return () => el?.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPausedRef.current || (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable=true]"))) return;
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
    (index: number) => {
      if (!hasMovedRef.current) {
        onSelectItem(index);
      }
    },
    [onSelectItem]
  );

  return (
    <div
      ref={outerWrapperRef}
      className="relative w-full h-full overflow-hidden select-none bg-[#070707] cursor-grab active:cursor-grabbing touch-none"
      onMouseDown={(e) => handleStart(e.clientX, e.clientY, false)}
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
    >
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
              <MediaTile
                item={card.item}
                itemIndex={card.itemIndex}
                onSelect={handleCardClick}
                width={CARD_WIDTH}
                height={CARD_HEIGHT}
                captionHeight={CAPTION_HEIGHT}
                captionMarginY={CAPTION_MARGIN_Y}
                isMobile={isMobile}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

interface MediaTileProps {
  item: GalleryItem;
  itemIndex: number;
  onSelect: (index: number) => void;
  width: number;
  height: number;
  captionHeight: number;
  captionMarginY: number;
  isMobile: boolean;
}

const MediaTile: React.FC<MediaTileProps> = React.memo(({
  item,
  itemIndex,
  onSelect,
  width,
  height,
  captionHeight,
  captionMarginY,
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

  const isVideoOnly = !item.image && Boolean(item.video);

  return (
    <div
      onClick={() => onSelect(itemIndex)}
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
        {/* Image thumbnail */}
        {item.image && (
          <img
            src={item.thumbnail || item.image}
            alt={item.caption}
            decoding="async"
            draggable={false}
            className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out md:group-hover:scale-105 ${
              isHovered && videoLoaded ? 'opacity-0' : 'opacity-100'
            }`}
          />
        )}

        {/* Standalone video (when no cover image exists) */}
        {isVideoOnly && item.video && (
          <video
            ref={videoRef}
            src={item.video}
            playsInline
            loop
            muted
            preload="metadata"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out md:group-hover:scale-105"
          />
        )}

        {/* Hover autoplay video loop for paired image + video (desktop) */}
        {!isMobile && !isVideoOnly && isHovered && item.video && (
          <video
            ref={videoRef}
            src={item.video}
            playsInline
            loop
            muted
            autoPlay
            preload="metadata"
            onLoadedData={() => setVideoLoaded(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Subtle vignette */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/35 via-transparent to-black/10" />

        {/* Center play icon on hover when item has video */}
        {!isMobile && isHovered && item.video && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-black/80 border border-white/25 flex items-center justify-center text-white">
              <svg className="w-5 h-5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Caption only */}
      <div
        className="flex items-center overflow-visible"
        style={{
          marginTop: `${captionMarginY}px`,
          minHeight: `${captionHeight}px`,
          flexShrink: 0,
        }}
      >
        <h3
          className="sf-gallery-caption text-sm sm:text-base md:text-lg font-bold tracking-tight text-white uppercase group-hover:text-[#ff2203] transition-colors"
        >
          {item.caption}
        </h3>
      </div>
    </div>
  );
});
