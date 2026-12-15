// Load the YouTube API only after a visitor chooses a film. No API key is needed.
type Player = { destroy: () => void };
type YTApi = { Player: new (element: HTMLIFrameElement, options: { events: { onError: () => void } }) => Player };
let apiPromise: Promise<YTApi> | undefined;
function loadAPI(): Promise<YTApi> {
  const scope = window as Window & { YT?: YTApi };
  if (scope.YT?.Player) return Promise.resolve(scope.YT);
  if (!apiPromise) {
    apiPromise = new Promise<YTApi>((resolve, reject) => {
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.append(script);
      }
      let attempts = 0;
      const timer = window.setInterval(() => {
        if (scope.YT?.Player) { window.clearInterval(timer); resolve(scope.YT); }
        else if (++attempts >= 60) { window.clearInterval(timer); reject(new Error('YouTube API unavailable')); }
      }, 250);
    }).catch((error) => { apiPromise = undefined; throw error; });
  }
  return apiPromise;
}
export function mountFilm(host: HTMLElement, id: string, title: string, onError: () => void) {
  const iframe = document.createElement('iframe');
  const params = new URLSearchParams({ autoplay: '1', playsinline: '1', rel: '0', enablejsapi: '1' });
  if (/^https?:$/.test(location.protocol)) params.set('origin', location.origin);
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?${params}`;
  iframe.title = title;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  const fail = () => { if (!disposed) onError(); };
  iframe.addEventListener('error', fail);
  host.replaceChildren(iframe);
  let disposed = false;
  let player: Player | undefined;
  loadAPI().then((YT) => {
    if (!disposed) player = new YT.Player(iframe, { events: { onError: () => { if (!disposed) onError(); } } });
  }).catch(() => { /* Native iframe remains usable if API script is blocked. */ });
  return () => {
    disposed = true;
    iframe.removeEventListener('error', fail);
    try { player?.destroy(); } catch { /* The iframe may already be detached. */ }
    host.replaceChildren();
  };
}
