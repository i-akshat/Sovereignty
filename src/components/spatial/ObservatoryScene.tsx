import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Journal, LibraryDoc, Project } from '../../types/sovereignty';

export interface SpatialSelection {
  kind: 'journal' | 'doc' | 'project';
  id: string;
  title: string;
  subtitle: string;
  route: string;
}

interface ObservatorySceneProps {
  journals: Journal[];
  docs: LibraryDoc[];
  projects: Project[];
  entryCounts: Record<string, number>;
  reducedMotion: boolean;
  theme: 'dark' | 'light';
  onSelect: (item: SpatialSelection) => void;
}

const CentralAstrolabe: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const outerRing = useRef<THREE.Mesh>(null);
  const innerRing = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    if (outerRing.current) outerRing.current.rotation.y += delta * 0.14;
    if (innerRing.current) innerRing.current.rotation.x += delta * 0.1;
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Core warm sphere */}
      <mesh>
        <sphereGeometry args={[0.45, 24, 24]} />
        <meshStandardMaterial
          color="#DFC088"
          emissive="#8F6831"
          emissiveIntensity={0.45}
          roughness={0.25}
          metalness={0.75}
        />
      </mesh>
      {/* Outer meridian ring */}
      <mesh ref={outerRing} rotation={[Math.PI / 5, 0, 0]}>
        <torusGeometry args={[1.05, 0.022, 12, 64]} />
        <meshStandardMaterial color="#C8A263" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Inner meridian ring */}
      <mesh ref={innerRing} rotation={[0, Math.PI / 3, Math.PI / 6]}>
        <torusGeometry args={[0.78, 0.018, 12, 54]} />
        <meshStandardMaterial color="#B68D52" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Architectural pedestal */}
      <mesh position={[0, -1.35, 0]}>
        <cylinderGeometry args={[1.6, 1.9, 0.16, 40]} />
        <meshStandardMaterial color="#1C1C23" metalness={0.3} roughness={0.8} />
      </mesh>
    </group>
  );
};

const JournalVolumeMesh: React.FC<{
  journal: Journal;
  position: [number, number, number];
  count: number;
  onSelect: (item: SpatialSelection) => void;
}> = ({ journal, position, count, onSelect }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = React.useState(false);

  const height = Math.min(1.5, 0.78 + count * 0.08);
  const angleToCenter = Math.atan2(position[0], position[2]);

  return (
    <group position={position} rotation={[0, angleToCenter, 0]}>
      <mesh
        ref={meshRef}
        scale={hovered ? 1.12 : 1}
        onClick={(e) => {
          e.stopPropagation();
          onSelect({
            kind: 'journal',
            id: journal.id,
            title: journal.name,
            subtitle: `Journal Volume · ${count} ${count === 1 ? 'entry' : 'entries'}`,
            route: `/journal/${journal.id}`,
          });
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <boxGeometry args={[0.56, height, 0.14]} />
        <meshStandardMaterial
          color={journal.accentColor || '#C8A263'}
          roughness={0.45}
          metalness={0.25}
        />
      </mesh>
      {hovered && (
        <Html distanceFactor={8} position={[0, height / 2 + 0.35, 0]} center>
          <div className="px-2.5 py-1 rounded bg-[#121216]/90 border border-[#C8A263]/40 text-[#F2ECE1] text-[11px] whitespace-nowrap shadow-md pointer-events-none">
            {journal.name}
          </div>
        </Html>
      )}
    </group>
  );
};

export const ObservatoryScene: React.FC<ObservatorySceneProps> = ({
  journals,
  docs,
  projects,
  entryCounts,
  reducedMotion,
  theme,
  onSelect,
}) => {
  const journalPositions = useMemo(() => {
    return journals.slice(0, 12).map((j, idx, arr) => {
      const angle = (idx / Math.max(1, arr.length)) * Math.PI * 2;
      const radius = 2.65;
      return {
        journal: j,
        pos: [
          Math.cos(angle) * radius,
          Math.sin(idx * 1.1) * 0.25,
          Math.sin(angle) * radius,
        ] as [number, number, number],
      };
    });
  }, [journals]);

  const knowledgeNodes = useMemo(() => {
    const items: Array<{
      kind: 'doc' | 'project';
      id: string;
      title: string;
      subtitle: string;
      route: string;
      color: string;
      pos: [number, number, number];
    }> = [];

    docs.slice(0, 10).forEach((d, idx) => {
      const angle = (idx / 10) * Math.PI * 2 + 0.4;
      const r = 3.9;
      items.push({
        kind: 'doc',
        id: d.id,
        title: d.title,
        subtitle: `Library · ${d.kind}`,
        route: `/library?doc=${d.id}`,
        color: '#7899B2',
        pos: [Math.cos(angle) * r, 0.9 + (idx % 3) * 0.35, Math.sin(angle) * r],
      });
    });

    projects.slice(0, 6).forEach((p, idx) => {
      const angle = (idx / 6) * Math.PI * 2 + 0.8;
      const r = 4.35;
      items.push({
        kind: 'project',
        id: p.id,
        title: p.title,
        subtitle: `Studio · ${p.status}`,
        route: `/studio?project=${p.id}`,
        color: '#7DA689',
        pos: [Math.cos(angle) * r, -0.75 + (idx % 2) * 0.3, Math.sin(angle) * r],
      });
    });

    return items;
  }, [docs, projects]);

  const bgColor = theme === 'dark' ? '#0B0B0E' : '#E7E0D3';

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 3.6, 7.2], fov: 46 }}
      gl={{ antialias: true, powerPreference: 'default' }}
    >
      <color attach="background" args={[bgColor]} />
      <ambientLight intensity={theme === 'dark' ? 0.65 : 0.95} />
      <pointLight position={[4, 6, 4]} intensity={1.8} color="#F7E3BE" />
      <pointLight position={[-5, 2, -4]} intensity={0.9} color="#7899B2" />

      <CentralAstrolabe reducedMotion={reducedMotion} />

      {/* Subtle architectural orbital guides */}
      <Line
        points={Array.from({ length: 65 }, (_, i) => {
          const a = (i / 64) * Math.PI * 2;
          return [Math.cos(a) * 2.65, -0.2, Math.sin(a) * 2.65] as [number, number, number];
        })}
        color="#C8A263"
        opacity={0.28}
        transparent
        lineWidth={1}
      />

      {journalPositions.map(({ journal, pos }) => (
        <JournalVolumeMesh
          key={journal.id}
          journal={journal}
          position={pos}
          count={entryCounts[journal.id] ?? 0}
          onSelect={onSelect}
        />
      ))}

      {knowledgeNodes.map((node) => (
        <group key={node.id} position={node.pos}>
          <mesh
            onClick={(e) => {
              e.stopPropagation();
              onSelect({
                kind: node.kind,
                id: node.id,
                title: node.title,
                subtitle: node.subtitle,
                route: node.route,
              });
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <octahedronGeometry args={[0.19, 0]} />
            <meshStandardMaterial color={node.color} roughness={0.35} metalness={0.5} />
          </mesh>
          <Line
            points={[
              [0, 0, 0],
              [-node.pos[0] * 0.72, -node.pos[1] * 0.72, -node.pos[2] * 0.72],
            ]}
            color={node.color}
            opacity={0.2}
            transparent
            lineWidth={1}
          />
        </group>
      ))}

      <OrbitControls
        enablePan={false}
        minDistance={3.8}
        maxDistance={11}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.35}
      />
    </Canvas>
  );
};

export default ObservatoryScene;
