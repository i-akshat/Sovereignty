import { create } from 'zustand';

export type QualityTier = 'auto' | 'high' | 'medium' | 'low';
export type ScenePlace = 'home' | 'observatory' | 'journal' | 'library' | 'atlas' | 'archive' | 'studio' | 'publish' | 'settings' | 'vault' | 'insights';
export type SceneMood = 'still' | 'clear' | 'warm' | 'night';
export type SceneTime = 'morning' | 'day' | 'evening' | 'night';

interface SceneStore {
  place: ScenePlace;
  mood: SceneMood;
  timeOfDay: SceneTime;
  isTyping: boolean;
  vaultOpen: boolean;
  qualityPreference: QualityTier;
  effectiveQuality: Exclude<QualityTier, 'auto'>;
  reducedMotion: boolean;
  sceneActive: boolean;
  webglAvailable: boolean;
  rendererReady: boolean;
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  memoryProgress: number;
  insightProgress: number;
  homeScroll: number;
  openingProgress: number;
  setPlace: (place: ScenePlace) => void;
  setMood: (mood: SceneMood) => void;
  setTimeOfDay: (time: SceneTime) => void;
  setTyping: (isTyping: boolean) => void;
  setVaultOpen: (vaultOpen: boolean) => void;
  setQualityPreference: (quality: QualityTier) => void;
  setEffectiveQuality: (quality: Exclude<QualityTier, 'auto'>) => void;
  setReducedMotion: (reduced: boolean) => void;
  setSceneActive: (active: boolean) => void;
  setWebglAvailable: (available: boolean) => void;
  setRendererReady: (ready: boolean) => void;
  setPerformance: (metrics: Pick<SceneStore, 'fps' | 'drawCalls' | 'triangles' | 'geometries' | 'textures'>) => void;
  setMemoryProgress: (progress: number) => void;
  setInsightProgress: (progress: number) => void;
  setHomeScroll: (progress: number) => void;
  setOpeningProgress: (progress: number) => void;
}

export const useSceneStore = create<SceneStore>((set) => ({
  place: 'home',
  mood: 'still',
  timeOfDay: 'day',
  isTyping: false,
  vaultOpen: false,
  qualityPreference: 'auto',
  effectiveQuality: 'medium',
  reducedMotion: false,
  sceneActive: false,
  webglAvailable: false,
  rendererReady: false,
  fps: 0,
  drawCalls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
  memoryProgress: 0,
  insightProgress: 0,
  homeScroll: 0,
  openingProgress: 0,
  setPlace: (place) => set({ place }),
  setMood: (mood) => set({ mood }),
  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
  setTyping: (isTyping) => set({ isTyping }),
  setVaultOpen: (vaultOpen) => set({ vaultOpen }),
  setQualityPreference: (qualityPreference) => set({ qualityPreference }),
  setEffectiveQuality: (effectiveQuality) => set({ effectiveQuality }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setSceneActive: (sceneActive) => set({ sceneActive }),
  setWebglAvailable: (webglAvailable) => set({ webglAvailable }),
  setRendererReady: (rendererReady) => set({ rendererReady }),
  setPerformance: (metrics) => set(metrics),
  setMemoryProgress: (memoryProgress) => set({ memoryProgress }),
  setInsightProgress: (insightProgress) => set({ insightProgress }),
  setHomeScroll: (homeScroll) => set({ homeScroll }),
  setOpeningProgress: (openingProgress) => set({ openingProgress }),
}));

export function scenePlaceForPath(pathname: string): ScenePlace {
  const route = pathname.split('/').filter(Boolean)[0];
  if (!route) return 'home';
  const known: ScenePlace[] = ['journal', 'library', 'atlas', 'archive', 'studio', 'observatory', 'publish', 'settings', 'vault', 'insights'];
  return known.includes(route as ScenePlace) ? (route as ScenePlace) : 'home';
}
