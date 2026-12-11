import React, { useCallback, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { View } from '@react-three/drei';
import { useSceneStore, type QualityTier } from '../../store/sceneStore';

interface UniverseCanvasProps {
  eventSource: React.RefObject<HTMLElement | null>;
  qualityPreference: QualityTier;
  reducedMotion: boolean;
  enabled: boolean;
}

const QUALITY_ORDER = ['low', 'medium', 'high'] as const;

function PerformanceTelemetry() {
  const setPerformance = useSceneStore((state) => state.setPerformance);
  const frameCount = useRef(0);
  const windowStart = useRef(0);
  const poorWindows = useRef(0);
  const goodWindows = useRef(0);

  useFrame(({ gl }) => {
    const now = performance.now();
    frameCount.current += 1;
    if (!windowStart.current) windowStart.current = now;
    const elapsed = now - windowStart.current;
    if (elapsed < 1000) return;

    const fps = Math.round((frameCount.current * 1000) / elapsed);
    frameCount.current = 0;
    windowStart.current = now;
    setPerformance({
      fps,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
    });

    const store = useSceneStore.getState();
    if (store.qualityPreference !== 'auto') return;
    poorWindows.current = fps < 38 ? poorWindows.current + 1 : 0;
    goodWindows.current = fps > 54 ? goodWindows.current + 1 : 0;
    const currentIndex = QUALITY_ORDER.indexOf(store.effectiveQuality);
    if (poorWindows.current >= 2 && currentIndex > 0) {
      store.setEffectiveQuality(QUALITY_ORDER[currentIndex - 1]);
      poorWindows.current = 0;
      goodWindows.current = 0;
    } else if (goodWindows.current >= 4 && currentIndex < QUALITY_ORDER.length - 1) {
      store.setEffectiveQuality(QUALITY_ORDER[currentIndex + 1]);
      poorWindows.current = 0;
      goodWindows.current = 0;
    }
  });

  return null;
}

function CanvasWakeEvents() {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const wake = () => invalidate();
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake, { passive: true });
    return () => {
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
    };
  }, [invalidate]);
  return null;
}

export const UniverseCanvas: React.FC<UniverseCanvasProps> = ({
  eventSource,
  qualityPreference,
  reducedMotion,
  enabled,
}) => {
  const effectiveQuality = useSceneStore((state) => state.effectiveQuality);
  const sceneActive = useSceneStore((state) => state.sceneActive);
  const setQualityPreference = useSceneStore((state) => state.setQualityPreference);
  const setReducedMotion = useSceneStore((state) => state.setReducedMotion);
  const setWebglAvailable = useSceneStore((state) => state.setWebglAvailable);
  const quality = qualityPreference === 'auto' ? effectiveQuality : qualityPreference;
  const dpr = quality === 'high' ? [1, 1.5] as [number, number] : quality === 'medium' ? [1, 1.25] as [number, number] : 0.85;

  useEffect(() => {
    setQualityPreference(qualityPreference);
    if (qualityPreference !== 'auto') {
      useSceneStore.getState().setEffectiveQuality(qualityPreference);
    }
  }, [qualityPreference, setQualityPreference]);

  useEffect(() => setReducedMotion(reducedMotion), [reducedMotion, setReducedMotion]);

  const handleCreated = useCallback(({ gl }: { gl: import('three').WebGLRenderer }) => {
    gl.setClearColor(0x000000, 0);
    setWebglAvailable(true);
  }, [setWebglAvailable]);

  if (!enabled) return null;

  return (
    <Canvas
      className="universe-canvas"
      eventSource={eventSource}
      eventPrefix="client"
      frameloop={sceneActive && !reducedMotion ? 'always' : 'demand'}
      dpr={dpr}
      gl={{ alpha: true, antialias: quality !== 'low', powerPreference: 'low-power' }}
      onCreated={handleCreated}
      fallback={<div className="universe-canvas-fallback">3D is unavailable in this browser.</div>}
    >
      <CanvasWakeEvents />
      <PerformanceTelemetry />
      <View.Port />
    </Canvas>
  );
};

export default UniverseCanvas;
