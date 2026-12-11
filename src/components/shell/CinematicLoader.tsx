import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Sparkles } from 'lucide-react';

interface CinematicLoaderProps {
  ready: boolean;
  reducedMotion: boolean;
  introSeen: boolean;
  forceReplay?: boolean;
  onComplete: () => void;
}

const PHASES = [
  'Unsealing local sanctuary...',
  'Aligning personal meridian...',
  'Illuminating archival volumes...',
  'Entering Sovereignty',
];

export const CinematicLoader: React.FC<CinematicLoaderProps> = ({
  ready,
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

  const dismiss = () => {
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
  };

  useEffect(() => {
    // Respect reduced motion or repeat visits unless user explicitly replays
    if (reducedMotion) {
      onComplete();
      return;
    }

    const isShortRepeat = introSeen && !forceReplay;
    const duration = isShortRepeat ? 0.65 : 2.1;

    const ctx = gsap.context(() => {
      const counter = { val: 0 };

      gsap.to(counter, {
        val: 100,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => {
          const v = Math.round(counter.val);
          setProgress(v);
          if (v < 30) setPhaseIdx(0);
          else if (v < 65) setPhaseIdx(1);
          else if (v < 95) setPhaseIdx(2);
          else setPhaseIdx(3);
        },
        onComplete: () => {
          if (ready) {
            window.setTimeout(dismiss, isShortRepeat ? 120 : 280);
          }
        },
      });

      if (!isShortRepeat) {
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
      }
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion, introSeen, forceReplay]);

  // If hydration finished after the timer, dismiss smoothly
  useEffect(() => {
    if (ready && progress >= 100 && !finishedRef.current) {
      const id = window.setTimeout(dismiss, 180);
      return () => window.clearTimeout(id);
    }
  }, [ready, progress]);

  if (reducedMotion) return null;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Entering Sovereignty"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 bg-[#060609] text-[#F4EEE3] overflow-hidden select-none"
    >
      {/* Candlelit radial obsidian ambiance */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(200, 162, 99, 0.16) 0%, rgba(120, 153, 178, 0.05) 38%, rgba(6, 6, 9, 1) 75%)',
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
            stroke="#C8A263"
            strokeOpacity="0.28"
            strokeWidth="0.9"
            strokeDasharray="3 5"
            className="astrolabe-ring"
          />
          <circle cx="90" cy="90" r="64" stroke="#DFC088" strokeOpacity="0.65" strokeWidth="1.2" />
          <ellipse
            cx="90"
            cy="90"
            rx="28"
            ry="64"
            stroke="#B68D52"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
          <ellipse
            cx="90"
            cy="90"
            rx="64"
            ry="24"
            stroke="#B68D52"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <line x1="90" y1="8" x2="90" y2="26" stroke="#DFC088" strokeWidth="1.2" />
          <line x1="90" y1="154" x2="90" y2="172" stroke="#DFC088" strokeWidth="1.2" />
          <line x1="8" y1="90" x2="26" y2="90" stroke="#DFC088" strokeWidth="1.2" />
          <line x1="154" y1="90" x2="172" y2="90" stroke="#DFC088" strokeWidth="1.2" />
          {/* Central Codex glyph */}
          <rect
            x="76"
            y="71"
            width="28"
            height="38"
            rx="2"
            fill="#14141B"
            stroke="#DFC088"
            strokeWidth="1.2"
          />
          <line x1="82" y1="71" x2="82" y2="109" stroke="#C8A263" strokeWidth="1.2" />
          <circle cx="93" cy="90" r="3" fill="#DFC088" />
        </svg>

        <div
          ref={titleRef}
          className="font-display text-3xl sm:text-5xl font-medium uppercase tracking-[0.28em] text-[#F4EEE3] pl-[0.28em]"
        >
          SOVEREIGNTY
        </div>

        <div
          ref={ruleRef}
          className="w-48 sm:w-64 h-px my-4 bg-gradient-to-r from-transparent via-[#C8A263] to-transparent"
        />

        <p
          ref={subtitleRef}
          className="font-editorial italic text-sm sm:text-base text-[#B7AE9E] tracking-wide"
        >
          A private universe for thought, memory, and craft
        </p>

        {/* Progress Meter */}
        <div className="mt-9 w-56 sm:w-64 space-y-2">
          <div className="h-[2px] w-full bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#8F6831] via-[#DFC088] to-[#C8A263] transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[#8E8577]">
            <span>{PHASES[phaseIdx]}</span>
            <span className="text-[#DFC088]">{String(progress).padStart(2, '0')}%</span>
          </div>
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="mt-7 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#C8A263]/35 bg-[#C8A263]/10 text-[11px] uppercase tracking-[0.16em] text-[#DFC088] hover:bg-[#C8A263]/20 transition-colors cursor-pointer"
        >
          <Sparkles className="w-3 h-3" />
          Enter Sanctuary
        </button>
      </div>
    </div>
  );
};
