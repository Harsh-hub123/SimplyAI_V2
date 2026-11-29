import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { createPortal } from 'react-dom';

const seenKey = 'simply-ai:fullscreen-suggestion:v1';
export function FullscreenExperience() {
  const { pathname } = useLocation();
  const supported = typeof document.documentElement.requestFullscreen === 'function' && document.fullscreenEnabled;
  const [full, setFull] = useState(Boolean(document.fullscreenElement));
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem(seenKey) === 'seen'; } catch { return false; } });
  const [error, setError] = useState('');
  const [controlHost, setControlHost] = useState<HTMLElement | null>(null);
  useEffect(() => { setControlHost(document.getElementById('fullscreen-control')); }, []);
  const [open, setOpen] = useState(false);
  const show = supported && pathname === '/' && open && !full;
  const dismiss = () => { setOpen(false); setSeen(true); try { localStorage.setItem(seenKey, 'seen'); } catch { /* In-memory dismissal still works. */ } };
  useEffect(() => {
    if (supported && pathname === '/' && !seen && !full) {
      setOpen(true); setSeen(true);
      try { localStorage.setItem(seenKey, 'seen'); } catch { /* Remember for this visit in memory. */ }
    } else if (pathname !== '/') { setOpen(false); setError(''); }
  }, [pathname, supported, seen, full]);
  useEffect(() => { const update = () => setFull(Boolean(document.fullscreenElement)); document.addEventListener('fullscreenchange', update); return () => document.removeEventListener('fullscreenchange', update); }, []);
  const toggle = async () => {
    setError('');
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); dismiss(); }
    catch { setError('Full screen could not be opened. You can continue browsing normally.'); }
  };
  if (!supported) return null;
  if (show || error) return <aside className="fullscreen-panel" aria-labelledby="fullscreen-title">
    <h2 id="fullscreen-title">Enjoy a more immersive experience</h2>
    <p>Switch to full screen to explore Simply AI with fewer distractions.</p>
    {error && <p role="status">{error}</p>}
    <div><button onClick={() => void toggle()}>Go Full Screen</button><button onClick={() => { setError(''); dismiss(); }}>Not Now</button></div>
  </aside>;
  return controlHost ? createPortal(<button className="fullscreen-toggle" onClick={() => void toggle()} aria-label={full ? 'Exit full screen' : 'Enter full screen'}>{full ? 'Exit full screen' : 'Full screen'}</button>, controlHost) : null;
}
