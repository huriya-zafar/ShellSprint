import { useEffect, useRef } from 'react';

// CSS 3D planes that follow the pointer and the scroll position.
export default function Hero3D({ name, overall }) {
  const scene = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const set = (key, value) => scene.current?.style.setProperty(key, value);
    const move = (e) => { set('--ry', `${(e.clientX / window.innerWidth - 0.5) * 24}deg`); set('--rx', `${(0.5 - e.clientY / window.innerHeight) * 16}deg`); };
    const scroll = () => set('--lift', `${Math.min(window.scrollY / 8, 40)}px`);
    window.addEventListener('pointermove', move);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('scroll', scroll); };
  }, []);
  return (
    <header className="grid items-center gap-6 border border-line p-5 md:grid-cols-2">
      <div><h1 className="break-words text-3xl font-bold">{name}</h1><p className="mt-2">Overall progress: {overall}%</p></div>
      <div className="hero-stage" aria-hidden="true">
        <div ref={scene} className="hero-scene font-mono text-sm">
          <div className="hero-plane hero-back">drwxr-xr-x Projects</div>
          <div className="hero-plane hero-mid">~/ | &gt; &gt;&gt;</div>
          <div className="hero-plane hero-front">$ progress<br />{overall}% complete</div>
        </div>
      </div>
    </header>
  );
}
