import React, { useEffect, useMemo, useRef } from 'react';
import { View } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import type { JournalEntry } from '../../types/sovereignty';
import { useSceneStore } from '../../store/sceneStore';

const MOOD_COLORS: Record<string, string> = {
  calm: '#a7ad9b', bright: '#d6a36b', grateful: '#b8bb8a', tender: '#c58f81',
  anxious: '#a5937f', heavy: '#7c8181', hopeful: '#c8aa78', mixed: '#a98770',
};

function MemoryObjects({ entries, onSelect }: { entries: JournalEntry[]; onSelect: (entry: JournalEntry) => void }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => [...entries]
    .filter((entry) => !entry.vaulted)
    .sort((a, b) => a.entryDate.localeCompare(b.entryDate))
    .slice(-240), [entries]);
  const geometry = useMemo(() => new RoundedBoxGeometry(0.9, 0.045, 0.62, 3, 0.04), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const object = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const hover = useRef(-1);

  React.useLayoutEffect(() => {
    if (!mesh.current) return;
    data.forEach((entry, index) => {
      const progress = data.length < 2 ? 0 : index / (data.length - 1);
      object.position.set(Math.sin(progress * Math.PI * 2) * 1.38, Math.cos(index * 0.43) * 0.46, -progress * 30);
      object.rotation.set(Math.sin(index * 0.15) * 0.09, Math.cos(index * 0.17) * 0.17, Math.sin(index * 0.3) * 0.13);
      object.scale.set(0.52 + Math.min(0.95, Math.log1p(entry.wordCount) / 7), 1, 0.7 + Math.min(0.25, entry.wordCount / 1600));
      object.updateMatrix();
      mesh.current!.setMatrixAt(index, object.matrix);
      mesh.current!.setColorAt(index, color.set(MOOD_COLORS[entry.mood ?? ''] ?? '#9e7b62'));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [color, data, object]);
  useEffect(() => () => { document.body.style.cursor = ''; }, []);

  useFrame(({ camera }) => {
    const progress = useSceneStore.getState().memoryProgress;
    const targetZ = 5 - progress * 29;
    camera.position.x += (Math.sin(progress * Math.PI * 2) * 0.35 - camera.position.x) * 0.035;
    camera.position.y += (0.5 - camera.position.y) * 0.035;
    camera.position.z += (targetZ - camera.position.z) * 0.035;
    camera.lookAt(0, 0, camera.position.z - 5.2);
  });

  return (
    <>
      <color attach="background" args={['#151412']} />
      <fog attach="fog" args={['#151412', 10, 38]} />
      <ambientLight intensity={1.3} color="#e7d7c5" />
      <directionalLight position={[2, 5, 4]} intensity={2.1} color="#e8b991" />
      <directionalLight position={[-3, 2, -5]} intensity={0.65} color="#89917e" />
      <instancedMesh
        ref={mesh}
        args={[geometry, undefined, data.length]}
        castShadow={false}
        receiveShadow={false}
        onPointerOver={(event) => { if (event.instanceId != null) hover.current = event.instanceId; document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { hover.current = -1; document.body.style.cursor = ''; }}
        onClick={(event) => {
          event.stopPropagation();
          if (event.instanceId != null) onSelect(data[event.instanceId]);
        }}
      >
        <meshStandardMaterial roughness={0.82} metalness={0.025} />
      </instancedMesh>
    </>
  );
}

export const ArchiveMemoryView: React.FC<{
  entries: JournalEntry[];
  onSelect: (entry: JournalEntry) => void;
}> = ({ entries, onSelect }) => (
  <View className="spatial-view archive-memory-view">
    <MemoryObjects entries={entries} onSelect={onSelect} />
  </View>
);

export default ArchiveMemoryView;
