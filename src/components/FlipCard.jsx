import { useState } from 'react'
import { motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import { Gift, Eye, EyeOff } from 'lucide-react'

export default function FlipCard({ secret }) {
  const [flipped, setFlipped] = useState(false)
  const [seen, setSeen] = useState(false)

  function toggle() {
    if (!flipped && !seen) {
      setSeen(true)
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.55 }, colors: ['#d6336c', '#7048e8', '#fcc419', '#51cf66'] })
    }
    setFlipped(!flipped)
  }

  return (
    <motion.button
      className="flip"
      onClick={toggle}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      aria-label="Mirar mi amigo secreto"
    >
      <motion.span
        className="flip-inner"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 120, damping: 16 }}
      >
        <span className="face front">
          <Gift size={46} strokeWidth={1.6} />
          <span className="face-title">MIRAR MI AMIGO SECRETO</span>
          <small><Eye size={14} /> Toca para voltear</small>
        </span>
        <span className="face back">
          <small>Tu amigo secreto es</small>
          <strong>{secret}</strong>
          <small><EyeOff size={14} /> Toca para ocultar</small>
        </span>
      </motion.span>
    </motion.button>
  )
}
