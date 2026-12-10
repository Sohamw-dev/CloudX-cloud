import { useEffect, useState } from 'react';

interface SplashLoaderProps {
  durationMs?: number;
  fadeMs?: number;
  onFinish?: () => void;
}

const LOGO_BLOCKS = [
  { x: 26.75, y: 5.75, w: 10.5, h: 10.5, rx: 2.8, rotate: 'rotate(45 32 11)', delay: '0ms', accent: false },
  { x: 8.5, y: 17.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(-45 18.5 22.5)', delay: '55ms', accent: false },
  { x: 35.5, y: 17.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(45 45.5 22.5)', delay: '110ms', accent: false },
  { x: 26.75, y: 26.75, w: 10.5, h: 10.5, rx: 2.8, rotate: 'rotate(45 32 32)', delay: '165ms', accent: true },
  { x: 8.5, y: 36.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(45 18.5 41.5)', delay: '220ms', accent: false },
  { x: 35.5, y: 36.25, w: 20, h: 10.5, rx: 3, rotate: 'rotate(-45 45.5 41.5)', delay: '275ms', accent: false },
  { x: 26.75, y: 47.75, w: 10.5, h: 10.5, rx: 2.8, rotate: 'rotate(45 32 53)', delay: '330ms', accent: false },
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
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-white text-slate-900 transition-all duration-400 ease-out dark:bg-[#0b0d11] dark:text-white ${
        exiting ? 'pointer-events-none scale-[1.015] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Subtle architectural top radial wash on pure white canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_45%_at_50%_38%,rgba(26,115,232,0.06),transparent_70%)] dark:bg-[radial-gradient(ellipse_65%_45%_at_50%_38%,rgba(0,184,244,0.09),transparent_70%)]"
      />

      <div className="animate-cloudx-lockup relative flex flex-col items-center select-none">
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Framed CloudX mark with live kinetic orbital arc & light sweep */}
          <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_12px_30px_-10px_rgba(15,23,42,0.12)] sm:h-24 sm:w-24 dark:border-white/10 dark:bg-[#13161d] dark:shadow-[0_14px_34px_-12px_rgba(0,0,0,0.6)]">
            <svg
              viewBox="0 0 80 80"
              fill="none"
              aria-hidden="true"
              className="animate-cloudx-orbit pointer-events-none absolute inset-0.5 h-[calc(100%-4px)] w-[calc(100%-4px)]"
            >
              <circle
                cx="40"
                cy="40"
                r="34"
                stroke="#e2e8f0"
                strokeWidth="1.5"
                className="dark:stroke-white/10"
              />
              <circle
                cx="40"
                cy="40"
                r="34"
                stroke="#1a73e8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="48 166"
                className="dark:stroke-[#00B8F4]"
              />
            </svg>
            <div
              aria-hidden="true"
              className="animate-cloudx-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-sky-500/12 to-transparent dark:via-white/10"
            />
            <svg
              viewBox="4 2 56 60"
              fill="none"
              className="relative h-9 w-9 text-slate-900 sm:h-11 sm:w-11 dark:text-white"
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
          </div>

          <div className="flex flex-col">
            <span className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Cloud<span className="text-[#1a73e8] dark:text-[#00B8F4]">X</span>
            </span>
            <span className="mt-0.5 text-[11px] font-semibold tracking-[0.2em] text-slate-500 uppercase dark:text-slate-400">
              Multi-Cloud Platform
            </span>
          </div>
        </div>

        {/* Precision horizontal progress track */}
        <div className="mt-9 w-56 space-y-2.5 sm:w-64">
          <div className="relative h-[3px] w-full overflow-hidden rounded-sm bg-slate-100 dark:bg-white/10">
            <div
              className="animate-cloudx-progress relative h-full w-full rounded-sm bg-gradient-to-r from-slate-900 via-[#1a73e8] to-[#00B8F4] dark:from-[#2563eb] dark:via-[#00B8F4] dark:to-cyan-300"
              style={{ animationDuration: `${durationMs}ms` }}
            >
              <span
                aria-hidden="true"
                className="animate-cloudx-sheen absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/75 to-transparent"
              />
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1a73e8] opacity-75 dark:bg-[#00B8F4]" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1a73e8] dark:bg-[#00B8F4]" />
            </span>
            <p className="text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
              One Platform. All Your Clouds.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
