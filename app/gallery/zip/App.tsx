import React, { useState, useCallback, useRef } from 'react';
import { PROJECTS, Project } from './data/rodeoData';
import { FooterHUD } from './components/FooterHUD';
import { InfiniteGridGallery } from './components/InfiniteGridGallery';
import { ProjectModal } from './components/ProjectModal';

export default function App() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const coordXRef = useRef<HTMLSpanElement | null>(null);
  const coordYRef = useRef<HTMLSpanElement | null>(null);

  const handleSelectProject = useCallback((proj: Project) => {
    setSelectedProject(proj);
  }, []);

  const handleResetCoords = useCallback(() => {
    const event = new KeyboardEvent('keydown', { key: 'c' });
    window.dispatchEvent(event);
  }, []);

  return (
    <div className="relative w-screen h-screen bg-[#070707] text-white overflow-hidden font-sans">
      {/* Lightweight Vignette */}
      <div className="vhs-overlay pointer-events-none" />

      {/* Infinite Gallery */}
      <main className="w-full h-full">
        <InfiniteGridGallery
          projects={PROJECTS}
          onSelectProject={handleSelectProject}
          coordXRef={coordXRef}
          coordYRef={coordYRef}
          isTilted={true}
          isPaused={selectedProject !== null}
        />
      </main>

      {/* Minimal Bottom Navigation Hint & Coordinates */}
      <FooterHUD
        xRef={coordXRef}
        yRef={coordYRef}
        onResetCoords={handleResetCoords}
      />

      {/* Full Cinematic Video & Case Study Modal */}
      {selectedProject && (
        <ProjectModal
          project={selectedProject}
          allProjects={PROJECTS}
          onClose={() => setSelectedProject(null)}
          onSelectProject={handleSelectProject}
        />
      )}
    </div>
  );
}
