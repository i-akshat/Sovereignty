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
          color="#bd8b6e"
          emissive="#704d3f"
          emissiveIntensity={0.12}
          roughness={0.48}
          metalness={0.18}
        />
      </mesh>
      {/* Outer meridian ring */}
      <mesh ref={outerRing} rotation={[Math.PI / 5, 0, 0]}>
        <torusGeometry args={[1.05, 0.022, 12, 64]} />
        <meshStandardMaterial color="#bd8b6e" metalness={0.28} roughness={0.48} />
      </mesh>
      {/* Inner meridian ring */}
      <mesh ref={innerRing} rotation={[0, Math.PI / 3, Math.PI / 6]}>
        <torusGeometry args={[0.78, 0.018, 12, 54]} />
        <meshStandardMaterial color="#91a582" metalness={0.12} roughness={0.7} />
      </mesh>
      {/* Architectural pedestal */}
      <mesh position={[0, -1.35, 0]}>
        <cylinderGeometry args={[1.6, 1.9, 0.16, 40]} />
        <meshStandardMaterial color="#263129" metalness={0.04} roughness={0.9} />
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
          color={journal.accentColor || '#BD8B6E'}
          roughness={0.76}
          metalness={0.06}
        />
      </mesh>
      {hovered && (
        <Html distanceFactor={8} position={[0, height / 2 + 0.35, 0]} center>
          <div className="px-2.5 py-1 rounded bg-[#1b241e]/95 border border-[#bd8b6e]/40 text-[#efeee6] text-[11px] whitespace-nowrap shadow-md pointer-events-none">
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
        color: '#84a1b1',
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
        color: '#91a582',
        pos: [Math.cos(angle) * r, -0.75 + (idx % 2) * 0.3, Math.sin(angle) * r],
      });
    });

    return items;
  }, [docs, projects]);

  const bgColor = theme === 'dark' ? '#101512' : '#f0eee7';

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 3.6, 7.2], fov: 46 }}
      gl={{ antialias: true, powerPreference: 'default' }}
    >
      <color attach="background" args={[bgColor]} />
      <ambientLight intensity={theme === 'dark' ? 0.78 : 0.98} />
      <pointLight position={[4, 6, 4]} intensity={1.25} color="#ead6c2" />
      <pointLight position={[-5, 2, -4]} intensity={0.5} color="#84a1b1" />

      <CentralAstrolabe reducedMotion={reducedMotion} />

      {/* Subtle architectural orbital guides */}
      <Line
        points={Array.from({ length: 65 }, (_, i) => {
          const a = (i / 64) * Math.PI * 2;
          return [Math.cos(a) * 2.65, -0.2, Math.sin(a) * 2.65] as [number, number, number];
        })}
        color="#bd8b6e"
        opacity={0.16}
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
            {node.kind === 'doc' ? <boxGeometry args={[0.18, 0.24, 0.04]} /> : <icosahedronGeometry args={[0.15, 0]} />}
            <meshStandardMaterial color={node.color} roughness={0.72} metalness={0.04} />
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
        enableZoom={false}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.14}
      />
    </Canvas>
  );
};

export default ObservatoryScene;
