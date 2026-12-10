import { useEffect, useState } from 'react';

interface SplashLoaderProps {
  durationMs?: number;
  fadeMs?: number;
  onFinish?: () => void;
}

const LOGO_BLOCKS = [
  { x: 26.75, y: 5.75, w: 10.5, h: 10.5, rx: 2.8, rotate: 'rotate(45 32 11)', delay: '0ms' },
  { x: 8.5, y: 17.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(-45 18.5 22.5)', delay: '120ms' },
  { x: 35.5, y: 17.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(45 45.5 22.5)', delay: '180ms' },
  { x: 26.75, y: 26.75, w: 10.5, h: 10.5, rx: 2.8, rotate: 'rotate(45 32 32)', delay: '260ms' },
  { x: 8.5, y: 36.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(45 18.5 41.5)', delay: '340ms' },
  { x: 35.5, y: 36.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(-45 45.5 41.5)', delay: '400ms' },
  { x: 26.75, y: 47.75, w: 10.5, h: 10.5, rx: 2.8, rotate: 'rotate(45 32 53)', delay: '480ms' },
];

export function SplashLoader({
  durationMs = 1350,
  fadeMs = 400,
  onFinish,
}: SplashLoaderProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, durationMs);

    const doneTimer = window.setTimeout(() => {
      onFinish?.();
    }, durationMs + fadeMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, fadeMs, onFinish]);

  return (
    <div
      role="status"
      aria-label="Loading CloudX"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080a0d] text-white transition-opacity duration-400 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex items-center gap-4 sm:gap-5 select-none">
        <svg
          viewBox="4 2 56 60"
          fill="none"
          className="h-16 w-16 sm:h-20 sm:w-20 text-white"
          aria-hidden="true"
        >
          {LOGO_BLOCKS.map((block, index) => (
            <rect
              key={index}
              x={block.x}
              y={block.y}
              width={block.w}
              height={block.h}
              rx={block.rx}
              transform={block.rotate}
              fill="currentColor"
              className="animate-cloudx-block"
              style={{ animationDelay: block.delay }}
            />
          ))}
        </svg>

        <span className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Cloud<span className="text-[#00B8F4]">X</span>
        </span>
      </div>

      <div className="mt-8 h-[2px] w-44 overflow-hidden rounded-full bg-white/10">
        <div
          className="animate-cloudx-progress h-full w-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#00B8F4] to-cyan-300"
          style={{ animationDuration: `${durationMs}ms` }}
        />
      </div>
    </div>
  );
}
