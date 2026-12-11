import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Html, Line, OrbitControls, PerspectiveCamera, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { Journal, LibraryDoc, Project } from '../../types/sovereignty';
import { useSceneStore } from '../../store/sceneStore';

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
 * Custom, multi-stop GLSL gradient inspired by ShaderGradient.
 * Slow color fields keep the desk dimensional without turning it into a starfield.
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

    void main() {
      vec2 uv = vUv;
      vec2 centered = uv - 0.5;
      vec2 pointerShift = uMouse * 0.035;
      float drift = sin((uv.x * 2.1 + uv.y * 1.3 + uTime * 0.035) * 6.283) * 0.018;
      float warmWash = 1.0 - smoothstep(0.04, 0.88, length(uv - vec2(0.72, 0.28) - pointerShift + vec2(drift, 0.0)));
      float mossWash = 1.0 - smoothstep(0.04, 0.9, length(uv - vec2(0.16, 0.78) + pointerShift * 0.6));
      float centerLight = 1.0 - smoothstep(0.05, 0.8, length(centered + pointerShift * 0.35));

      vec3 darkColor = mix(vec3(0.065, 0.079, 0.067), vec3(0.12, 0.15, 0.115), mossWash * 0.42);
      darkColor = mix(darkColor, vec3(0.25, 0.17, 0.12), warmWash * 0.34);
      darkColor = mix(darkColor, vec3(0.17, 0.15, 0.11), centerLight * 0.22);

      vec3 lightColor = mix(vec3(0.87, 0.85, 0.78), vec3(0.73, 0.76, 0.68), mossWash * 0.34);
      lightColor = mix(lightColor, vec3(0.65, 0.46, 0.34), warmWash * 0.18);
      lightColor = mix(lightColor, vec3(0.9, 0.87, 0.79), centerLight * 0.08);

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
    <group
      position={position}
      rotation={[0, angleToCenter, 0]}
      scale={hovered ? 1.06 : 1}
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
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Paper block, bound between two cloth covers. */}
      <mesh
        position={[0.005, 0, 0]}
      >
        <boxGeometry args={[0.49, height - 0.035, 0.13]} />
        <meshStandardMaterial
          color="#e6dcc9"
          roughness={0.88}
          metalness={0.01}
        />
      </mesh>
      <mesh position={[0, 0, 0.078]}>
        <boxGeometry args={[0.56, height, 0.035]} />
        <meshStandardMaterial color={journal.accentColor || '#59644e'} roughness={0.76} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0, -0.078]}>
        <boxGeometry args={[0.56, height, 0.035]} />
        <meshStandardMaterial color={journal.accentColor || '#59644e'} roughness={0.79} metalness={0.01} />
      </mesh>
      <mesh position={[-0.24, 0, 0]}>
        <boxGeometry args={[0.04, height * 0.96, 0.15]} />
        <meshStandardMaterial color={journal.accentColor || '#59644e'} metalness={0.03} roughness={0.68} />
      </mesh>
      <mesh position={[0, height * 0.08, 0.1]}>
        <torusGeometry args={[0.09, 0.006, 8, 28]} />
        <meshStandardMaterial color="#d2ae86" metalness={0.22} roughness={0.54} />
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

export const SanctuaryScene: React.FC<SanctuaryCanvasProps> = ({
  journals,
  docs,
  projects,
  entryCounts,
  reducedMotion,
  theme,
  interactiveOrbit = true,
  onSelect,
}) => {
  const quality = useSceneStore((state) => state.effectiveQuality);
  const visibleJournals = quality === 'low' ? journals.slice(0, 6) : quality === 'medium' ? journals.slice(0, 9) : journals.slice(0, 12);
  const visibleDocs = quality === 'low' ? docs.slice(0, 3) : quality === 'medium' ? docs.slice(0, 5) : docs.slice(0, 7);
  const visibleProjects = quality === 'low' ? projects.slice(0, 2) : projects.slice(0, 4);
  const journalOrbit = useMemo(() => {
    return visibleJournals.map((j, idx, arr) => {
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
  }, [visibleJournals]);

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

    visibleDocs.forEach((d, idx) => {
      const angle = (idx / Math.max(1, visibleDocs.length)) * Math.PI * 2 + 0.6;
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

    visibleProjects.forEach((p, idx) => {
      const angle = (idx / Math.max(1, visibleProjects.length)) * Math.PI * 2 + 1.0;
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
  }, [visibleDocs, visibleProjects]);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 2.35, 7.2]} fov={44} />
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

      {!reducedMotion && quality !== 'low' && (
        <Sparkles
          count={quality === 'high' ? 22 : 12}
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
          target={[0, -0.35, 0]}
          minPolarAngle={1.18}
          maxPolarAngle={1.98}
          enableDamping={!reducedMotion}
          dampingFactor={0.08}
        />
      )}
    </>
  );
};

export default SanctuaryScene;
