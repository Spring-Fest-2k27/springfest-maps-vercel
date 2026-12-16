import React from 'react';

interface FooterHUDProps {
  xRef: React.RefObject<HTMLSpanElement | null>;
  yRef: React.RefObject<HTMLSpanElement | null>;
  onResetCoords?: () => void;
}

export const FooterHUD: React.FC<FooterHUDProps> = React.memo(({
  xRef,
  yRef,
  onResetCoords,
}) => {
  return (
    <footer className="absolute bottom-0 left-0 right-0 z-[400] px-6 py-4 md:px-12 flex items-center justify-between pointer-events-none select-none text-[11px] font-mono text-neutral-400">
      <div className="flex items-center gap-4 pointer-events-auto">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#ff2203]" />
          <span className="text-white font-bold tracking-widest uppercase">
            SCROLL OR DRAG
          </span>
        </div>

        <div className="hidden md:flex items-center gap-2 text-neutral-500 border-l border-neutral-800 pl-3">
          <span ref={xRef}>X: 0</span>
          <span>·</span>
          <span ref={yRef}>Y: 0</span>
          {onResetCoords && (
            <button
              onClick={onResetCoords}
              className="ml-2 px-1.5 py-0.5 bg-neutral-900 hover:bg-neutral-800 text-[10px] text-neutral-300 hover:text-white rounded border border-neutral-800 transition-colors cursor-pointer"
              title="Reset Camera Center (Hot-key: C)"
            >
              RESET [C]
            </button>
          )}
        </div>
      </div>
    </footer>
  );
});
