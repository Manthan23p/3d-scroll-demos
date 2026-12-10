import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Scenes } from './Scenes'

gsap.registerPlugin(ScrollTrigger)

/* ------------------------------------------------------------------
 * Shared scroll state.
 * Mutated by ScrollTrigger every scroll tick and read inside useFrame
 * by any component that needs it — no React re-renders on scroll.
 * ------------------------------------------------------------------ */
export const scroll = { p: 0 }

/* Master phase map — single source of truth for 3D and HTML UI. */
export const PHASES = [
  { id: 'briefing', from: 0.0, to: 0.1 },
  { id: 'city', from: 0.1, to: 0.35 },
  { id: 'tunnel', from: 0.35, to: 0.5 },
  { id: 'server', from: 0.5, to: 0.72 },
  { id: 'boss', from: 0.72, to: 0.8 },
  { id: 'escape', from: 0.8, to: 0.9 },
  { id: 'complete', from: 0.9, to: 1.001 },
]

export const phaseAt = (p) =>
  PHASES.find((ph) => p >= ph.from && p < ph.to)?.id ?? 'complete'

/* Normalized 0..1 progress within an arbitrary scroll range. */
export const rangeT = (p, from, to) =>
  THREE.MathUtils.clamp((p - from) / (to - from), 0, 1)

/* World anchors used by both the camera path and the scene layout. */
export const WORLD = {
  hologramZ: 0,
  cityStartZ: -12,
  cityEndZ: -124,
  gateZ: -130,
  tunnelStartZ: -136,
  tunnelEndZ: -214,
  coreCenter: new THREE.Vector3(0, 2.5, -262),
  sunriseCenter: new THREE.Vector3(0, 200, -120),
}

/* Atmosphere color keys (background + fog), blended per-frame. */
const COL_NIGHT = new THREE.Color('#05070f')
const COL_ALERT = new THREE.Color('#2a040c')
const COL_DAWN = new THREE.Color('#ff9a62')
const _bg = new THREE.Color()

export function Experience({ onPhase, onProjectSelect }) {
  const { camera, scene } = useThree()
  const ambientRef = useRef()

  /* The GSAP-animated camera rig: position (x,y,z) + lookAt (lx,ly,lz).
   * The timeline tweens THIS object; useFrame applies it to the real
   * camera every frame with snake/shake offsets layered on top. */
  const rig = useMemo(
    () => ({ x: 0, y: 0.6, z: 9, lx: 0, ly: 0.8, lz: 0 }),
    []
  )

  useLayoutEffect(() => {
    scene.fog = new THREE.Fog(COL_NIGHT.clone(), 8, 110)

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: document.body,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.8, // smooth catch-up while staying glued to the scrollbar
          onUpdate: (self) => {
            scroll.p = self.progress
            onPhase?.(phaseAt(self.progress))
          },
        },
      })

      /* Timeline is 100 units long => 1 unit = 1% of total scroll.
       * Each go() moves the rig to a new camera keyframe. */
      const go = (dur, [x, y, z], [lx, ly, lz]) =>
        tl.to(rig, { x, y, z, lx, ly, lz, duration: dur })

      /* 0-10%  Briefing: drift toward the holographic mission screen */
      go(10, [0, 0.6, 5.2], [0, 0.8, 0])

      /* 10-35% Cyber City: fly the skyscraper corridor */
      go(25, [0, 3, WORLD.cityEndZ + 4], [0, 3, WORLD.cityEndZ - 40])

      /* 35-40% Approach the security gate */
      go(5, [0, 2.4, WORLD.gateZ - 3], [0, 2.4, WORLD.gateZ - 40])

      /* 40-50% Laser tunnel (sinusoidal evasion added per-frame) */
      go(10, [0, 2.4, WORLD.tunnelEndZ + 2], [0, 2.4, WORLD.tunnelEndZ - 30])

      /* 50-55% Enter the server room, settle on the Data Core */
      go(5, [0, 3.5, -242], [0, 2.5, -262])

      /* 55-72% Slow cinematic drift around the core (interaction time) */
      go(17, [7, 4.5, -252], [0, 2.5, -262])

      /* 72-80% Boss reveal: pull back and up, face the Sentinel */
      go(8, [0, 5.5, -238], [0, 6, -262])

      /* 80-90% Escape: violent reverse back down the tunnel */
      go(10, [0, 3, -150], [0, 4, -262])

      /* 90-100% Burst out to the sunrise plateau */
      go(10, [0, 201, -58], [0, 206, -190])
    })

    return () => {
      ctx.revert()
      scene.fog = null
    }
  }, [scene, rig, onPhase])

  useFrame((state) => {
    const p = scroll.p

    /* --- Base camera pose from the GSAP rig --- */
    let ox = 0
    let oy = 0

    /* Laser-tunnel evasion: a damped sine "snake" that is zero at both
     * ends of the segment so it splices seamlessly into the keyframes. */
    const tunnelT = rangeT(p, 0.4, 0.5)
    if (tunnelT > 0 && tunnelT < 1) {
      const envelope = Math.sin(tunnelT * Math.PI)
      ox += Math.sin(tunnelT * Math.PI * 6) * 2.4 * envelope
      oy += Math.sin(tunnelT * Math.PI * 4 + 1.3) * 1.3 * envelope
    }

    /* Camera shake: ramps in at the boss reveal, peaks during escape. */
    const shakeIn = rangeT(p, 0.72, 0.76)
    const shakeOut = 1 - rangeT(p, 0.88, 0.92)
    const shake = Math.min(shakeIn, shakeOut) * 0.28
    if (shake > 0.001) {
      const t = state.clock.elapsedTime
      ox += (Math.sin(t * 47.3) + Math.sin(t * 31.7)) * shake * 0.5
      oy += (Math.sin(t * 53.1) + Math.sin(t * 29.3)) * shake * 0.5
    }

    camera.position.set(rig.x + ox, rig.y + oy, rig.z)
    camera.lookAt(rig.lx + ox * 0.4, rig.ly + oy * 0.4, rig.lz)

    /* --- Atmosphere: background + fog, deterministic function of p so
     *     it scrubs perfectly in both directions --- */
    _bg.copy(COL_NIGHT)
    _bg.lerp(COL_ALERT, rangeT(p, 0.72, 0.76) * (1 - rangeT(p, 0.88, 0.93)))
    _bg.lerp(COL_DAWN, rangeT(p, 0.9, 0.97))
    scene.background = scene.background || new THREE.Color()
    scene.background.copy(_bg)
    if (scene.fog) {
      scene.fog.color.copy(_bg)
      /* Open the fog up for the wide sunrise vista */
      scene.fog.far = 110 + rangeT(p, 0.9, 0.97) * 400
    }

    /* Calm, bright light for the finale */
    if (ambientRef.current) {
      ambientRef.current.intensity = 0.35 + rangeT(p, 0.9, 0.97) * 1.4
    }
  })

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.35} />
      <directionalLight position={[10, 20, 10]} intensity={0.35} />
      <Scenes onProjectSelect={onProjectSelect} />
    </>
  )
}
