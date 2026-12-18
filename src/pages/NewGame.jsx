import { useState } from 'react'
import { supabase } from '../supabase.js'

export default function NewGame() {
  const [name, setName] = useState('')
  const [names, setNames] = useState(['', '', ''])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const setAt = (i, v) => setNames(names.map((n, j) => (j === i ? v : n)))
  const filled = names.map((n) => n.trim()).filter(Boolean)
  const dup = new Set(filled.map((n) => n.toLowerCase())).size !== filled.length
  const valid = name.trim() && filled.length >= 2 && !dup

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { data, error } = await supabase.rpc('create_game', { p_name: name, p_names: filled })
    if (error) {
      setError(error.message)
      setBusy(false)
      return
    }
    window.location.hash = `#/g/${data}`
  }

  return (
    <form onSubmit={submit} className="card">
      <h2>Nuevo juego</h2>
      <label>Nombre del juego</label>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Navidad familia 2026" maxLength={80} />

      <label>Participantes (incluyéndote a ti)</label>
      {names.map((n, i) => (
        <div className="inline" key={i}>
          <input value={n} onChange={(e) => setAt(i, e.target.value)} placeholder={`Participante ${i + 1}`} maxLength={60} />
          {names.length > 2 && (
            <button type="button" className="btn ghost" onClick={() => setNames(names.filter((_, j) => j !== i))} aria-label="Quitar">✕</button>
          )}
        </div>
      ))}
      <button type="button" className="btn ghost" onClick={() => setNames([...names, ''])}>+ Agregar otro</button>

      {dup && <p className="error">Hay nombres repetidos; agrega un apellido o inicial para distinguirlos.</p>}
      {error && <p className="error">{error}</p>}
      <button className="btn primary block" disabled={!valid || busy}>{busy ? 'Creando…' : 'Crear juego'}</button>
    </form>
  )
}
