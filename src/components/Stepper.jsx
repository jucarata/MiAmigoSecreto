const STEPS = ['Elige quién eres', 'Tu juego']

export default function Stepper({ step }) {
  return (
    <ol className="stepper">
      {STEPS.map((label, i) => {
        const n = i + 1
        const cls = n < step ? 'done' : n === step ? 'active' : ''
        return (
          <li key={n} className={cls}>
            <span className="dot">{n < step ? '✓' : n}</span>
            <span className="label">{label}</span>
          </li>
        )
      })}
    </ol>
  )
}
