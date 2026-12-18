import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase.js'
import FlipCard from '../components/FlipCard.jsx'
import Stepper from '../components/Stepper.jsx'

export default function Game({ id, user }) {
  const [game, setGame] = useState(null)
  const [people, setPeople] = useState([])
  const [secret, setSecret] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | missing
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [newName, setNewName] = useState('')
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    const { data: g } = await supabase.from('games').select('*').eq('id', id).maybeSingle()
    if (!g) return setState('missing')
    const { data: p } = await supabase.from('participants').select('id,name,user_id').eq('game_id', id).order('name')
    setGame(g)
    setPeople(p || [])
    if (g.drawn) {
      const { data: s } = await supabase.rpc('get_my_secret_friend', { p_game: id })
      setSecret(s)
    }
    setState('ready')
  }, [id])

  useEffect(() => {
    // Abrir el link = quedar unido al juego.
    supabase.rpc('join_game', { p_game: id }).then(({ data, error }) => {
      if (error) setError(error.message)
      else if (!data) setState('missing')
      else load()
    })
  }, [id, load])

  async function run(fn) {
    setBusy(true)
    setError('')
    const { error } = await fn()
    if (error) setError(error.message)
    await load()
    setBusy(false)
  }

  if (state === 'loading') return <p className="muted center">Cargando…</p>
  if (state === 'missing') return <div className="card"><h2>Juego no encontrado</h2><p>Revisa que el link esté completo.</p></div>

  const me = people.find((p) => p.user_id === user.id)
  const isCreator = game.creator_id === user.id
  const link = `${window.location.origin}${window.location.pathname}#/g/${id}`

  async function copy() {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  // Paso 1: vista aparte, hay que elegir quién eres antes de ver el juego.
  if (!me) {
    return (
      <>
        <Stepper step={1} />
        <h2>{game.name}</h2>
        {error && <p className="error">{error}</p>}
        <div className="card">
          <h3>¿Quién eres?</h3>
          <p className="muted">Elige tu nombre en la lista. Solo puedes hacerlo una vez.</p>
          <ul className="list">
            {people.map((p) => (
              <li key={p.id}>
                <button
                  className="row btn-row"
                  disabled={busy || p.user_id}
                  onClick={() => {
                    if (window.confirm(`¿Confirmas que eres ${p.name}? No podrás cambiarlo.`))
                      run(() => supabase.rpc('claim_participant', { p_participant: p.id }))
                  }}
                >
                  <span>{p.name}</span>
                  {p.user_id && <span className="tag">Ya elegido</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </>
    )
  }

  return (
    <>
      <Stepper step={2} />
      <h2>{game.name}</h2>
      {error && <p className="error">{error}</p>}

      {/* 2. Tarjeta del amigo secreto */}
      {game.drawn && (
        <div className="center">
          <p className="muted">Hola, {me.name}</p>
          {secret ? <FlipCard secret={secret} /> : <p className="muted">No se encontró tu asignación.</p>}
        </div>
      )}
      {!game.drawn && (
        <div className="card center">
          <p>Hola, <strong>{me.name}</strong>.</p>
          <p className="muted">El sorteo aún no se ha hecho. Cuando el creador lo haga, aquí aparecerá tu tarjeta.</p>
          <button className="btn ghost" onClick={load}>Actualizar</button>
        </div>
      )}

      {/* 3. Invitar */}
      <div className="card">
        <h3>Invitar</h3>
        <p className="muted">Comparte este link; quien lo abra queda en el juego.</p>
        <div className="inline">
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
          <button className="btn" onClick={copy}>{copied ? '¡Copiado!' : 'Copiar'}</button>
        </div>
      </div>

      {/* 4. Participantes */}
      <div className="card">
        <h3>Participantes ({people.length})</h3>
        <ul className="list">
          {people.map((p) => (
            <li key={p.id} className="row">
              <span>{p.name}{p.user_id === user.id ? ' (tú)' : ''}</span>
              <span className="inline">
                <span className={`tag ${p.user_id ? 'ok' : ''}`}>{p.user_id ? 'Unido' : 'Sin unirse'}</span>
                {isCreator && !game.drawn && (
                  <button className="btn ghost small" disabled={busy || people.length <= 2}
                    onClick={() => run(() => supabase.rpc('remove_participant', { p_participant: p.id }))}>✕</button>
                )}
              </span>
            </li>
          ))}
        </ul>
        {isCreator && !game.drawn && (
          <form className="inline" onSubmit={(e) => {
            e.preventDefault()
            if (!newName.trim()) return
            run(() => supabase.rpc('add_participant', { p_game: id, p_name: newName })).then(() => setNewName(''))
          }}>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Agregar participante" maxLength={60} />
            <button className="btn" disabled={busy}>Agregar</button>
          </form>
        )}
      </div>

      {/* 5. Sortear (solo creador) */}
      {isCreator && !game.drawn && (
        <button
          className="btn primary block"
          disabled={busy || people.length < 2}
          onClick={() => {
            if (window.confirm('¿Hacer el sorteo ahora? No se puede repetir ni cambiar la lista después.'))
              run(() => supabase.rpc('draw_game', { p_game: id }))
          }}
        >
          🎲 Sortear amigos secretos
        </button>
      )}
    </>
  )
}
