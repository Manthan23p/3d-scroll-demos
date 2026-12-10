import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import {
  EffectComposer,
  Bloom,
  ChromaticAberration,
  Noise,
  Vignette,
} from '@react-three/postprocessing'
import { motion, AnimatePresence } from 'framer-motion'
import { Experience, scroll } from './Experience'
import { PROJECTS } from './Scenes'

/* ------------------------------------------------------------------
 * HUD building blocks
 * ------------------------------------------------------------------ */

const fade = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -24 },
  transition: { duration: 0.5 },
}

/* Vertical mission-progress rail — reads scroll.p on rAF, no re-renders */
function ProgressRail() {
  const fillRef = useRef()
  useEffect(() => {
    let raf
    const tick = () => {
      if (fillRef.current) fillRef.current.style.height = `${scroll.p * 100}%`
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="progress-rail">
      <div className="progress-fill" ref={fillRef} />
    </div>
  )
}

function TerminalBriefing() {
  const lines = [
    '> INITIALIZING NEURO-LINK v2.077 ...',
    '> DECRYPTING ACCESS KEYS ......... OK',
    '> SPOOFING NEONEX PERIMETER ID ... OK',
    '> UPLINK ESTABLISHED',
  ]
  return (
    <motion.div className="terminal" {...fade}>
      {lines.map((line, i) => (
        <motion.div
          key={line}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 * i, duration: 0.15 }}
        >
          {line}
        </motion.div>
      ))}
      <motion.div
        className="mission-card"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: lines.length * 0.35 + 0.2, duration: 0.5 }}
      >
        <h1>MISSION: STEAL AI SOURCE CODE</h1>
        <p>
          TARGET &gt;&gt; NEONEX TOWER — DATA CORE, SUBLEVEL 9<br />
          CLEARANCE &gt;&gt; <span className="warn">NONE. YOU WERE NEVER HERE.</span>
          <br />
          METHOD &gt;&gt; SCROLL TO DESCEND INTO THE GRID
          <span className="cursor" />
        </p>
      </motion.div>
    </motion.div>
  )
}

function SceneTag({ title, hint }) {
  return (
    <motion.div className="scene-tag" {...fade}>
      {title}
      {hint && <small>{hint}</small>}
    </motion.div>
  )
}

function BossAlert() {
  return (
    <motion.div {...fade} style={{ position: 'absolute', inset: 0 }}>
      <div className="alert-overlay" />
      <div className="alert-text">⚠ INTRUSION DETECTED — SENTINEL ONLINE ⚠</div>
    </motion.div>
  )
}

function MissionComplete() {
  return (
    <motion.div
      className="complete"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
    >
      <motion.h1
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.7, ease: 'easeOut' }}
      >
        MISSION COMPLETE
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
      >
        DATA CORE SECURED // THE GRID WILL REMEMBER YOU
      </motion.p>
      <motion.div
        className="contact-links"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2 }}
      >
        <a href="mailto:you@example.com">Email</a>
        <a href="https://github.com/yourname" target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a href="https://linkedin.com/in/yourname" target="_blank" rel="noreferrer">
          LinkedIn
        </a>
      </motion.div>
    </motion.div>
  )
}

function ProjectModal({ project, onClose }) {
  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="modal"
        initial={{ scale: 0.85, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.85, y: 30, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>{project.title}</h2>
        <div className="modal-sub">{project.subtitle}</div>
        <p>{project.description}</p>
        <div className="tech">
          {project.tech.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <button onClick={onClose}>Close_File</button>
      </motion.div>
    </motion.div>
  )
}

/* Phase → HUD content routing */
function Hud({ phase }) {
  return (
    <div className="hud">
      <div className="hud-frame">
        NEONEX<span>::</span>BREACH — LIVE FEED
      </div>
      <ProgressRail />

      <AnimatePresence mode="wait">
        {phase === 'briefing' && <TerminalBriefing key="briefing" />}
        {phase === 'city' && (
          <SceneTag key="city" title="Sector 07 // Neonex District" hint="keep scrolling — approach vector locked" />
        )}
        {phase === 'tunnel' && (
          <SceneTag key="tunnel" title="Security Grid Active" hint="auto-evasion engaged" />
        )}
        {phase === 'server' && (
          <SceneTag key="server" title="Data Core Located" hint="click an orbiting node to inspect project files" />
        )}
        {phase === 'boss' && <BossAlert key="boss" />}
        {phase === 'escape' && (
          <SceneTag key="escape" title="!! Structural Collapse !!" hint="get out. now." />
        )}
        {phase === 'complete' && <MissionComplete key="complete" />}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------
 * App root: fixed Canvas + post-processing + tall scroll track + HUD
 * ------------------------------------------------------------------ */
export default function App() {
  const [phase, setPhase] = useState('briefing')
  const [projectIndex, setProjectIndex] = useState(null)

  /* Stable callbacks so Experience's effect never re-runs on renders */
  const handlePhase = useCallback((next) => setPhase(next), [])
  const handleProjectSelect = useCallback((i) => setProjectIndex(i), [])
  const closeModal = useCallback(() => setProjectIndex(null), [])

  return (
    <>
      <div className="canvas-wrap">
        <Canvas
          camera={{ fov: 55, near: 0.1, far: 600, position: [0, 0.6, 9] }}
          dpr={[1, 2]}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
        >
          <Experience onPhase={handlePhase} onProjectSelect={handleProjectSelect} />

          <EffectComposer>
            <Bloom
              intensity={1.15}
              luminanceThreshold={0.25}
              luminanceSmoothing={0.6}
              mipmapBlur
            />
            <ChromaticAberration offset={[0.0014, 0.0008]} />
            <Noise opacity={0.07} />
            <Vignette eskil={false} offset={0.2} darkness={0.85} />
          </EffectComposer>
        </Canvas>
      </div>

      {/* Tall scroll track: 1000vh drives the 0-100% master timeline */}
      <div id="scroll-track" />

      <Hud phase={phase} />

      <AnimatePresence>
        {projectIndex !== null && (
          <ProjectModal project={PROJECTS[projectIndex]} onClose={closeModal} />
        )}
      </AnimatePresence>
    </>
  )
}
