import React from 'react';

interface HeaderNavProps {
  activeView: 'grid' | 'trail' | 'index';
  onSelectView: (view: 'grid' | 'trail' | 'index') => void;
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
  categories: string[];
  isTilted: boolean;
  onToggleTilt: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeView,
  onSelectView,
  activeCategory,
  onSelectCategory,
  categories,
  isTilted,
  onToggleTilt,
}) => {
  return (
    <div className="fixed top-20 left-0 right-0 z-[30] px-6 py-5 md:px-12 flex items-center justify-center gap-4 pointer-events-none select-none">

      {/* Center: View Switcher & Category Filters (Desktop) */}
      <div className="hidden md:flex items-center gap-4 pointer-events-auto">
        {/* View Mode Segmented Control */}
        <div className="flex items-center p-1 bg-black/70 backdrop-blur-md border border-neutral-800/90 rounded-md">
          <button
            onClick={() => onSelectView('grid')}
            className={`px-3 py-1 text-xs font-mono tracking-wider uppercase transition-colors rounded ${
              activeView === 'grid'
                ? 'bg-white text-black font-bold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            GRID
          </button>
          <button
            onClick={() => onSelectView('trail')}
            className={`px-3 py-1 text-xs font-mono tracking-wider uppercase transition-colors rounded ${
              activeView === 'trail'
                ? 'bg-[#ff2203] text-white font-bold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            35MM TRAIL
          </button>
          <button
            onClick={() => onSelectView('index')}
            className={`px-3 py-1 text-xs font-mono tracking-wider uppercase transition-colors rounded ${
              activeView === 'index'
                ? 'bg-white text-black font-bold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            INDEX
          </button>
        </div>

        {/* Category Filters (visible when in grid or index view) */}
        {activeView !== 'trail' && (
          <div className="flex items-center gap-1.5 p-1 bg-black/60 backdrop-blur-md border border-neutral-900 rounded-md">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => onSelectCategory(cat)}
                className={`px-2.5 py-1 text-[11px] font-mono tracking-wider uppercase transition-colors rounded ${
                  activeCategory === cat
                    ? 'text-[#ff2203] font-bold bg-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Controls & Burger Menu */}
      <div className="flex items-center gap-3 sm:gap-4 pointer-events-auto">
        {/* Skew 3° Toggle (Grid only) */}
        {activeView === 'grid' && (
          <button
            onClick={onToggleTilt}
            className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-mono uppercase tracking-wider backdrop-blur-md transition-colors ${
              isTilted
                ? 'bg-neutral-900/90 text-[#ff2203] border-neutral-800'
                : 'bg-black/60 text-neutral-400 border-neutral-800 hover:text-white'
            }`}
            title="Toggle Rodeo Film 3-degree analog slant perspective"
          >
            <span>TILT 3°</span>
            <span className={`w-1.5 h-1.5 rounded-full ${isTilted ? 'bg-[#ff2203]' : 'bg-neutral-600'}`} />
          </button>
        )}


      </div>
    </div>
  );
};
