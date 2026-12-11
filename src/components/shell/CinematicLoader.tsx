import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Feather } from 'lucide-react';

interface CinematicLoaderProps {
  ready: boolean;
  fontsReady: boolean;
  rendererReady: boolean;
  requiresRenderer: boolean;
  reducedMotion: boolean;
  introSeen: boolean;
  forceReplay?: boolean;
  onComplete: () => void;
}

const PHASES = [
  'Opening your journal…',
  'Setting the type…',
  'Preparing the room…',
  'Your journal is ready',
];

export const CinematicLoader: React.FC<CinematicLoaderProps> = ({
  ready,
  fontsReady,
  rendererReady,
  requiresRenderer,
  reducedMotion,
  introSeen,
  forceReplay = false,
  onComplete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<SVGSVGElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);

  const [progress, setProgress] = useState(0);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const finishedRef = useRef(false);
  const progressRef = useRef({ value: 0 });
  const dismissRef = useRef<() => void>(() => {});

  const dismiss = React.useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const el = containerRef.current;
    if (!el || reducedMotion) {
      onComplete();
      return;
    }
    gsap.to(el, {
      opacity: 0,
      scale: 1.03,
      duration: 0.6,
      ease: 'power3.inOut',
      onComplete,
    });
  }, [onComplete, reducedMotion]);
  dismissRef.current = dismiss;

  const targetProgress = (ready ? 35 : 0) + (fontsReady ? 25 : 0) + (!requiresRenderer || rendererReady ? 40 : 0);
  const targetPhase = !ready ? 0 : !fontsReady ? 1 : requiresRenderer && !rendererReady ? 2 : 3;

  useEffect(() => {
    // Skip repeat visits unless the person explicitly replays the opening.
    if (reducedMotion || (introSeen && !forceReplay)) {
      onComplete();
      return;
    }

    const ctx = gsap.context(() => {
      if (sealRef.current) {
        gsap.fromTo(
          sealRef.current,
          { scale: 0.84, opacity: 0, rotate: -18 },
          { scale: 1, opacity: 1, rotate: 0, duration: 1.15, ease: 'power3.out' },
        );
        const rings = sealRef.current.querySelectorAll('.astrolabe-ring');
        gsap.to(rings, {
          rotation: 360,
          transformOrigin: '50% 50%',
          duration: 18,
          repeat: -1,
          ease: 'none',
        });
      }
      if (titleRef.current) {
        gsap.fromTo(
          titleRef.current,
          { opacity: 0, y: 18, letterSpacing: '0.45em' },
          { opacity: 1, y: 0, letterSpacing: '0.28em', duration: 1.1, delay: 0.25, ease: 'power3.out' },
        );
      }
      if (ruleRef.current) {
        gsap.fromTo(
          ruleRef.current,
          { scaleX: 0, opacity: 0 },
          { scaleX: 1, opacity: 0.85, duration: 0.9, delay: 0.45, ease: 'power2.out' },
        );
      }
      if (subtitleRef.current) {
        gsap.fromTo(
          subtitleRef.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.85, delay: 0.65, ease: 'power2.out' },
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion, introSeen, forceReplay]);

  useEffect(() => {
    if (reducedMotion || (introSeen && !forceReplay)) return;
    setPhaseIdx(targetPhase);
    const tween = gsap.to(progressRef.current, {
      value: targetProgress,
      duration: targetProgress > progressRef.current.value ? 0.55 : 0.25,
      ease: 'power2.inOut',
      onUpdate: () => setProgress(Math.round(progressRef.current.value)),
      onComplete: () => {
        if (targetProgress === 100) window.setTimeout(() => dismissRef.current(), 280);
      },
    });
    const hardCap = window.setTimeout(() => {
      setProgress(100);
      setPhaseIdx(3);
      dismissRef.current();
    }, 12_000);
    return () => {
      tween.kill();
      window.clearTimeout(hardCap);
    };
  }, [targetProgress, targetPhase, reducedMotion, introSeen, forceReplay]);

  if (reducedMotion) return null;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Entering Sovereignty"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 bg-[#101512] text-[#efeee6] overflow-hidden select-none"
    >
      {/* A quiet wash of the journal's clay accent. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(189, 139, 110, 0.12) 0%, rgba(132, 161, 145, 0.045) 38%, rgba(16, 21, 18, 1) 75%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-lg w-full">
        {/* Bespoke Astrolabe & Bound Tome Seal */}
        <svg
          ref={sealRef}
          viewBox="0 0 180 180"
          className="w-28 h-28 sm:w-36 sm:h-36 mb-7"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="90"
            cy="90"
            r="78"
            stroke="#bd8b6e"
            strokeOpacity="0.28"
            strokeWidth="0.9"
            strokeDasharray="3 5"
            className="astrolabe-ring"
          />
          <circle cx="90" cy="90" r="64" stroke="#d5a48a" strokeOpacity="0.65" strokeWidth="1.2" />
          <ellipse
            cx="90"
            cy="90"
            rx="28"
            ry="64"
            stroke="#91a582"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
          <ellipse
            cx="90"
            cy="90"
            rx="64"
            ry="24"
            stroke="#91a582"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <line x1="90" y1="8" x2="90" y2="26" stroke="#d5a48a" strokeWidth="1.2" />
          <line x1="90" y1="154" x2="90" y2="172" stroke="#d5a48a" strokeWidth="1.2" />
          <line x1="8" y1="90" x2="26" y2="90" stroke="#d5a48a" strokeWidth="1.2" />
          <line x1="154" y1="90" x2="172" y2="90" stroke="#d5a48a" strokeWidth="1.2" />
          {/* Central Codex glyph */}
          <rect
            x="76"
            y="71"
            width="28"
            height="38"
            rx="2"
            fill="#1b241e"
            stroke="#d5a48a"
            strokeWidth="1.2"
          />
          <line x1="82" y1="71" x2="82" y2="109" stroke="#bd8b6e" strokeWidth="1.2" />
          <circle cx="93" cy="90" r="3" fill="#d5a48a" />
        </svg>

        <div
          ref={titleRef}
          className="font-display text-4xl sm:text-6xl font-medium tracking-[-0.04em] text-[#efeee6]"
        >
          Sovereignty
        </div>

        <div
          ref={ruleRef}
          className="w-48 sm:w-64 h-px my-4 bg-gradient-to-r from-transparent via-[#bd8b6e] to-transparent"
        />

        <p
          ref={subtitleRef}
          className="font-editorial italic text-sm sm:text-base text-[#B7AE9E] tracking-wide"
        >
          A private place to write, keep, and return.
        </p>

        {/* Progress Meter */}
        <div className="mt-9 w-56 sm:w-64 space-y-2">
          <div className="h-[2px] w-full bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#bd8b6e] transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[#858d82]">
            <span>{PHASES[phaseIdx]}</span>
            <span className="text-[#d5a48a]">{String(progress).padStart(2, '0')}%</span>
          </div>
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="mt-7 inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#bd8b6e]/35 bg-[#bd8b6e]/10 text-[11px] tracking-[0.08em] text-[#d5a48a] hover:bg-[#bd8b6e]/20 transition-colors cursor-pointer"
        >
          <Feather className="w-3 h-3" />
          Enter Sanctuary
        </button>
      </div>
    </div>
  );
};
