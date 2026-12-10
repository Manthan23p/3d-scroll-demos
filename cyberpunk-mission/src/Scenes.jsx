import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Instances, Instance, useCursor } from '@react-three/drei'
import * as THREE from 'three'
import { scroll, rangeT, WORLD } from './Experience'

const NEON = {
  cyan: '#4df3ff',
  magenta: '#ff49c1',
  green: '#7dff57',
  red: '#ff2e4d',
  darkMetal: '#11131c',
}

/* ------------------------------------------------------------------
 * Procedural textures (generated at runtime — no external assets)
 * ------------------------------------------------------------------ */
function makeWindowTexture(seed = 0.55) {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#000000'
  g.fillRect(0, 0, 64, 128)
  const palette = [NEON.cyan, NEON.magenta, NEON.green, '#ffd166']
  for (let y = 4; y < 124; y += 8) {
    for (let x = 4; x < 60; x += 8) {
      if (Math.random() > seed) {
        g.fillStyle = palette[Math.floor(Math.random() * palette.length)]
        g.fillRect(x, y, 4, 5)
      }
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

function makeGradientTexture(topColor, bottomColor) {
  const c = document.createElement('canvas')
  c.width = 2
  c.height = 256
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, topColor)
  grad.addColorStop(1, bottomColor)
  g.fillStyle = grad
  g.fillRect(0, 0, 2, 256)
  return new THREE.CanvasTexture(c)
}

/* ------------------------------------------------------------------
 * Scene 1-2: Holographic briefing screen floating in the void
 * ------------------------------------------------------------------ */
function HologramScreen() {
  const matRef = useRef()

  useFrame((state) => {
    /* Flicker + fade out once the city flight begins */
    const fade = 1 - rangeT(scroll.p, 0.08, 0.12)
    if (matRef.current) {
      matRef.current.opacity =
        fade * (0.16 + Math.sin(state.clock.elapsedTime * 22) * 0.04)
    }
  })

  return (
    <Float speed={2} rotationIntensity={0.08} floatIntensity={0.4}>
      <group position={[0, 0.8, WORLD.hologramZ]}>
        <mesh>
          <planeGeometry args={[4.4, 2.6]} />
          <meshBasicMaterial
            ref={matRef}
            color={NEON.cyan}
            transparent
            opacity={0.16}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <planeGeometry args={[4.4, 2.6, 12, 8]} />
          <meshBasicMaterial
            color={NEON.cyan}
            wireframe
            transparent
            opacity={0.5}
            toneMapped={false}
          />
        </mesh>
      </group>
    </Float>
  )
}

/* ------------------------------------------------------------------
 * Scene 3: Cyber City — skyscraper corridor + drones
 * ------------------------------------------------------------------ */
function CyberCity() {
  const windowTexA = useMemo(() => makeWindowTexture(0.5), [])
  const windowTexB = useMemo(() => makeWindowTexture(0.65), [])

  const buildings = useMemo(() => {
    const list = []
    for (let i = 0; i < 56; i++) {
      const side = i % 2 === 0 ? 1 : -1
      const z = THREE.MathUtils.lerp(
        WORLD.cityStartZ,
        WORLD.cityEndZ - 10,
        (i / 56) + (Math.random() - 0.5) * 0.015
      )
      const h = 14 + Math.random() * 34
      const w = 4 + Math.random() * 5
      list.push({
        position: [side * (9 + Math.random() * 16), h / 2 - 4, z],
        scale: [w, h, w],
        tex: Math.random() > 0.5 ? 'a' : 'b',
        tint: [NEON.cyan, NEON.magenta, NEON.green][Math.floor(Math.random() * 3)],
      })
    }
    return list
  }, [])

  const drones = useMemo(
    () =>
      Array.from({ length: 12 }, () => ({
        base: [
          (Math.random() - 0.5) * 14,
          3 + Math.random() * 14,
          THREE.MathUtils.lerp(WORLD.cityStartZ, WORLD.cityEndZ, Math.random()),
        ],
        speed: 0.5 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.5 ? NEON.magenta : NEON.cyan,
      })),
    []
  )
  const droneRefs = useRef([])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    droneRefs.current.forEach((mesh, i) => {
      if (!mesh) return
      const d = drones[i]
      mesh.position.set(
        d.base[0] + Math.sin(t * d.speed + d.phase) * 5,
        d.base[1] + Math.sin(t * d.speed * 1.7 + d.phase) * 1.2,
        d.base[2] + Math.cos(t * d.speed * 0.6 + d.phase) * 4
      )
    })
  })

  return (
    <group>
      {/* Street plane */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -4, (WORLD.cityStartZ + WORLD.cityEndZ) / 2]}>
        <planeGeometry args={[90, 160]} />
        <meshStandardMaterial color="#07080e" roughness={0.4} metalness={0.8} />
      </mesh>

      {/* Neon street strips guiding the flight path */}
      {[-6, 6].map((x) => (
        <mesh key={x} rotation-x={-Math.PI / 2} position={[x, -3.95, (WORLD.cityStartZ + WORLD.cityEndZ) / 2]}>
          <planeGeometry args={[0.25, 160]} />
          <meshBasicMaterial color={NEON.magenta} toneMapped={false} />
        </mesh>
      ))}

      {/* Skyscrapers */}
      {buildings.map((b, i) => (
        <mesh key={i} position={b.position} scale={b.scale}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color={NEON.darkMetal}
            roughness={0.6}
            metalness={0.4}
            emissive={b.tint}
            emissiveIntensity={1.15}
            emissiveMap={b.tex === 'a' ? windowTexA : windowTexB}
          />
        </mesh>
      ))}

      {/* Drones / flying cars */}
      {drones.map((d, i) => (
        <mesh key={i} ref={(el) => (droneRefs.current[i] = el)}>
          <boxGeometry args={[0.5, 0.18, 0.9]} />
          <meshBasicMaterial color={d.color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------
 * Scene 4: Security gate wall + red laser tunnel
 * ------------------------------------------------------------------ */
function SecurityGate() {
  return (
    <group position={[0, 0, WORLD.gateZ]}>
      {/* Massive metallic wall with a doorway slot the camera flies through */}
      {[
        { pos: [-16.5, 8, 0], scale: [27, 40, 3] },
        { pos: [16.5, 8, 0], scale: [27, 40, 3] },
        { pos: [0, 22, 0], scale: [6, 32, 3] },
      ].map((part, i) => (
        <mesh key={i} position={part.pos} scale={part.scale}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#191d29" roughness={0.35} metalness={0.9} />
        </mesh>
      ))}

      {/* Glowing doorway frame */}
      {[
        { pos: [-3.1, 2, 0.2], scale: [0.2, 8.4, 0.2] },
        { pos: [3.1, 2, 0.2], scale: [0.2, 8.4, 0.2] },
        { pos: [0, 6.1, 0.2], scale: [6.4, 0.2, 0.2] },
      ].map((edge, i) => (
        <mesh key={i} position={edge.pos} scale={edge.scale}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color={NEON.cyan} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function LaserTunnel() {
  const lasers = useMemo(() => {
    const list = []
    const zLen = WORLD.tunnelStartZ - WORLD.tunnelEndZ
    for (let i = 0; i < 140; i++) {
      list.push({
        position: [
          (Math.random() - 0.5) * 2,
          2.4 + (Math.random() - 0.5) * 2,
          WORLD.tunnelStartZ - Math.random() * zLen,
        ],
        rotation: [0, 0, Math.random() * Math.PI],
      })
    }
    return list
  }, [])

  const tunnelLength = WORLD.tunnelStartZ - WORLD.tunnelEndZ + 8
  const tunnelMidZ = (WORLD.tunnelStartZ + WORLD.tunnelEndZ) / 2

  return (
    <group>
      {/* Dark tunnel shell (viewed from inside) */}
      <mesh position={[0, 2.4, tunnelMidZ]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[7, 7, tunnelLength, 24, 1, true]} />
        <meshStandardMaterial
          color="#0a0c14"
          roughness={0.5}
          metalness={0.7}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Hundreds of red laser beams — bright, toneMapped off => heavy bloom */}
      <Instances limit={140}>
        <cylinderGeometry args={[0.035, 0.035, 13.5, 6]} />
        <meshBasicMaterial color={NEON.red} toneMapped={false} />
        {lasers.map((l, i) => (
          <Instance key={i} position={l.position} rotation={l.rotation} />
        ))}
      </Instances>
    </group>
  )
}

/* ------------------------------------------------------------------
 * Scene 5-6: Server room, Data Core, project nodes, AI boss
 * ------------------------------------------------------------------ */
export const PROJECTS = [
  {
    title: 'GHOST_PROTOCOL',
    subtitle: 'REALTIME 3D CONFIGURATOR',
    description:
      'A WebGL product configurator streaming physically-based materials in realtime, with a custom LOD system holding 60fps on mid-range mobile hardware.',
    tech: ['React Three Fiber', 'GLSL', 'Zustand'],
  },
  {
    title: 'NEON_LEDGER',
    subtitle: 'FINTECH DASHBOARD',
    description:
      'High-frequency trading dashboard rendering 50k live data points via instanced meshes and GPU picking, with a WebSocket ingestion layer.',
    tech: ['Three.js', 'WebSockets', 'D3'],
  },
  {
    title: 'SYNTH_RUNNER',
    subtitle: 'BROWSER GAME',
    description:
      'An endless-runner built on a custom ECS with procedural track generation, spatial audio, and rollback-friendly deterministic physics.',
    tech: ['WebGL2', 'ECS', 'Web Audio'],
  },
  {
    title: 'ORACLE_LENS',
    subtitle: 'AR EXPERIENCE',
    description:
      'Marker-less WebAR wayfinding for a 40,000m² venue, fusing device sensors with a lightweight visual-inertial tracker.',
    tech: ['WebXR', '8th Wall', 'TypeScript'],
  },
  {
    title: 'DATA_SPIRE',
    subtitle: '3D DATA-VIZ PLATFORM',
    description:
      'City-scale data visualization streaming tiled geometry, with a declarative scene-graph API adopted by three internal teams.',
    tech: ['R3F', 'deck.gl', 'PostgreSQL'],
  },
  {
    title: 'VOID_MAIL',
    subtitle: 'INTERACTIVE CAMPAIGN',
    description:
      'Award-shortlisted scrollytelling campaign — 4M unique visitors, 9min average session, fully accessible fallback experience.',
    tech: ['GSAP', 'ScrollTrigger', 'Framer Motion'],
  },
]

function ProjectNode({ index, project, onSelect }) {
  const ref = useRef()
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

  const angle = (index / PROJECTS.length) * Math.PI * 2

  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    const a = angle + t * 0.15
    ref.current.position.set(
      WORLD.coreCenter.x + Math.cos(a) * 6.5,
      WORLD.coreCenter.y + 1 + Math.sin(t * 1.2 + index * 2) * 0.6,
      WORLD.coreCenter.z + Math.sin(a) * 6.5
    )
    ref.current.rotation.x = t * 0.4 + index
    ref.current.rotation.y = t * 0.6 + index
    const s = hovered ? 1.35 : 1
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, s, 0.12))
  })

  return (
    <mesh
      ref={ref}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(index)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      <boxGeometry args={[0.9, 0.9, 0.9]} />
      <meshStandardMaterial
        color="#1a0a18"
        emissive={hovered ? NEON.green : NEON.magenta}
        emissiveIntensity={hovered ? 2.4 : 1.4}
        roughness={0.3}
        metalness={0.6}
      />
    </mesh>
  )
}

function DataCore({ onProjectSelect }) {
  const ring1 = useRef()
  const ring2 = useRef()
  const ring3 = useRef()
  const coreLight = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (ring1.current) ring1.current.rotation.set(t * 0.5, t * 0.3, 0)
    if (ring2.current) ring2.current.rotation.set(-t * 0.4, 0, t * 0.6)
    if (ring3.current) ring3.current.rotation.set(0, t * 0.7, -t * 0.35)

    /* Room lighting shifts to red as the Sentinel wakes up */
    if (coreLight.current) {
      const alert = rangeT(scroll.p, 0.72, 0.76)
      coreLight.current.color.set(alert > 0.5 ? NEON.red : NEON.cyan)
      coreLight.current.intensity = 40 + Math.sin(t * 3) * 8
    }
  })

  const c = WORLD.coreCenter

  return (
    <group position={c}>
      {/* Central energy column */}
      <mesh>
        <cylinderGeometry args={[0.55, 0.55, 5.2, 24]} />
        <meshStandardMaterial
          color="#052026"
          emissive={NEON.cyan}
          emissiveIntensity={2.2}
          roughness={0.2}
        />
      </mesh>

      {/* Rotating gyroscope rings */}
      <mesh ref={ring1}>
        <torusGeometry args={[2.4, 0.07, 12, 64]} />
        <meshBasicMaterial color={NEON.cyan} toneMapped={false} />
      </mesh>
      <mesh ref={ring2}>
        <torusGeometry args={[3.2, 0.07, 12, 64]} />
        <meshBasicMaterial color={NEON.magenta} toneMapped={false} />
      </mesh>
      <mesh ref={ring3}>
        <torusGeometry args={[4.0, 0.07, 12, 64]} />
        <meshBasicMaterial color={NEON.green} toneMapped={false} />
      </mesh>

      <pointLight ref={coreLight} color={NEON.cyan} intensity={40} distance={40} />

      {/* Interactive portfolio project nodes orbiting the core */}
      {PROJECTS.map((project, i) => (
        <ProjectNode key={project.title} index={i} project={project} onSelect={onProjectSelect} />
      ))}
    </group>
  )
}

function ServerRoom({ onProjectSelect }) {
  const pillars = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2
        return {
          position: [
            WORLD.coreCenter.x + Math.cos(a) * 16,
            4,
            WORLD.coreCenter.z + Math.sin(a) * 16,
          ],
          rotationY: -a,
        }
      }),
    []
  )

  return (
    <group>
      {/* Floor + ceiling discs */}
      <mesh position={[0, -0.6, WORLD.coreCenter.z]}>
        <cylinderGeometry args={[19, 19, 0.4, 48]} />
        <meshStandardMaterial color="#0b0d16" roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh position={[0, 13, WORLD.coreCenter.z]}>
        <cylinderGeometry args={[19, 19, 0.4, 48]} />
        <meshStandardMaterial color="#0b0d16" roughness={0.5} metalness={0.9} />
      </mesh>

      {/* Glowing floor ring */}
      <mesh position={[0, -0.35, WORLD.coreCenter.z]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[8.5, 8.8, 64]} />
        <meshBasicMaterial color={NEON.cyan} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Server pillars around the perimeter */}
      {pillars.map((pl, i) => (
        <group key={i} position={pl.position} rotation-y={pl.rotationY}>
          <mesh>
            <boxGeometry args={[2.4, 9, 1.2]} />
            <meshStandardMaterial color="#131722" roughness={0.4} metalness={0.8} />
          </mesh>
          {/* Blinking server status strip */}
          <mesh position={[0, 0, 0.65]}>
            <boxGeometry args={[0.2, 7.5, 0.05]} />
            <meshBasicMaterial
              color={i % 3 === 0 ? NEON.green : NEON.cyan}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      <DataCore onProjectSelect={onProjectSelect} />
    </group>
  )
}

/* The angry AI Sentinel — a massive red sphere that wakes at 72% */
function AIBoss() {
  const groupRef = useRef()
  const matRef = useRef()
  const lightRef = useRef()

  useFrame((state) => {
    const p = scroll.p
    const t = state.clock.elapsedTime
    /* Grows in at the boss reveal, shrinks away as we escape the room */
    const wake = rangeT(p, 0.72, 0.78)
    const gone = 1 - rangeT(p, 0.86, 0.92)
    const s = Math.min(wake, gone)
    if (groupRef.current) {
      groupRef.current.visible = s > 0.001
      groupRef.current.scale.setScalar(Math.max(s * 4, 0.001))
      groupRef.current.position.y = 6 + Math.sin(t * 1.4) * 0.4
    }
    if (matRef.current) {
      matRef.current.emissiveIntensity = 2.5 + Math.sin(t * 9) * 1.2
    }
    if (lightRef.current) {
      lightRef.current.intensity = s * (120 + Math.sin(t * 9) * 50)
    }
  })

  return (
    <group ref={groupRef} position={[0, 6, WORLD.coreCenter.z]} visible={false}>
      <mesh>
        <sphereGeometry args={[1, 48, 48]} />
        <meshStandardMaterial
          ref={matRef}
          color="#3d0410"
          emissive={NEON.red}
          emissiveIntensity={2.5}
          roughness={0.25}
        />
      </mesh>
      {/* A wireframe "iris" shell for menace */}
      <mesh scale={1.25}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color={NEON.red} wireframe toneMapped={false} />
      </mesh>
      <pointLight ref={lightRef} color={NEON.red} distance={60} intensity={0} />
    </group>
  )
}

/* ------------------------------------------------------------------
 * Scene 7: Escape — falling debris + spark particles.
 * All motion is a deterministic function of scroll progress so the
 * collapse scrubs cleanly forwards AND backwards.
 * ------------------------------------------------------------------ */
function EscapeDebris() {
  const debris = useMemo(
    () =>
      Array.from({ length: 42 }, () => ({
        start: [
          (Math.random() - 0.5) * 16,
          8 + Math.random() * 14,
          -160 - Math.random() * 100,
        ],
        fall: 18 + Math.random() * 26,
        drift: (Math.random() - 0.5) * 6,
        spin: [Math.random() * 4, Math.random() * 4, Math.random() * 4],
        size: 0.4 + Math.random() * 1.3,
      })),
    []
  )
  const refs = useRef([])

  const sparks = useMemo(() => {
    const count = 350
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20
      positions[i * 3 + 1] = Math.random() * 16
      positions[i * 3 + 2] = -150 - Math.random() * 110
    }
    return positions
  }, [])
  const sparkMat = useRef()

  useFrame(() => {
    const p = scroll.p
    const t = rangeT(p, 0.78, 0.92) // collapse window
    const active = t > 0 && t < 1

    refs.current.forEach((mesh, i) => {
      if (!mesh) return
      const d = debris[i]
      mesh.visible = active
      if (!active) return
      mesh.position.set(
        d.start[0] + d.drift * t,
        d.start[1] - d.fall * t,
        d.start[2]
      )
      mesh.rotation.set(d.spin[0] * t * 6, d.spin[1] * t * 6, d.spin[2] * t * 6)
    })

    if (sparkMat.current) {
      sparkMat.current.opacity = active ? Math.sin(t * Math.PI) : 0
    }
  })

  return (
    <group>
      {debris.map((d, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)} visible={false}>
          <boxGeometry args={[d.size, d.size, d.size]} />
          <meshStandardMaterial
            color="#1c202e"
            emissive={NEON.red}
            emissiveIntensity={0.5}
            roughness={0.6}
          />
        </mesh>
      ))}

      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[sparks, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={sparkMat}
          color="#ffb347"
          size={0.18}
          transparent
          opacity={0}
          toneMapped={false}
          depthWrite={false}
        />
      </points>
    </group>
  )
}

/* ------------------------------------------------------------------
 * Scene 8: Sunrise plateau — calm, bright finale
 * ------------------------------------------------------------------ */
function SunrisePlateau() {
  const gradientTex = useMemo(
    () => makeGradientTexture('#2b1055', '#ff9a62'),
    []
  )
  const c = WORLD.sunriseCenter

  return (
    <group position={c}>
      {/* Gradient sky backdrop */}
      <mesh position={[0, 40, -160]}>
        <planeGeometry args={[900, 420]} />
        <meshBasicMaterial map={gradientTex} toneMapped={false} fog={false} />
      </mesh>

      {/* The neon sun */}
      <mesh position={[0, 8, -70]}>
        <sphereGeometry args={[16, 48, 48]} />
        <meshBasicMaterial color="#ffcf8a" toneMapped={false} fog={false} />
      </mesh>
      <pointLight position={[0, 10, -60]} color="#ffb37a" intensity={300} distance={300} />

      {/* Horizon glow bars — synthwave style */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 1.5 - i * 1.6, -69 + i * 0.5]}>
          <boxGeometry args={[44 - i * 6, 0.5, 0.5]} />
          <meshBasicMaterial color={NEON.magenta} transparent opacity={0.5 - i * 0.1} toneMapped={false} fog={false} />
        </mesh>
      ))}

      {/* Landing platform the camera bursts out onto */}
      <mesh position={[0, -2, 40]}>
        <cylinderGeometry args={[26, 30, 2, 8]} />
        <meshStandardMaterial color="#1a1024" roughness={0.6} metalness={0.5} />
      </mesh>
      <mesh position={[0, -0.95, 40]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[22, 22.4, 8]} />
        <meshBasicMaterial color={NEON.cyan} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------
 * All scenes assembled along the master camera path
 * ------------------------------------------------------------------ */
export function Scenes({ onProjectSelect }) {
  return (
    <>
      <HologramScreen />
      <CyberCity />
      <SecurityGate />
      <LaserTunnel />
      <ServerRoom onProjectSelect={onProjectSelect} />
      <AIBoss />
      <EscapeDebris />
      <SunrisePlateau />
    </>
  )
}
