import React, { useMemo, useRef } from 'react';
import { View } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { JournalEntry } from '../../types/sovereignty';
import { useSceneStore } from '../../store/sceneStore';

const MOOD_HEIGHT: Record<string, number> = {
  calm: 0.2, bright: 0.82, grateful: 0.65, tender: 0.45,
  anxious: -0.18, heavy: -0.5, hopeful: 0.7, mixed: 0.05,
};
const MOOD_COLOR: Record<string, string> = {
  calm: '#a7ad9b', bright: '#d6a36b', grateful: '#b8bb8a', tender: '#c58f81',
  anxious: '#a5937f', heavy: '#7c8181', hopeful: '#c8aa78', mixed: '#a98770',
};
const LANDSCAPE_WIDTH = 26;

function MoodLandscape({ entries }: { entries: JournalEntry[] }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const object = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const entriesByMonth = useMemo(() => {
    const buckets: JournalEntry[][] = Array.from({ length: 12 }, () => []);
    const start = new Date();
    start.setMonth(start.getMonth() - 11, 1);
    entries.forEach((entry) => {
      const date = new Date(`${entry.entryDate}T12:00:00`);
      const offset = (date.getFullYear() - start.getFullYear()) * 12 + date.getMonth() - start.getMonth();
      if (offset >= 0 && offset < 12) buckets[offset].push(entry);
    });
    return buckets;
  }, [entries]);
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(LANDSCAPE_WIDTH, 8.2, 120, 48);
    const positions = plane.attributes.position;
    const colors = new Float32Array(positions.count * 3);
    const low = new THREE.Color('#364039');
    const middle = new THREE.Color('#827d68');
    const high = new THREE.Color('#c29a74');
    for (let index = 0; index < positions.count; index += 1) {
      const x = positions.getX(index);
      const y = positions.getY(index);
      const month = Math.max(0, Math.min(11, Math.floor(((x + LANDSCAPE_WIDTH / 2) / LANDSCAPE_WIDTH) * 12)));
      const marks = entriesByMonth[month];
      const signal = marks.length
        ? marks.reduce((sum, entry) => sum + (MOOD_HEIGHT[entry.mood ?? ''] ?? 0), 0) / marks.length
        : -0.12;
      const ridge = Math.sin((x + 5) * 0.73 + month * 0.42) * 0.19 + Math.cos(y * 1.24 + month) * 0.11;
      const falloff = Math.max(0.12, 1 - Math.abs(y) / 3.3);
      const height = (signal * 0.56 + ridge) * falloff;
      positions.setZ(index, height);
      const blend = THREE.MathUtils.clamp((height + 0.7) / 1.45, 0, 1);
      const vertexColor = blend < 0.55
        ? low.clone().lerp(middle, blend / 0.55)
        : middle.clone().lerp(high, (blend - 0.55) / 0.45);
      colors[index * 3] = vertexColor.r;
      colors[index * 3 + 1] = vertexColor.g;
      colors[index * 3 + 2] = vertexColor.b;
    }
    positions.needsUpdate = true;
    plane.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    plane.computeVertexNormals();
    return plane;
  }, [entriesByMonth]);
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  const markerGeometry = useMemo(() => new THREE.SphereGeometry(0.12, 12, 10), []);
  React.useEffect(() => () => markerGeometry.dispose(), [markerGeometry]);
  const markers = useMemo(() => entries
    .filter((entry) => entry.mood)
    .sort((a, b) => a.entryDate.localeCompare(b.entryDate))
    .slice(-72), [entries]);
  const datedEntries = useMemo(() => [...entries].sort((a, b) => a.entryDate.localeCompare(b.entryDate)), [entries]);

  React.useLayoutEffect(() => {
    if (!meshRef.current) return;
    const oldest = datedEntries[0]?.entryDate ?? new Date().toISOString().slice(0, 10);
    const newest = datedEntries[datedEntries.length - 1]?.entryDate ?? oldest;
    const span = Math.max(1, new Date(`${newest}T12:00:00`).getTime() - new Date(`${oldest}T12:00:00`).getTime());
    markers.forEach((entry, index) => {
      const progress = (new Date(`${entry.entryDate}T12:00:00`).getTime() - new Date(`${oldest}T12:00:00`).getTime()) / span;
      const monthBucket = entriesByMonth.findIndex((bucket) => bucket.some((item) => item.id === entry.id));
      const moodLevel = MOOD_HEIGHT[entry.mood ?? ''] ?? 0;
      object.position.set(-11.8 + progress * 23.6, moodLevel * 0.74, 0.3 + Math.sin(monthBucket * 0.34) * 0.12);
      object.scale.setScalar(0.78 + Math.min(0.8, Math.log1p(entry.wordCount) / 8));
      object.updateMatrix();
      meshRef.current!.setMatrixAt(index, object.matrix);
      meshRef.current!.setColorAt(index, color.set(MOOD_COLOR[entry.mood ?? ''] ?? '#9e7b62'));
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [color, datedEntries, entriesByMonth, markers, object]);

  useFrame(({ camera }) => {
    const progress = useSceneStore.getState().insightProgress;
    const cameraX = -1.1 + progress * 2.2;
    camera.position.x += (cameraX - camera.position.x) * 0.035;
    camera.position.y += (3.5 + Math.sin(progress * Math.PI) * 0.8 - camera.position.y) * 0.035;
    camera.position.z += (9.4 - camera.position.z) * 0.035;
    camera.lookAt(cameraX * 0.52, 0, 0);
  });

  return (
    <>
      <fog attach="fog" args={['#171916', 9, 19]} />
      <hemisphereLight args={['#d7c9ac', '#343b32', 1.5]} />
      <directionalLight position={[-2, 7, 5]} intensity={2.1} color="#e0b48d" />
      <directionalLight position={[4, 2, -4]} intensity={0.6} color="#a3ae91" />
      <mesh geometry={geometry} position={[0, -0.65, 0]} rotation={[-0.26, 0, 0]}>
        <meshStandardMaterial vertexColors roughness={0.88} metalness={0.025} />
      </mesh>
      <instancedMesh ref={meshRef} args={[markerGeometry, undefined, markers.length]}>
        <meshStandardMaterial roughness={0.4} metalness={0.05} emissive="#211a13" emissiveIntensity={0.22} />
      </instancedMesh>
    </>
  );
}

export const InsightsSpatialView: React.FC<{ entries: JournalEntry[] }> = ({ entries }) => (
  <View className="spatial-view insights-spatial-view">
    <MoodLandscape entries={entries} />
  </View>
);

export default InsightsSpatialView;
