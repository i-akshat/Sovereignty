import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html, Line, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { Journal, LibraryDoc, Project } from '../../types/sovereignty';

export interface SanctuarySelection {
  kind: 'journal' | 'doc' | 'project';
  id: string;
  title: string;
  subtitle: string;
  route: string;
}

interface SanctuaryCanvasProps {
  journals: Journal[];
  docs: LibraryDoc[];
  projects: Project[];
  entryCounts: Record<string, number>;
  reducedMotion: boolean;
  theme: 'dark' | 'light';
  interactiveOrbit?: boolean;
  onSelect: (item: SanctuarySelection) => void;
}

/**
 * Custom GLSL atmospheric shader backdrop (no external assets required).
 * Renders flowing nocturnal obsidian-and-bronze celestial currents.
 */
const ShaderAtmosphere: React.FC<{ theme: 'dark' | 'light'; reducedMotion: boolean }> = ({
  theme,
  reducedMotion,
}) => {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDark: { value: theme === 'dark' ? 1.0 : 0.0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
    }),
    [],
  );

  useFrame(({ clock, pointer }) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uDark.value = theme === 'dark' ? 1.0 : 0.0;
    if (!reducedMotion) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
      matRef.current.uniforms.uMouse.value.lerp(pointer, 0.05);
    }
  });

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform float uDark;
    uniform vec2 uMouse;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    void main() {
      vec2 uv = vUv;
      vec2 centered = uv - 0.5 + uMouse * 0.04;
      float dist = length(centered);

      float n1 = noise(uv * 3.2 + vec2(uTime * 0.05, -uTime * 0.03));
      float n2 = noise(uv * 6.5 - vec2(uTime * 0.04, uTime * 0.02));
      float nebula = n1 * 0.65 + n2 * 0.35;

      vec3 darkVoid = vec3(0.025, 0.025, 0.035);
      vec3 darkBronze = vec3(0.42, 0.31, 0.16);
      vec3 darkSlate = vec3(0.11, 0.15, 0.21);

      vec3 lightParchment = vec3(0.92, 0.89, 0.83);
      vec3 lightGold = vec3(0.74, 0.61, 0.40);
      vec3 lightSlate = vec3(0.76, 0.81, 0.84);

      float glow = smoothstep(0.75, 0.05, dist) * (0.35 + nebula * 0.55);
      vec3 darkColor = mix(darkVoid, darkSlate, nebula * 0.45);
      darkColor = mix(darkColor, darkBronze, glow * 0.55);

      vec3 lightColor = mix(lightParchment, lightSlate, nebula * 0.35);
      lightColor = mix(lightColor, lightGold, glow * 0.32);

      vec3 finalColor = mix(lightColor, darkColor, uDark);
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  return (
    <mesh position={[0, 0, -14]}>
      <planeGeometry args={[48, 28]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        depthWrite={false}
      />
    </mesh>
  );
};

/**
 * Centerpiece: Sculpted 3D Hardcover Codex + Architectural Astrolabe Rings
 */
const CentralSanctuaryCodex: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const outerRing = useRef<THREE.Mesh>(null);
  const innerRing = useRef<THREE.Mesh>(null);
  const codexGroup = useRef<THREE.Group>(null);

  useFrame(({ clock, pointer }, delta) => {
    if (reducedMotion) return;
    if (outerRing.current) outerRing.current.rotation.y += delta * 0.16;
    if (innerRing.current) innerRing.current.rotation.z -= delta * 0.12;
    if (codexGroup.current) {
      const t = clock.getElapsedTime();
      codexGroup.current.rotation.y = Math.sin(t * 0.35) * 0.28 + pointer.x * 0.25;
      codexGroup.current.rotation.x = 0.22 + pointer.y * 0.12;
    }
  });

  return (
    <group position={[0, 0.25, 0]}>
      {/* Floating Bound Journal Codex */}
      <Float speed={reducedMotion ? 0 : 1.4} rotationIntensity={0.1} floatIntensity={0.35}>
        <group ref={codexGroup} rotation={[0.22, -0.35, 0.05]}>
          {/* Front & Back Covers */}
          <mesh position={[0, 0, 0.095]}>
            <boxGeometry args={[0.96, 1.32, 0.035]} />
            <meshStandardMaterial color="#191922" roughness={0.45} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, -0.095]}>
            <boxGeometry args={[0.96, 1.32, 0.035]} />
            <meshStandardMaterial color="#191922" roughness={0.45} metalness={0.3} />
          </mesh>
          {/* Spine */}
          <mesh position={[-0.47, 0, 0]}>
            <boxGeometry args={[0.06, 1.33, 0.22]} />
            <meshStandardMaterial color="#C8A263" roughness={0.3} metalness={0.75} />
          </mesh>
          {/* Cream Paper Page Block */}
          <mesh position={[0.01, 0, 0]}>
            <boxGeometry args={[0.9, 1.24, 0.15]} />
            <meshStandardMaterial color="#EDE3D1" roughness={0.85} metalness={0.05} />
          </mesh>
          {/* Gold Embossed Cover Medallion */}
          <mesh position={[0.04, 0.06, 0.116]}>
            <torusGeometry args={[0.19, 0.012, 12, 40]} />
            <meshStandardMaterial
              color="#DFC088"
              emissive="#8F6831"
              emissiveIntensity={0.35}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0.04, 0.06, 0.118]}>
            <sphereGeometry args={[0.042, 16, 16]} />
            <meshStandardMaterial
              color="#DFC088"
              emissive="#C8A263"
              emissiveIntensity={0.6}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
          {/* Bookmark Ribbon */}
          <mesh position={[0.24, -0.72, 0.04]} rotation={[0, 0, 0.08]}>
            <boxGeometry args={[0.045, 0.28, 0.008]} />
            <meshStandardMaterial color="#B96D56" roughness={0.6} />
          </mesh>
        </group>
      </Float>

      {/* Architectural Brass Meridian Gimbal Rings */}
      <mesh ref={outerRing} rotation={[Math.PI / 3.2, 0.2, 0]}>
        <torusGeometry args={[1.65, 0.022, 14, 72]} />
        <meshStandardMaterial color="#C8A263" metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh ref={innerRing} rotation={[0.45, Math.PI / 3, 0.15]}>
        <torusGeometry args={[1.32, 0.016, 14, 64]} />
        <meshStandardMaterial color="#DFC088" metalness={0.8} roughness={0.28} />
      </mesh>

      {/* Stepped Obsidian Plinth & Meridian Floor Ring */}
      <mesh position={[0, -1.6, 0]}>
        <cylinderGeometry args={[2.1, 2.45, 0.14, 48]} />
        <meshStandardMaterial color="#121218" metalness={0.35} roughness={0.7} />
      </mesh>
      <mesh position={[0, -1.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.02, 2.08, 64]} />
        <meshStandardMaterial color="#C8A263" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
};

/**
 * Architectural Colonnade Pillars framing the Observatory horizon
 */
const ColonnadePillars: React.FC = () => {
  const pillars = useMemo(() => {
    return Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const r = 5.8;
      return [Math.cos(a) * r, 0.2, Math.sin(a) * r] as [number, number, number];
    });
  }, []);

  return (
    <group>
      {pillars.map((pos, idx) => (
        <group key={idx} position={pos}>
          <mesh>
            <cylinderGeometry args={[0.11, 0.14, 4.4, 16]} />
            <meshStandardMaterial color="#181820" roughness={0.65} metalness={0.25} />
          </mesh>
          <mesh position={[0, 2.25, 0]}>
            <boxGeometry args={[0.32, 0.1, 0.32]} />
            <meshStandardMaterial color="#B68D52" roughness={0.35} metalness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const OrbitingVolume: React.FC<{
  journal: Journal;
  position: [number, number, number];
  count: number;
  onSelect: (item: SanctuarySelection) => void;
}> = ({ journal, position, count, onSelect }) => {
  const [hovered, setHovered] = React.useState(false);
  const height = Math.min(1.35, 0.72 + count * 0.08);
  const angleToCenter = Math.atan2(position[0], position[2]);

  return (
    <group position={position} rotation={[0, angleToCenter, 0]}>
      <mesh
        scale={hovered ? 1.14 : 1}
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
        <boxGeometry args={[0.52, height, 0.14]} />
        <meshStandardMaterial
          color={journal.accentColor || '#C8A263'}
          roughness={0.42}
          metalness={0.3}
          emissive={hovered ? journal.accentColor || '#C8A263' : '#000000'}
          emissiveIntensity={hovered ? 0.35 : 0}
        />
      </mesh>
      {/* Spine gold trim */}
      <mesh position={[-0.24, 0, 0]}>
        <boxGeometry args={[0.04, height * 0.96, 0.15]} />
        <meshStandardMaterial color="#DFC088" metalness={0.8} roughness={0.25} />
      </mesh>
      {hovered && (
        <Html distanceFactor={9} position={[0, height / 2 + 0.36, 0]} center>
          <div className="px-3 py-1.5 rounded bg-[#0A0A0E]/92 border border-[#C8A263]/50 text-[#F4EEE3] text-[11px] whitespace-nowrap shadow-lg pointer-events-none">
            <span className="font-medium">{journal.name}</span>
            <span className="text-[#C8A263] ml-2">{count} entries</span>
          </div>
        </Html>
      )}
    </group>
  );
};

export const SanctuaryCanvas: React.FC<SanctuaryCanvasProps> = ({
  journals,
  docs,
  projects,
  entryCounts,
  reducedMotion,
  theme,
  interactiveOrbit = true,
  onSelect,
}) => {
  const journalOrbit = useMemo(() => {
    return journals.slice(0, 12).map((j, idx, arr) => {
      const angle = (idx / Math.max(1, arr.length)) * Math.PI * 2 + 0.3;
      const r = 3.05;
      return {
        journal: j,
        pos: [
          Math.cos(angle) * r,
          Math.sin(idx * 1.3) * 0.24 - 0.15,
          Math.sin(angle) * r,
        ] as [number, number, number],
      };
    });
  }, [journals]);

  const knowledgeNodes = useMemo(() => {
    const list: Array<{
      kind: 'doc' | 'project';
      id: string;
      title: string;
      subtitle: string;
      route: string;
      color: string;
      pos: [number, number, number];
    }> = [];

    docs.slice(0, 10).forEach((d, idx) => {
      const angle = (idx / 10) * Math.PI * 2 + 0.6;
      const r = 4.3;
      list.push({
        kind: 'doc',
        id: d.id,
        title: d.title,
        subtitle: `Library · ${d.kind}`,
        route: `/library?doc=${d.id}`,
        color: '#7899B2',
        pos: [Math.cos(angle) * r, 0.85 + (idx % 3) * 0.3, Math.sin(angle) * r],
      });
    });

    projects.slice(0, 6).forEach((p, idx) => {
      const angle = (idx / 6) * Math.PI * 2 + 1.0;
      const r = 4.7;
      list.push({
        kind: 'project',
        id: p.id,
        title: p.title,
        subtitle: `Studio · ${p.status}`,
        route: `/studio?project=${p.id}`,
        color: '#7DA689',
        pos: [Math.cos(angle) * r, -0.7 + (idx % 2) * 0.25, Math.sin(angle) * r],
      });
    });
    return list;
  }, [docs, projects]);

  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 2.35, 7.2], fov: 44 }}
      gl={{ antialias: true, powerPreference: 'default' }}
    >
      <ShaderAtmosphere theme={theme} reducedMotion={reducedMotion} />

      <ambientLight intensity={theme === 'dark' ? 0.55 : 0.9} />
      <spotLight
        position={[3.5, 7, 4.5]}
        angle={0.55}
        penumbra={0.8}
        intensity={2.4}
        color="#F8E4BE"
      />
      <pointLight position={[-4.5, 2, -4]} intensity={1.1} color="#7899B2" />

      <CentralSanctuaryCodex reducedMotion={reducedMotion} />
      <ColonnadePillars />

      {!reducedMotion && (
        <Sparkles
          count={160}
          scale={[10, 5, 10]}
          size={1.6}
          speed={0.22}
          opacity={0.45}
          color="#DFC088"
        />
      )}

      {/* Orbital meridian guide */}
      <Line
        points={Array.from({ length: 73 }, (_, i) => {
          const a = (i / 72) * Math.PI * 2;
          return [Math.cos(a) * 3.05, -0.55, Math.sin(a) * 3.05] as [number, number, number];
        })}
        color="#C8A263"
        opacity={0.26}
        transparent
        lineWidth={1}
      />

      {journalOrbit.map(({ journal, pos }) => (
        <OrbitingVolume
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
            <octahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color={node.color} roughness={0.3} metalness={0.55} />
          </mesh>
          <Line
            points={[
              [0, 0, 0],
              [-node.pos[0] * 0.65, -node.pos[1] * 0.65, -node.pos[2] * 0.65],
            ]}
            color={node.color}
            opacity={0.18}
            transparent
            lineWidth={1}
          />
        </group>
      ))}

      {interactiveOrbit && (
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          minDistance={4.2}
          maxDistance={10.5}
          autoRotate={!reducedMotion}
          autoRotateSpeed={0.3}
        />
      )}
    </Canvas>
  );
};

export default SanctuaryCanvas;
