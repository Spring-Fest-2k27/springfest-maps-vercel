(function () {
  'use strict';

  function setUpArtistTabs(artistSpace) {
    const content = artistSpace.querySelector('.sf-lineup-content');
    const panels = new Map(
      Array.from(artistSpace.querySelectorAll('[role="tabpanel"]'), (panel) => [panel.id, panel]),
    );
    const tabs = Array.from(artistSpace.querySelectorAll('button[role="tab"]')).filter((tab) =>
      panels.has(tab.getAttribute('aria-controls')),
    );

    if (!tabs.length || !content) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let revealRequest = 0;
    let clearReveal;

    function selectTab(selectedTab) {
      for (const tab of tabs) {
        const selected = tab === selectedTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels.get(tab.getAttribute('aria-controls')).hidden = !selected;
      }
    }

    async function revealTab(tab) {
      const request = ++revealRequest;
      clearReveal?.();
      selectTab(tab);
      if (reducedMotion.matches) return;

      const panel = panels.get(tab.getAttribute('aria-controls'));
      const art = panel.querySelector('.sf-panel-art');
      const lantern = tab.querySelector('.sf-lantern-paper');
      if (!art || !lantern) return;
      if (!art.complete) await art.decode().catch(() => {});
      if (request !== revealRequest || reducedMotion.matches || !art.naturalWidth) return;

      const { left, top, width, height } = art.getBoundingClientRect();
      if (!width || !height) return;

      tab.classList.add('sf-day-unfolding');
      const lamp = lantern.getBoundingClientRect();
      const stage = content.getBoundingClientRect();
      const fit = getComputedStyle(art);
      const x = lamp.left + lamp.width / 2 - (left + width / 2);
      const y = lamp.top + lamp.height / 2 - (top + height / 2);

      const reveal = document.createElement('div');
      reveal.className = 'sf-paper-reveal';
      reveal.setAttribute('aria-hidden', 'true');
      Object.assign(reveal.style, {
        left: `${left - stage.left}px`,
        top: `${top - stage.top}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
      reveal.style.setProperty('--sf-paper-x', `${x}px`);
      reveal.style.setProperty('--sf-paper-y', `${y}px`);
      reveal.style.setProperty('--sf-paper-tilt', x > 12 ? '12deg' : '-12deg');

      const flight = document.createElement('div');
      flight.className = 'sf-paper-flight';
      for (const section of ['top', 'middle', 'bottom']) {
        const fold = document.createElement('div');
        fold.className = `sf-paper-fold sf-paper-${section}`;
        const face = document.createElement('div');
        face.className = 'sf-paper-face';
        const image = document.createElement('img');
        image.alt = '';
        image.src = art.currentSrc || art.src;
        image.style.objectFit = fit.objectFit;
        image.style.objectPosition = fit.objectPosition;
        face.append(image);
        fold.append(face);
        flight.append(fold);
      }

      reveal.append(flight);
      panel.classList.add('sf-panel-unfolding');
      content.append(reveal);

      const cleanup = () => {
        reveal.remove();
        tab.classList.remove('sf-day-unfolding');
        panel.classList.remove('sf-panel-unfolding');
        clearReveal = undefined;
      };
      const finishReveal = (event) => {
        if (event.target === reveal && clearReveal === cleanup) cleanup();
      };
      clearReveal = cleanup;
      reveal.addEventListener('animationend', finishReveal);
      reveal.addEventListener('animationcancel', finishReveal);
    }

    selectTab(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0]);
    window.addEventListener('resize', () => clearReveal?.());
    reducedMotion.addEventListener('change', () => clearReveal?.());

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => revealTab(tab));
      tab.addEventListener('keydown', (event) => {
        let nextIndex;

        switch (event.key) {
          case 'ArrowLeft':
            nextIndex = (index + tabs.length - 1) % tabs.length;
            break;
          case 'ArrowRight':
            nextIndex = (index + 1) % tabs.length;
            break;
          case 'Home':
            nextIndex = 0;
            break;
          case 'End':
            nextIndex = tabs.length - 1;
            break;
          default:
            return;
        }

        event.preventDefault();
        tabs[nextIndex].focus();
        revealTab(tabs[nextIndex]);
      });
    });
  }

  function setUpArtistVideo(artistSpace) {
    const dialog = artistSpace.querySelector('dialog[data-sf-video-dialog]');
    const video = dialog?.querySelector('video');
    const closeButton = dialog?.querySelector('[data-sf-close-video]');

    if (!video || !closeButton || typeof dialog.showModal !== 'function') return;

    let trigger;

    for (const button of artistSpace.querySelectorAll('button[data-sf-play]')) {
      button.addEventListener('click', () => {
        const source = (button.dataset.sfPlay || button.value).trim();
        if (!source || dialog.open) return;

        trigger = button;
        video.src = source;
        dialog.showModal();
        closeButton.focus();
        video.play().catch(() => {});
      });
    }

    closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
      trigger?.focus();
      trigger = undefined;
    });
  }

  function setUpDemoMenu(shell) {
    const toggle = shell.querySelector('[data-sf-menu-toggle]');
    const sidebar = shell.querySelector('[data-sf-sidebar]');
    const scrim = shell.querySelector('[data-sf-menu-scrim]');
    const page = shell.querySelector('[data-sf-artists]');

    if (!toggle || !sidebar || !scrim) return;

    const mobile = window.matchMedia('(max-width: 1040px)');

    function setMenu(open, restoreFocus = false) {
      const expanded = mobile.matches && open;
      toggle.setAttribute('aria-expanded', String(expanded));
      sidebar.inert = mobile.matches && !expanded;
      scrim.hidden = !expanded;

      if (page) page.inert = expanded;

      if (expanded) sidebar.querySelector('nav a[href]')?.focus();
      if (restoreFocus && mobile.matches) toggle.focus();
    }

    function isOpen() {
      return toggle.getAttribute('aria-expanded') === 'true';
    }

    setMenu(false);

    toggle.addEventListener('click', () => {
      const open = isOpen();
      setMenu(!open, open);
    });

    scrim.addEventListener('click', () => setMenu(false, true));
    sidebar.addEventListener('click', (event) => {
      if (isOpen() && event.target.closest('a[href]')) setMenu(false, true);
    });
    shell.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !isOpen()) return;
      event.preventDefault();
      setMenu(false, true);
    });
    mobile.addEventListener('change', () => setMenu(false, sidebar.contains(document.activeElement)));
  }

  for (const artistSpace of document.querySelectorAll('[data-sf-artists]')) {
    setUpArtistTabs(artistSpace);
    setUpArtistVideo(artistSpace);
  }

  for (const shell of document.querySelectorAll('.sf-shell')) setUpDemoMenu(shell);
})();
