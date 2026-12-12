import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Feather } from 'lucide-react';
import { useSceneStore } from '../../store/sceneStore';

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
  'Unsealing personal desk…',
  'Setting editorial type…',
  'Illuminating the 3D sanctuary…',
  'Your diary is ready',
];

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      typeof window !== 'undefined' &&
        window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('webgl2')),
    );
  } catch {
    return false;
  }
}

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
  const [sceneDelayed, setSceneDelayed] = useState(false);
  const finishedRef = useRef(false);
  const progressRef = useRef({ value: 0 });
  const dismissRef = useRef<() => void>(() => {});
  const webglReadyNeeded = requiresRenderer && detectWebGL();

  const dismiss = React.useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    useSceneStore.getState().setOpeningProgress(1);
    const el = containerRef.current;
    if (!el || reducedMotion) {
      onComplete();
      return;
    }
    let exitCompleted = false;
    let fallbackTimer = 0;
    const finishExit = () => {
      if (exitCompleted) return;
      exitCompleted = true;
      window.clearTimeout(fallbackTimer);
      onComplete();
    };
    fallbackTimer = window.setTimeout(finishExit, 800);
    gsap.to(el, {
      opacity: 0,
      scale: 1.03,
      duration: 0.65,
      ease: 'power3.inOut',
      onComplete: finishExit,
    });
  }, [onComplete, reducedMotion]);
  dismissRef.current = dismiss;

  const targetProgress =
    (ready ? 38 : 0) +
    (fontsReady ? 27 : 0) +
    (!webglReadyNeeded || rendererReady ? 35 : 0);
  const targetPhase = !ready
    ? 0
    : !fontsReady
      ? 1
      : webglReadyNeeded && !rendererReady
        ? 2
        : 3;

  useEffect(() => {
    if (reducedMotion || (introSeen && !forceReplay)) {
      useSceneStore.getState().setOpeningProgress(1);
      onComplete();
      return;
    }

    const ctx = gsap.context(() => {
      if (sealRef.current) {
        gsap.fromTo(
          sealRef.current,
          { scale: 0.82, opacity: 0, rotate: -18 },
          { scale: 1, opacity: 1, rotate: 0, duration: 1.1, ease: 'power3.out' },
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
          {
            opacity: 1,
            y: 0,
            letterSpacing: '0.26em',
            duration: 1.05,
            delay: 0.2,
            ease: 'power3.out',
          },
        );
      }
      if (ruleRef.current) {
        gsap.fromTo(
          ruleRef.current,
          { scaleX: 0, opacity: 0 },
          { scaleX: 1, opacity: 0.9, duration: 0.85, delay: 0.4, ease: 'power2.out' },
        );
      }
      if (subtitleRef.current) {
        gsap.fromTo(
          subtitleRef.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.8, delay: 0.55, ease: 'power2.out' },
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
      duration: targetProgress >= 100 ? 1.15 : 0.45,
      ease: 'power2.inOut',
      onUpdate: () => {
        const nextProgress = Math.round(progressRef.current.value);
        setProgress(nextProgress);
        useSceneStore.getState().setOpeningProgress(nextProgress / 100);
      },
      onComplete: () => {
        if (targetProgress === 100) window.setTimeout(() => dismissRef.current(), 300);
      },
    });
    const sceneWaitNotice = window.setTimeout(() => {
      if (requiresRenderer && ready && fontsReady && !rendererReady) setSceneDelayed(true);
    }, 5500);
    return () => {
      tween.kill();
      window.clearTimeout(sceneWaitNotice);
    };
  }, [targetProgress, targetPhase, reducedMotion, introSeen, forceReplay, requiresRenderer, ready, fontsReady, rendererReady]);

  if (reducedMotion || (introSeen && !forceReplay)) return null;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Entering Sovereignty"
      className="opening-sequence fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(28, 23, 18, 0.5) 0%, rgba(9, 10, 11, 0.32) 74%)',
      }}
    >
      <div className="relative z-10 flex flex-col items-center text-center max-w-lg w-full text-[#F4EEE3]">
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
            r="84"
            pathLength="100"
            stroke="#D54C35"
            strokeOpacity="0.9"
            strokeWidth="1.4"
            strokeDasharray="100"
            strokeDashoffset={100 - progress}
            strokeLinecap="round"
            transform="rotate(-90 90 90)"
            className="opening-progress-orbit"
          />
          <circle
            cx="90"
            cy="90"
            r="78"
            stroke="#DFB47F"
            strokeOpacity="0.32"
            strokeWidth="0.9"
            strokeDasharray="3 5"
            className="astrolabe-ring"
          />
          <circle cx="90" cy="90" r="64" stroke="#DFB47F" strokeOpacity="0.72" strokeWidth="1.2" />
          <ellipse
            cx="90"
            cy="90"
            rx="28"
            ry="64"
            stroke="#9BAD83"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          <ellipse
            cx="90"
            cy="90"
            rx="64"
            ry="24"
            stroke="#9BAD83"
            strokeOpacity="0.38"
            strokeWidth="1"
          />
          <line x1="90" y1="8" x2="90" y2="26" stroke="#DFB47F" strokeWidth="1.2" />
          <line x1="90" y1="154" x2="90" y2="172" stroke="#DFB47F" strokeWidth="1.2" />
          <line x1="8" y1="90" x2="26" y2="90" stroke="#DFB47F" strokeWidth="1.2" />
          <line x1="154" y1="90" x2="172" y2="90" stroke="#DFB47F" strokeWidth="1.2" />
          <rect
            x="76"
            y="71"
            width="28"
            height="38"
            rx="2"
            fill="#1B241E"
            stroke="#DFB47F"
            strokeWidth="1.2"
          />
          <line x1="82" y1="71" x2="82" y2="109" stroke="#D54C35" strokeWidth="1.2" />
          <circle cx="93" cy="90" r="3" fill="#DFB47F" />
        </svg>

        <div
          ref={titleRef}
          className="font-display text-4xl sm:text-6xl font-medium uppercase tracking-[0.26em] pl-[0.26em] text-[#F4EEE3]"
        >
          Sovereignty
        </div>

        <div
          ref={ruleRef}
          className="w-48 sm:w-64 h-px my-4 bg-gradient-to-r from-transparent via-[#DFB47F] to-transparent"
        />

        <p
          ref={subtitleRef}
          className="font-editorial italic text-sm sm:text-base text-[#D3C8B8] tracking-wide"
        >
          A page for yourself. A world for what you choose to share.
        </p>

        <div className="mt-9 w-56 sm:w-64 space-y-2">
          <div className="h-[2px] w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#A37C46] via-[#DFB47F] to-[#D54C35] transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[#B2A99B]">
            <span>{PHASES[phaseIdx]}</span>
            <span className="text-[#DFB47F]">{String(progress).padStart(2, '0')}%</span>
          </div>
          {sceneDelayed && targetProgress < 100 && (
            <p className="text-xs leading-relaxed text-[#D3C8B8]">
              The 3D scene is taking a little longer. You can open your diary now; the scene can finish in the background.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="mt-7 inline-flex items-center gap-1.5 px-5 py-2 rounded-full border border-[#DFB47F]/45 bg-[#DFB47F]/12 text-[11px] uppercase tracking-[0.14em] text-[#F4EEE3] hover:bg-[#DFB47F]/24 transition-colors cursor-pointer"
        >
          <Feather className="w-3.5 h-3.5 text-[#DFB47F]" />
          Open your journal
        </button>
      </div>
    </div>
  );
};
