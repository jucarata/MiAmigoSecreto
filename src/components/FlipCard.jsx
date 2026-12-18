import { useState } from 'react'

export default function FlipCard({ secret }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <button className={`flip ${flipped ? 'is-flipped' : ''}`} onClick={() => setFlipped(!flipped)} aria-label="Mirar mi amigo secreto">
      <span className="flip-inner">
        <span className="face front">
          <span className="gift">🎁</span>
          <span>MIRAR MI AMIGO SECRETO</span>
          <small>Toca para voltear</small>
        </span>
        <span className="face back">
          <small>Tu amigo secreto es</small>
          <strong>{secret}</strong>
          <small>Toca para ocultar</small>
        </span>
      </span>
    </button>
  )
}
