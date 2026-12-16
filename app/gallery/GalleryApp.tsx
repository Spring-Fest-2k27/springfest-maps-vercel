"use client";

import React, { useCallback, useRef, useState } from "react";
import { PROJECTS, Project } from "./zip/data/rodeoData";
import { FooterHUD } from "./zip/components/FooterHUD";
import { InfiniteGridGallery } from "./zip/components/InfiniteGridGallery";
import { ProjectModal } from "./zip/components/ProjectModal";

export default function GalleryApp() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const coordXRef = useRef<HTMLSpanElement>(null);
  const coordYRef = useRef<HTMLSpanElement>(null);
  const handleResetCoords = useCallback(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "c" })), []);
  return (
    <div className="zip-gallery relative h-screen w-screen overflow-hidden bg-[#070707] font-sans text-white">
      <div className="vhs-overlay pointer-events-none" />
      <main className="h-full w-full">
        <InfiniteGridGallery projects={PROJECTS} onSelectProject={setSelectedProject} coordXRef={coordXRef} coordYRef={coordYRef} isTilted isPaused={selectedProject !== null} />
      </main>
      <FooterHUD xRef={coordXRef} yRef={coordYRef} onResetCoords={handleResetCoords} />
      {selectedProject && <ProjectModal project={selectedProject} allProjects={PROJECTS} onClose={() => setSelectedProject(null)} onSelectProject={setSelectedProject} />}
    </div>
  );
}
