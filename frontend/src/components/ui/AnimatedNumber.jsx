import { useEffect, useState } from 'react'
import { useMotionValueEvent, useSpring } from 'framer-motion'

export default function AnimatedNumber({ value, format = (v) => String(Math.round(v)), className = '' }) {
  const numericValue = Number.isFinite(Number(value)) ? Number(value) : 0
  const spring = useSpring(numericValue, {
    stiffness: 95,
    damping: 24,
    mass: 0.8,
  })
  const [rendered, setRendered] = useState(() => format(numericValue))

  useEffect(() => {
    spring.set(numericValue)
  }, [numericValue, spring])

  useMotionValueEvent(spring, 'change', (latest) => {
    setRendered(format(latest))
  })

  return <span className={`tabular-nums ${className}`}>{rendered}</span>
}
