import { useMemo } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'

function seededRandom(seed) {
  const x = Math.sin(seed + 1) * 10000
  return x - Math.floor(x)
}

function generateParticles(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: seededRandom(i * 4) * 98,
    y: seededRandom(i * 4 + 1) * 98,
    size: 14 + seededRandom(i * 4 + 2) * 16,
    duration: 6 + seededRandom(i * 7) * 7,
    delay: seededRandom(i * 5) * 3,
    icon: ['🍃', '☕', '🥭', '🌾', '✨', '🫧'][Math.floor(seededRandom(i * 13) * 6)],
    layer: Math.floor(seededRandom(i * 17) * 3), // 0=slow, 1=medium, 2=fast
    opacity: 0.12 + seededRandom(i * 19) * 0.18,
  }))
}

function Particle({ p, scrollProgress }) {
  const speedMap = [0.06, 0.15, 0.25]
  const speed = speedMap[p.layer]
  const yMove = useTransform(
    scrollProgress,
    [0, 1],
    ['0%', `${speed * 120 * (p.id % 2 === 0 ? -1 : 1)}%`]
  )

  return (
    <motion.div
      className="absolute pointer-events-none select-none parallax-layer"
      style={{
        left: `${p.x}%`,
        top: `${p.y}%`,
        fontSize: p.size,
        opacity: p.opacity,
        y: yMove,
      }}
      animate={{
        y: [`0px`, `${(p.id % 2 === 0 ? -1 : 1) * 12}px`, `0px`],
        rotate: [0, p.id % 2 === 0 ? 12 : -12, 0],
      }}
      transition={{
        duration: p.duration,
        delay: p.delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      {p.icon}
    </motion.div>
  )
}

export default function FloatingParticles() {
  const { scrollYProgress } = useScroll()
  const particles = useMemo(() => generateParticles(16), [])

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
      {particles.map((p) => (
        <Particle key={p.id} p={p} scrollProgress={scrollYProgress} />
      ))}
    </div>
  )
}
