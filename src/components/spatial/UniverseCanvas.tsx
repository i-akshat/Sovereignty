import React, { useCallback, useEffect, useRef, useState } from 'react';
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

function InitialCompileReadiness() {
  const { gl, invalidate } = useThree();
  const setRendererReady = useSceneStore((state) => state.setRendererReady);
  const frames = useRef(0);
  const completed = useRef(false);

  useFrame(() => {
    if (completed.current) return;
    frames.current += 1;
    if ((gl.info.programs?.length ?? 0) > 0) {
      completed.current = true;
      setRendererReady(true);
      return;
    }
    if (frames.current < 3 && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => invalidate());
    }
  });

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
  const setRendererReady = useSceneStore((state) => state.setRendererReady);
  const setEffectiveQuality = useSceneStore((state) => state.setEffectiveQuality);
  const quality = qualityPreference === 'auto' ? effectiveQuality : qualityPreference;
  const dpr = quality === 'high' ? [1, 1.5] as [number, number] : quality === 'medium' ? [1, 1.25] as [number, number] : 0.85;
  const [documentVisible, setDocumentVisible] = useState(() => typeof document === 'undefined' || !document.hidden);

  useEffect(() => {
    const update = () => setDocumentVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useEffect(() => {
    if (qualityPreference !== 'auto' || typeof navigator === 'undefined') return;
    type BatteryLike = {
      charging: boolean;
      level: number;
      addEventListener: (event: 'chargingchange' | 'levelchange', callback: () => void) => void;
      removeEventListener: (event: 'chargingchange' | 'levelchange', callback: () => void) => void;
    };
    const batteryNavigator = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> };
    let battery: BatteryLike | null = null;
    let limited = false;
    const applyBatteryPreference = () => {
      if (!battery) return;
      const shouldLimit = !battery.charging && battery.level <= 0.18;
      if (shouldLimit === limited) return;
      limited = shouldLimit;
      const store = useSceneStore.getState();
      if (shouldLimit) store.setEffectiveQuality('low');
      else if (store.effectiveQuality === 'low') setEffectiveQuality('medium');
    };
    void batteryNavigator.getBattery?.().then((value) => {
      battery = value;
      value.addEventListener('chargingchange', applyBatteryPreference);
      value.addEventListener('levelchange', applyBatteryPreference);
      applyBatteryPreference();
    }).catch(() => {});
    return () => {
      battery?.removeEventListener('chargingchange', applyBatteryPreference);
      battery?.removeEventListener('levelchange', applyBatteryPreference);
    };
  }, [qualityPreference, setEffectiveQuality]);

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
    setRendererReady(false);
  }, [setWebglAvailable, setRendererReady]);

  if (!enabled) return null;

  return (
    <Canvas
      className="universe-canvas"
      eventSource={eventSource}
      eventPrefix="client"
      frameloop={sceneActive && documentVisible && !reducedMotion ? 'always' : 'demand'}
      dpr={dpr}
      gl={{ alpha: true, antialias: quality !== 'low', powerPreference: 'low-power' }}
      onCreated={handleCreated}
      fallback={<div className="universe-canvas-fallback">3D is unavailable in this browser.</div>}
    >
      <CanvasWakeEvents />
      <PerformanceTelemetry />
      <InitialCompileReadiness />
      <View.Port />
    </Canvas>
  );
};

export default UniverseCanvas;
