import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Float,
  Html,
  Line,
  OrbitControls,
  PerspectiveCamera,
  RoundedBox,
  Sparkles,
} from '@react-three/drei';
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
 * Custom multi-stop GLSL gradient inspired by ShaderGradient.
 * Creates deep nocturnal obsidian-and-amber or warm cotton-paper light washes.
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
      vec2 pointerShift = uMouse * 0.045;
      float drift = sin((uv.x * 2.3 + uv.y * 1.4 + uTime * 0.04) * 6.283) * 0.022;
      float drift2 = cos((uv.y * 2.1 - uv.x * 1.2 + uTime * 0.03) * 6.283) * 0.018;

      float warmWash = 1.0 - smoothstep(0.04, 0.85, length(uv - vec2(0.7, 0.34) - pointerShift + vec2(drift, drift2)));
      float mossWash = 1.0 - smoothstep(0.04, 0.9, length(uv - vec2(0.18, 0.78) + pointerShift * 0.6));
      float centerLight = 1.0 - smoothstep(0.05, 0.76, length(centered + pointerShift * 0.35));

      vec3 darkColor = mix(vec3(0.032, 0.036, 0.042), vec3(0.09, 0.12, 0.105), mossWash * 0.45);
      darkColor = mix(darkColor, vec3(0.32, 0.21, 0.12), warmWash * 0.46);
      darkColor = mix(darkColor, vec3(0.22, 0.17, 0.11), centerLight * 0.28);

      vec3 lightColor = mix(vec3(0.93, 0.89, 0.81), vec3(0.82, 0.84, 0.76), mossWash * 0.32);
      lightColor = mix(lightColor, vec3(0.84, 0.68, 0.52), warmWash * 0.22);
      lightColor = mix(lightColor, vec3(0.96, 0.92, 0.84), centerLight * 0.16);

      vec3 finalColor = mix(lightColor, darkColor, uDark);
      float paperGrain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      finalColor += paperGrain * 0.013;
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  return (
    <mesh position={[0, 0, -14]}>
      <planeGeometry args={[52, 30]} />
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
 * Scroll-choreographed 3D Camera Rig driven by GSAP ScrollTrigger (`homeScroll`).
 */
const SanctuaryCameraRig: React.FC<{ reducedMotion: boolean; interactiveOrbit: boolean }> = ({
  reducedMotion,
  interactiveOrbit,
}) => {
  const targetPos = useMemo(() => new THREE.Vector3(0, 2.0, 6.9), []);

  useFrame(({ camera, pointer }) => {
    if (interactiveOrbit) return;
    const { homeScroll, openingProgress } = useSceneStore.getState();
    const progress = Math.max(homeScroll, openingProgress);
    const desiredX = THREE.MathUtils.lerp(0.15, 1.2, progress) + (reducedMotion ? 0 : pointer.x * 0.2);
    const desiredY = THREE.MathUtils.lerp(1.85, 2.25, progress) + (reducedMotion ? 0 : pointer.y * 0.12);
    const desiredZ = THREE.MathUtils.lerp(7.2, 6.2, progress);
    targetPos.set(desiredX, desiredY, desiredZ);
    camera.position.lerp(targetPos, reducedMotion ? 1 : 0.06);
    camera.lookAt(0, -0.45, 0);
  });

  return <PerspectiveCamera makeDefault position={[0.35, 1.95, 6.8]} fov={42} />;
};

/**
 * Centerpiece: Sculpted 3D Hardcover Diary with Hinged Front Cover,
 * Brass Meridian Astrolabe Rings, and Warm Candlelight Lamp.
 */
const CentralSanctuaryCodex: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const codexGroup = useRef<THREE.Group>(null);
  const coverHinge = useRef<THREE.Group>(null);
  const outerRing = useRef<THREE.Mesh>(null);
  const innerRing = useRef<THREE.Mesh>(null);

  useFrame(({ clock, pointer }, delta) => {
    if (reducedMotion) return;
    const { homeScroll, openingProgress } = useSceneStore.getState();
    const progress = Math.max(homeScroll, openingProgress);
    if (outerRing.current) outerRing.current.rotation.y += delta * 0.14;
    if (innerRing.current) innerRing.current.rotation.z -= delta * 0.1;
    if (codexGroup.current) {
      const t = clock.getElapsedTime();
      codexGroup.current.rotation.y =
        THREE.MathUtils.lerp(-0.28, 0.22, progress) + Math.sin(t * 0.2) * 0.08 + pointer.x * 0.14;
      codexGroup.current.rotation.x = 0.18 + pointer.y * 0.06;
    }
    if (coverHinge.current) {
      // Gently parts the front cover open as the visitor scrolls into their diary
      const openAngle = THREE.MathUtils.lerp(-0.08, -0.62, progress);
      coverHinge.current.rotation.y = THREE.MathUtils.lerp(coverHinge.current.rotation.y, openAngle, 0.08);
    }
  });

  return (
    <group position={[0, -0.58, 0]}>
      {/* Brass Meridian Astrolabe Rings framing the Diary */}
      <mesh ref={outerRing} position={[0, 0.15, -0.2]} rotation={[Math.PI / 3.1, 0.2, 0]}>
        <torusGeometry args={[1.68, 0.018, 12, 72]} />
        <meshStandardMaterial color="#C8A263" metalness={0.82} roughness={0.26} />
      </mesh>
      <mesh ref={innerRing} position={[0, 0.15, -0.2]} rotation={[0.42, Math.PI / 3, 0.15]}>
        <torusGeometry args={[1.34, 0.013, 12, 64]} />
        <meshStandardMaterial color="#DFC088" metalness={0.78} roughness={0.3} />
      </mesh>

      {/* Bound Diary Book with Hinged Front Cover */}
      <Float speed={reducedMotion ? 0 : 0.48} rotationIntensity={0.025} floatIntensity={0.06}>
        <group ref={codexGroup} rotation={[0.18, -0.28, 0.03]}>
          {/* Cream Paper Page Block */}
          <RoundedBox position={[0.01, 0, 0]} args={[0.92, 1.28, 0.16]} radius={0.018} smoothness={3}>
            <meshStandardMaterial color="#f2ead8" roughness={0.93} metalness={0.01} />
          </RoundedBox>
          {/* Back Cover */}
          <RoundedBox position={[0, 0, -0.095]} args={[0.98, 1.34, 0.035]} radius={0.026} smoothness={4}>
            <meshStandardMaterial color="#27392d" roughness={0.84} metalness={0.03} />
          </RoundedBox>
          {/* Spine */}
          <RoundedBox position={[-0.47, 0, 0]} args={[0.07, 1.35, 0.22]} radius={0.022} smoothness={4}>
            <meshStandardMaterial color="#9e3d2b" roughness={0.78} metalness={0.05} />
          </RoundedBox>
          <Line points={[[-0.47, -0.45, 0.115], [-0.47, 0.45, 0.115]]} color="#dfb47f" opacity={0.75} transparent lineWidth={1.1} />

          {/* Hinged Front Cover rotating from the spine */}
          <group ref={coverHinge} position={[-0.46, 0, 0.095]}>
            <group position={[0.46, 0, 0]}>
              <RoundedBox args={[0.98, 1.34, 0.036]} radius={0.026} smoothness={4}>
                <meshPhysicalMaterial
                  color="#2f4637"
                  emissive="#142318"
                  emissiveIntensity={0.14}
                  roughness={0.78}
                  metalness={0.04}
                  clearcoat={0.18}
                  clearcoatRoughness={0.72}
                />
              </RoundedBox>
              <Line
                points={[
                  [-0.38, 0.54, 0.022],
                  [0.38, 0.54, 0.022],
                  [0.4, 0.52, 0.022],
                  [0.4, -0.52, 0.022],
                  [0.38, -0.54, 0.022],
                  [-0.38, -0.54, 0.022],
                  [-0.4, -0.52, 0.022],
                  [-0.4, 0.52, 0.022],
                  [-0.38, 0.54, 0.022],
                ]}
                color="#d5b178"
                opacity={0.82}
                transparent
                lineWidth={0.9}
              />
              {/* Embossed Compass Medallion */}
              <mesh position={[0.035, 0.04, 0.024]}>
                <torusGeometry args={[0.14, 0.008, 10, 48]} />
                <meshStandardMaterial color="#dfb47f" metalness={0.48} roughness={0.45} />
              </mesh>
              <mesh position={[0.035, 0.04, 0.026]}>
                <sphereGeometry args={[0.022, 16, 16]} />
                <meshStandardMaterial
                  color="#dfb47f"
                  emissive="#c8a263"
                  emissiveIntensity={0.45}
                  metalness={0.6}
                  roughness={0.3}
                />
              </mesh>
            </group>
          </group>

          {/* Silk Bookmark Ribbon */}
          <mesh position={[0.24, -0.74, 0.04]} rotation={[0, 0, 0.08]}>
            <RoundedBox args={[0.052, 0.34, 0.012]} radius={0.008} smoothness={2}>
              <meshStandardMaterial color="#a84230" roughness={0.82} />
            </RoundedBox>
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
      scale={hovered ? 1.08 : 1}
      onClick={(e) => {
        e.stopPropagation();
        onSelect({
          kind: 'journal',
          id: journal.id,
          title: journal.name,
          subtitle: `Journal Volume · ${count} ${count === 1 ? 'page' : 'pages'}`,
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
      <RoundedBox position={[0.005, 0, 0]} args={[0.49, height - 0.035, 0.13]} radius={0.014} smoothness={3}>
        <meshStandardMaterial color="#ebe1cf" roughness={0.88} metalness={0.01} />
      </RoundedBox>
      <RoundedBox position={[0, 0, 0.078]} args={[0.56, height, 0.035]} radius={0.018} smoothness={3}>
        <meshPhysicalMaterial
          color={journal.accentColor || '#59644e'}
          roughness={0.8}
          metalness={0.04}
          clearcoat={0.14}
          clearcoatRoughness={0.8}
          emissive={hovered ? journal.accentColor || '#c8a263' : '#000000'}
          emissiveIntensity={hovered ? 0.25 : 0}
        />
      </RoundedBox>
      <RoundedBox position={[0, 0, -0.078]} args={[0.56, height, 0.035]} radius={0.018} smoothness={3}>
        <meshStandardMaterial color={journal.accentColor || '#59644e'} roughness={0.86} metalness={0.02} />
      </RoundedBox>
      <RoundedBox position={[-0.24, 0, 0]} args={[0.045, height * 0.97, 0.15]} radius={0.014} smoothness={3}>
        <meshStandardMaterial color={journal.accentColor || '#59644e'} metalness={0.04} roughness={0.76} />
      </RoundedBox>
      <Line
        points={[
          [-0.215, height * 0.34, 0.099],
          [0.215, height * 0.34, 0.099],
          [0.225, height * 0.32, 0.099],
          [0.225, -height * 0.32, 0.099],
          [0.215, -height * 0.34, 0.099],
          [-0.215, -height * 0.34, 0.099],
          [-0.225, -height * 0.32, 0.099],
          [-0.225, height * 0.32, 0.099],
          [-0.215, height * 0.34, 0.099],
        ]}
        color="#d2ae86"
        opacity={0.68}
        transparent
        lineWidth={0.75}
      />
      <mesh position={[0.17, -height / 2 - 0.04, 0.02]} rotation={[0, 0, -0.04]}>
        <RoundedBox args={[0.036, 0.17, 0.01]} radius={0.006} smoothness={2}>
          <meshStandardMaterial color="#a84230" roughness={0.86} />
        </RoundedBox>
      </mesh>
      {hovered && (
        <Html distanceFactor={9} position={[0, height / 2 + 0.36, 0]} center>
          <div className="spatial-caption">
            <span className="font-medium">{journal.name}</span>
            <span>
              {count} {count === 1 ? 'page' : 'pages'}
            </span>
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
  const visibleJournals =
    quality === 'low' ? journals.slice(0, 6) : quality === 'medium' ? journals.slice(0, 9) : journals.slice(0, 12);
  const visibleDocs =
    quality === 'low' ? docs.slice(0, 3) : quality === 'medium' ? docs.slice(0, 5) : docs.slice(0, 7);
  const visibleProjects = quality === 'low' ? projects.slice(0, 2) : projects.slice(0, 4);

  const journalOrbit = useMemo(() => {
    return visibleJournals.map((j, idx, arr) => {
      const angle = (idx / Math.max(1, arr.length)) * Math.PI * 2 + 0.3;
      const r = 2.85;
      return {
        journal: j,
        pos: [
          Math.cos(angle) * r,
          Math.sin(idx * 1.3) * 0.08 - 0.72,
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
        pos: [Math.cos(angle) * r, -0.65 + (idx % 2) * 0.25, Math.sin(angle) * r],
      });
    });
    return list;
  }, [visibleDocs, visibleProjects]);

  const handleArtifactSelect = (node: (typeof knowledgeNodes)[number]) => {
    onSelect({
      kind: node.kind,
      id: node.id,
      title: node.title,
      subtitle: node.subtitle,
      route: node.route,
    });
  };

  return (
    <>
      <SanctuaryCameraRig reducedMotion={reducedMotion} interactiveOrbit={interactiveOrbit} />
      <ShaderAtmosphere theme={theme} reducedMotion={reducedMotion} />

      <ambientLight intensity={theme === 'dark' ? 1.25 : 1.45} />
      <spotLight
        position={[3.5, 7, 4.5]}
        angle={0.55}
        penumbra={0.9}
        intensity={theme === 'dark' ? 2.4 : 1.8}
        color="#f1d5b4"
      />
      <pointLight position={[-4.5, 2, -4]} intensity={theme === 'dark' ? 0.9 : 0.55} color="#b2c09f" />
      <directionalLight position={[0, 3, 6]} intensity={theme === 'dark' ? 0.8 : 0.45} color="#f5dfc3" />

      <CentralSanctuaryCodex reducedMotion={reducedMotion} />

      {!reducedMotion && quality !== 'low' && (
        <Sparkles
          count={quality === 'high' ? 120 : 60}
          scale={[8.5, 4.2, 8.5]}
          size={1.4}
          speed={0.18}
          opacity={theme === 'dark' ? 0.42 : 0.25}
          color="#dfb47f"
        />
      )}

      {/* Desk plinth */}
      <group position={[0, -1.52, 0]}>
        <RoundedBox args={[7.8, 0.16, 4.4]} radius={0.1} smoothness={4}>
          <meshStandardMaterial color={theme === 'dark' ? '#362d24' : '#d9c9ad'} roughness={0.92} metalness={0.01} />
        </RoundedBox>
      </group>

      {quality !== 'low' && (
        <ContactShadows
          position={[0, -1.42, 0]}
          opacity={0.22}
          scale={8.2}
          blur={2.4}
          far={3}
          resolution={quality === 'high' ? 256 : 128}
        frames={1}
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
        <ArtifactMarker key={node.id} node={node} onSelect={() => handleArtifactSelect(node)} />
      ))}

      {interactiveOrbit && (
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          autoRotate={false}
          target={[0, -0.35, 0]}
          minPolarAngle={1.14}
          maxPolarAngle={1.96}
          enableDamping={!reducedMotion}
          dampingFactor={0.08}
        />
      )}
    </>
  );
};

const ArtifactMarker: React.FC<{
  node: {
    kind: 'doc' | 'project';
    id: string;
    title: string;
    subtitle: string;
    route: string;
    color: string;
    pos: [number, number, number];
  };
  onSelect: () => void;
}> = ({ node, onSelect }) => {
  const [hovered, setHovered] = React.useState(false);
  return (
    <group
      position={node.pos}
      scale={hovered ? 1.1 : 1}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {node.kind === 'doc' ? (
        <group rotation={[0.12, 0.4, -0.08]}>
          <RoundedBox args={[0.24, 0.31, 0.025]} radius={0.012} smoothness={3}>
            <meshStandardMaterial color="#f0e2c8" roughness={0.88} />
          </RoundedBox>
          <Line points={[[-0.07, 0.07, 0.015], [0.07, 0.07, 0.015]]} color="#9c5745" opacity={0.76} transparent lineWidth={1} />
          <Line points={[[-0.07, 0.025, 0.015], [0.065, 0.025, 0.015]]} color="#92816c" opacity={0.55} transparent lineWidth={0.8} />
          <Line points={[[-0.07, -0.02, 0.015], [0.025, -0.02, 0.015]]} color="#92816c" opacity={0.48} transparent lineWidth={0.8} />
        </group>
      ) : (
        <group rotation={[0.18, 0, 0.2]}>
          <mesh>
            <torusGeometry args={[0.1, 0.014, 8, 36]} />
            <meshStandardMaterial color="#b58543" metalness={0.26} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.012]}>
            <circleGeometry args={[0.018, 20]} />
            <meshStandardMaterial color="#a84230" roughness={0.72} />
          </mesh>
        </group>
      )}
      <Line
        points={[
          [0, 0, 0],
          [-node.pos[0] * 0.65, -node.pos[1] * 0.65, -node.pos[2] * 0.65],
        ]}
        color={node.color}
        opacity={0.14}
        transparent
        lineWidth={1}
      />
      {hovered && (
        <Html distanceFactor={10} position={[0, 0.32, 0]} center>
          <div className="spatial-caption">
            {node.title}
            <span>{node.kind === 'doc' ? 'Note' : 'Project'}</span>
          </div>
        </Html>
      )}
    </group>
  );
};

export default SanctuaryScene;
