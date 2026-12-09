import { useEffect, useState } from 'react';

const AMBIENT_DOTS = [
  { top: '14%', left: '16%', size: 2.5, delay: '0s', duration: '14s' },
  { top: '28%', left: '78%', size: 2, delay: '2.2s', duration: '17s' },
  { top: '48%', left: '24%', size: 3, delay: '4.1s', duration: '15s' },
  { top: '62%', left: '84%', size: 2.5, delay: '1.4s', duration: '16s' },
  { top: '76%', left: '38%', size: 2, delay: '3.5s', duration: '18s' },
  { top: '86%', left: '68%', size: 2.5, delay: '0.8s', duration: '15.5s' },
  { top: '22%', left: '48%', size: 2, delay: '5.2s', duration: '19s' },
  { top: '54%', left: '58%', size: 2, delay: '2.9s', duration: '16.5s' },
];

export function AmbientBackground() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (reducedMotion) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Understated navy-to-indigo atmospheric depth gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 85% 8%, rgba(83, 107, 255, 0.085), transparent 52%), radial-gradient(ellipse at 18% 92%, rgba(130, 148, 255, 0.055), transparent 52%)',
        }}
      />

      {/* Ultra-faint ambient navy/blue depth washes */}
      <div className="ambient-glow-slow absolute -top-32 right-[12%] w-[440px] h-[440px] rounded-full bg-[#536BFF]/[0.05] blur-[140px]" />
      <div
        className="ambient-glow-slow absolute bottom-[-10%] left-[22%] w-[420px] h-[420px] rounded-full bg-[#8294FF]/[0.04] blur-[140px]"
        style={{ animationDelay: '-7s' }}
      />

      {/* Minimal slow drifting ambient particles */}
      {AMBIENT_DOTS.map((dot, idx) => (
        <span
          key={idx}
          className="ambient-particle absolute rounded-full bg-[#8294FF]/25"
          style={{
            top: dot.top,
            left: dot.left,
            width: `${dot.size}px`,
            height: `${dot.size}px`,
            animationDelay: dot.delay,
            animationDuration: dot.duration,
            boxShadow: '0 0 8px rgba(130, 148, 255, 0.28)',
          }}
        />
      ))}
    </div>
  );
}
