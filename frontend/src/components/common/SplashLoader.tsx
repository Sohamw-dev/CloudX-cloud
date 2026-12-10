import { useEffect, useState } from 'react';

interface SplashLoaderProps {
  durationMs?: number;
  fadeMs?: number;
  onFinish?: () => void;
}

const LOGO_BLOCKS = [
  { x: 26.75, y: 5.75, w: 10.5, h: 10.5, rx: 2.8, rotate: 'rotate(45 32 11)', delay: '0ms', accent: false },
  { x: 8.5, y: 17.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(-45 18.5 22.5)', delay: '45ms', accent: false },
  { x: 35.5, y: 17.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(45 45.5 22.5)', delay: '90ms', accent: false },
  { x: 26.75, y: 26.75, w: 10.5, h: 10.5, rx: 2.8, rotate: 'rotate(45 32 32)', delay: '135ms', accent: true },
  { x: 8.5, y: 36.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(45 18.5 41.5)', delay: '180ms', accent: false },
  { x: 35.5, y: 36.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(-45 45.5 41.5)', delay: '225ms', accent: false },
  { x: 26.75, y: 47.75, w: 10.5, h: 10.5, rx: 2.8, rotate: 'rotate(45 32 53)', delay: '270ms', accent: false },
];

const BRAND_LETTERS = [
  { char: 'C', accent: false, delay: '60ms' },
  { char: 'l', accent: false, delay: '155ms' },
  { char: 'o', accent: false, delay: '250ms' },
  { char: 'u', accent: false, delay: '345ms' },
  { char: 'd', accent: false, delay: '440ms' },
  { char: 'X', accent: true, delay: '535ms' },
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
      className={`fixed inset-0 z-50 flex items-center justify-center bg-white text-slate-900 transition-all duration-400 ease-out dark:bg-[#0b0d11] dark:text-white ${
        exiting ? 'pointer-events-none scale-[1.015] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      <div className="flex items-center gap-4 sm:gap-5 select-none">
        <svg
          viewBox="4 2 56 60"
          fill="none"
          className="h-14 w-14 text-slate-900 sm:h-16 sm:w-16 dark:text-white"
          aria-hidden="true"
        >
          {LOGO_BLOCKS.map((block, index) => (
            <g
              key={index}
              className="animate-cloudx-block"
              style={{ animationDelay: block.delay }}
            >
              <rect
                x={block.x}
                y={block.y}
                width={block.w}
                height={block.h}
                rx={block.rx}
                transform={block.rotate}
                fill={block.accent ? '#1a73e8' : 'currentColor'}
                className={block.accent ? 'dark:fill-[#00B8F4]' : ''}
              />
            </g>
          ))}
        </svg>

        <div className="flex items-baseline text-5xl font-bold tracking-tight sm:text-6xl">
          {BRAND_LETTERS.map((letter) => (
            <span
              key={letter.char}
              style={{ animationDelay: letter.delay }}
              className={`animate-cloudx-letter inline-block ${
                letter.accent
                  ? 'text-[#1a73e8] dark:text-[#00B8F4]'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {letter.char}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
