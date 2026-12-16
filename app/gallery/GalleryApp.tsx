"use client";

import React, { useState, useCallback, useRef } from 'react';
import { GALLERY_MEDIA } from './new-gallery/data/galleryMedia';
import { FooterHUD } from './new-gallery/components/FooterHUD';
import { InfiniteGridGallery } from './new-gallery/components/InfiniteGridGallery';
import { MediaModal } from './new-gallery/components/MediaModal';

export default function GalleryApp() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const coordXRef = useRef<HTMLSpanElement | null>(null);
  const coordYRef = useRef<HTMLSpanElement | null>(null);

  const handleSelectItem = useCallback((index: number) => {
    setSelectedIndex(index);
  }, []);

  const handleResetCoords = useCallback(() => {
    const event = new KeyboardEvent('keydown', { key: 'c' });
    window.dispatchEvent(event);
  }, []);

  return (
    <div className="sf-new-gallery relative w-full bg-[#070707] text-white overflow-hidden">
      {/* Lightweight Vignette */}
      <div className="sf-gallery-vignette pointer-events-none" />

      {/* Infinite Gallery */}
      <div className="w-full h-full">
        <InfiniteGridGallery
          items={GALLERY_MEDIA}
          onSelectItem={handleSelectItem}
          coordXRef={coordXRef}
          coordYRef={coordYRef}
          isTilted={true}
          isPaused={selectedIndex !== null}
        />
      </div>

      {/* Minimal Bottom Navigation Hint & Coordinates */}
      <FooterHUD
        xRef={coordXRef}
        yRef={coordYRef}
        onResetCoords={handleResetCoords}
      />

      {/* Fullscreen Image & Video Lightbox */}
      <MediaModal
        items={GALLERY_MEDIA}
        activeIndex={selectedIndex}
        onClose={() => setSelectedIndex(null)}
        onChangeIndex={setSelectedIndex}
      />
    </div>
  );
}
