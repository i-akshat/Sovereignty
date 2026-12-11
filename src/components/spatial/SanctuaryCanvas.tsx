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

      vec3 darkVoid = vec3(0.085, 0.105, 0.082);
      vec3 darkBronze = vec3(0.27, 0.21, 0.16);
      vec3 darkSlate = vec3(0.13, 0.16, 0.12);

      vec3 lightParchment = vec3(0.88, 0.87, 0.80);
      vec3 lightGold = vec3(0.60, 0.43, 0.33);
      vec3 lightSlate = vec3(0.75, 0.78, 0.71);

      float glow = (1.0 - smoothstep(0.05, 0.8, dist)) * (0.45 + nebula * 0.5);
      vec3 darkColor = mix(darkVoid, darkSlate, nebula * 0.28);
      darkColor = mix(darkColor, darkBronze, glow * 0.32);

      vec3 lightColor = mix(lightParchment, lightSlate, nebula * 0.2);
      lightColor = mix(lightColor, lightGold, glow * 0.14);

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
  const codexGroup = useRef<THREE.Group>(null);

  useFrame(({ clock, pointer }) => {
    if (reducedMotion) return;
    if (codexGroup.current) {
      const t = clock.getElapsedTime();
      codexGroup.current.rotation.y = Math.sin(t * 0.18) * 0.1 + pointer.x * 0.11;
      codexGroup.current.rotation.x = 0.16 + pointer.y * 0.05;
    }
  });

  return (
    <group position={[0, -0.58, 0]}>
      {/* A single cloth-bound volume, resting in a pool of warm light. */}
      <Float speed={reducedMotion ? 0 : 0.55} rotationIntensity={0.035} floatIntensity={0.08}>
        <group ref={codexGroup} rotation={[0.16, -0.25, 0.025]}>
          {/* Front & Back Covers */}
          <mesh position={[0, 0, 0.095]}>
            <boxGeometry args={[0.96, 1.32, 0.035]} />
            <meshStandardMaterial color="#435b49" emissive="#18291e" emissiveIntensity={0.24} roughness={0.76} metalness={0.02} />
          </mesh>
          <mesh position={[0, 0, -0.095]}>
            <boxGeometry args={[0.96, 1.32, 0.035]} />
            <meshStandardMaterial color="#435b49" emissive="#18291e" emissiveIntensity={0.24} roughness={0.76} metalness={0.02} />
          </mesh>
          {/* Spine */}
          <mesh position={[-0.47, 0, 0]}>
            <boxGeometry args={[0.06, 1.33, 0.22]} />
            <meshStandardMaterial color="#b67f65" emissive="#32190f" emissiveIntensity={0.14} roughness={0.66} metalness={0.02} />
          </mesh>
          {/* Cream Paper Page Block */}
          <mesh position={[0.01, 0, 0]}>
            <boxGeometry args={[0.9, 1.24, 0.15]} />
            <meshStandardMaterial color="#f1e9d8" roughness={0.92} metalness={0.01} />
          </mesh>
          {/* Gold Embossed Cover Medallion */}
          <mesh position={[0.04, 0.06, 0.116]}>
            <torusGeometry args={[0.19, 0.012, 12, 40]} />
            <meshStandardMaterial
              color="#bd8b6e"
              emissive="#8c5545"
              emissiveIntensity={0.12}
              metalness={0.3}
              roughness={0.42}
            />
          </mesh>
          <mesh position={[0.04, 0.06, 0.118]}>
            <sphereGeometry args={[0.042, 16, 16]} />
            <meshStandardMaterial
              color="#bd8b6e"
              emissive="#8c5545"
              emissiveIntensity={0.18}
              metalness={0.22}
              roughness={0.4}
            />
          </mesh>
          {/* Bookmark Ribbon */}
          <mesh position={[0.24, -0.72, 0.04]} rotation={[0, 0, 0.08]}>
            <boxGeometry args={[0.045, 0.28, 0.008]} />
            <meshStandardMaterial color="#a9735f" roughness={0.76} />
          </mesh>
        </group>
      </Float>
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
  const height = Math.min(1.28, 0.72 + count * 0.07);
  const angleToCenter = Math.atan2(position[0], position[2]);

  return (
    <group position={position} rotation={[0, angleToCenter, 0]}>
      <mesh
        scale={hovered ? 1.08 : 1}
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
          color={journal.accentColor || '#BD8B6E'}
          roughness={0.42}
          metalness={0.08}
          emissive={journal.accentColor || '#bd8b6e'}
          emissiveIntensity={hovered ? 0.2 : 0.09}
        />
      </mesh>
      {/* A narrow cloth spine */}
      <mesh position={[-0.24, 0, 0]}>
        <boxGeometry args={[0.04, height * 0.96, 0.15]} />
        <meshStandardMaterial color="#d2b5a1" metalness={0.04} roughness={0.8} />
      </mesh>
      {hovered && (
        <Html distanceFactor={9} position={[0, height / 2 + 0.36, 0]} center>
          <div className="px-3 py-1.5 rounded bg-[#18201b]/95 border border-[#b48a74]/45 text-[#f1ede3] text-[11px] whitespace-nowrap shadow-lg pointer-events-none">
            <span className="font-medium">{journal.name}</span>
            <span className="text-[#c9967e] ml-2">{count} entries</span>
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
      const r = 2.85;
      return {
        journal: j,
        pos: [
          Math.cos(angle) * r,
          Math.sin(idx * 1.3) * 0.08 - 0.78,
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

    docs.slice(0, 7).forEach((d, idx) => {
      const angle = (idx / 7) * Math.PI * 2 + 0.6;
      const r = 3.65;
      list.push({
        kind: 'doc',
        id: d.id,
        title: d.title,
        subtitle: `Library · ${d.kind}`,
        route: `/library?doc=${d.id}`,
        color: '#ad8068',
        pos: [Math.cos(angle) * r, 0.85 + (idx % 3) * 0.3, Math.sin(angle) * r],
      });
    });

    projects.slice(0, 4).forEach((p, idx) => {
      const angle = (idx / 4) * Math.PI * 2 + 1.0;
      const r = 3.95;
      list.push({
        kind: 'project',
        id: p.id,
        title: p.title,
        subtitle: `Studio · ${p.status}`,
        route: `/studio?project=${p.id}`,
        color: '#849577',
        pos: [Math.cos(angle) * r, -0.7 + (idx % 2) * 0.25, Math.sin(angle) * r],
      });
    });
    return list;
  }, [docs, projects]);

  return (
    <Canvas
      dpr={[1, 1.35]}
      camera={{ position: [0, 2.35, 7.2], fov: 44 }}
      gl={{ antialias: true, powerPreference: 'default' }}
    >
      <ShaderAtmosphere theme={theme} reducedMotion={reducedMotion} />

      <ambientLight intensity={theme === 'dark' ? 1.35 : 1.45} />
      <spotLight
        position={[3.5, 7, 4.5]}
        angle={0.55}
        penumbra={0.9}
        intensity={theme === 'dark' ? 2.2 : 1.8}
        color="#ead6c2"
      />
      <pointLight position={[-4.5, 2, -4]} intensity={theme === 'dark' ? 0.82 : 0.55} color="#b2c09f" />
      <directionalLight position={[0, 3, 6]} intensity={theme === 'dark' ? 0.75 : 0.45} color="#f3dfc9" />

      <CentralSanctuaryCodex reducedMotion={reducedMotion} />

      <mesh position={[0, -1.55, 0]}>
        <boxGeometry args={[7.6, 0.12, 4.2]} />
        <meshStandardMaterial
          color={theme === 'dark' ? '#505847' : '#d2c8b6'}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      {!reducedMotion && (
        <Sparkles
          count={22}
          scale={[8, 2.8, 7]}
          size={1.1}
          speed={0.08}
          opacity={0.16}
          color="#d5a48a"
        />
      )}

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
            {node.kind === 'doc' ? <boxGeometry args={[0.18, 0.24, 0.04]} /> : <icosahedronGeometry args={[0.13, 0]} />}
            <meshStandardMaterial color={node.color} roughness={0.72} metalness={0.04} />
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
          enableZoom={false}
          autoRotate={false}
        />
      )}
    </Canvas>
  );
};

export default SanctuaryCanvas;
