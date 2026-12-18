import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import confetti from 'canvas-confetti'
import { Copy, Check, Dices, Plus, X, Link2, Users, Clock, RefreshCw, UserCheck, UserRound, Loader2, SearchX, ArrowLeft } from 'lucide-react'
import { supabase } from '../supabase.js'
import FlipCard from '../components/FlipCard.jsx'
import Avatar from '../components/Avatar.jsx'

export default function Game({ id, user }) {
  const [game, setGame] = useState(null)
  const [people, setPeople] = useState([])
  const [secret, setSecret] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | missing
  const [busy, setBusy] = useState(false)
  const [newName, setNewName] = useState('')
  const [copied, setCopied] = useState(false)
  const [selected, setSelected] = useState(null)
  const [confirmDraw, setConfirmDraw] = useState(false)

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
      if (error) {
        toast.error(error.message)
        setState('missing')
      } else if (!data) setState('missing')
      else load()
    })
  }, [id, load])

  async function run(fn, okMsg) {
    setBusy(true)
    const { error } = await fn()
    if (error) toast.error(error.message)
    else if (okMsg) toast.success(okMsg)
    await load()
    setBusy(false)
    return !error
  }

  if (state === 'loading') return <p className="center muted loading"><Loader2 className="spin" /> Cargando…</p>
  if (state === 'missing') {
    return (
      <div className="card notice">
        <SearchX size={32} />
        <h2>Juego no encontrado</h2>
        <p className="muted">Revisa que el link esté completo.</p>
        <a href="#/" className="btn">Ir al inicio</a>
      </div>
    )
  }

  const me = people.find((p) => p.user_id === user.id)
  const isCreator = game.creator_id === user.id
  const link = `${window.location.origin}${window.location.pathname}#/g/${id}`

  /* ─────────── Vista 1: elegir quién eres ─────────── */
  if (!me) {
    return (
      <>
        <div className="hero">
          <span className="hero-icon"><UserRound size={28} /></span>
          <h2 className="flush">{game.name}</h2>
          <p className="muted">¿Quién eres?</p>
        </div>
        <ul className="list scroll scroll-claim">
          {people.map((p, i) => (
            <motion.li key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <button
                className={`card pick ${selected === p.id ? 'selected' : ''}`}
                disabled={busy || Boolean(p.user_id)}
                onClick={() => setSelected(p.id)}
              >
                <Avatar name={p.name} />
                <span className="grow left">{p.name}</span>
                {p.user_id ? <span className="tag">Ya elegido</span> : selected === p.id ? <Check size={20} className="sel-check" /> : <UserCheck size={18} className="muted" />}
              </button>
            </motion.li>
          ))}
        </ul>
        <div className="confirm-bar">
          <span className="muted">Una vez confirmado no podrás cambiarlo.</span>
          <button
            className="btn primary"
            disabled={!selected || busy}
            onClick={() => run(() => supabase.rpc('claim_participant', { p_participant: selected }))}
          >
            Confirmar
          </button>
        </div>
      </>
    )
  }

  /* ─────────── Vista 2: el juego ─────────── */
  async function copy() {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    toast.success('Link copiado')
    setTimeout(() => setCopied(false), 1800)
  }

  async function draw() {
    const done = await run(() => supabase.rpc('draw_game', { p_game: id }), game.drawn ? '¡Sorteo rehecho!' : '¡Sorteo hecho!')
    setConfirmDraw(false)
    if (done) confetti({ particleCount: 140, spread: 90, origin: { y: 0.6 } })
  }

  return (
    <>
      <a href="#/" className="back-link"><ArrowLeft size={16} /> Mis juegos</a>
      <div className="hero">
        <Avatar name={me.name} size={52} />
        <h2 className="flush">{game.name}</h2>
        <p className="muted">Hola, <strong>{me.name}</strong></p>
      </div>

      {game.drawn ? (
        secret ? <FlipCard secret={secret} /> : <p className="muted center">No se encontró tu asignación.</p>
      ) : (
        <div className="card waiting">
          <Clock size={30} strokeWidth={1.6} />
          <p><strong>El sorteo aún no se ha hecho</strong></p>
          <p className="muted">Cuando el creador lo haga, aquí aparecerá tu tarjeta.</p>
          <button className="btn ghost" onClick={load}><RefreshCw size={16} /> Actualizar</button>
        </div>
      )}

      <div className="card">
        <h3><Link2 size={18} /> Invitar</h3>
        <p className="muted">Comparte este link; quien lo abra queda en el juego.</p>
        <div className="inline">
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
          <button className="btn" onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copiado' : 'Copiar'}</button>
        </div>
      </div>

      <div className="card">
        <h3><Users size={18} /> Participantes <span className="count">{people.length}</span></h3>
        <ul className="list scroll scroll-people">
          {people.map((p) => (
            <li key={p.id} className="person">
              <Avatar name={p.name} size={34} />
              <span className="grow">{p.name}{p.user_id === user.id ? ' (tú)' : ''}</span>
              <span className={`tag ${p.user_id ? 'ok' : ''}`}>{p.user_id ? <><Check size={12} /> Unido</> : 'Sin unirse'}</span>
              {isCreator && (
                <button className="icon-btn" disabled={busy || people.length <= 2} aria-label={`Quitar a ${p.name}`}
                  onClick={() => run(() => supabase.rpc('remove_participant', { p_participant: p.id }))}>
                  <X size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
        {isCreator && game.drawn && (
          <p className="muted">Si agregas o quitas a alguien, el sorteo se borra y tendrás que volver a hacerlo.</p>
        )}
        {isCreator && (
          <form className="inline" onSubmit={async (e) => {
            e.preventDefault()
            if (!newName.trim()) return
            if (await run(() => supabase.rpc('add_participant', { p_game: id, p_name: newName }))) setNewName('')
          }}>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Agregar participante" maxLength={60} />
            <button className="btn" disabled={busy || !newName.trim()}><Plus size={16} /> Agregar</button>
          </form>
        )}
      </div>

      {isCreator && (
        confirmDraw ? (
          <div className="card">
            <h3><Dices size={18} /> {game.drawn ? '¿Rehacer el sorteo?' : '¿Hacer el sorteo ahora?'}</h3>
            <p className="muted">
              {game.drawn
                ? 'Se borrará el sorteo anterior y todos recibirán un nuevo amigo secreto.'
                : 'Se asignará un amigo secreto a todos los participantes de la lista.'}
            </p>
            <div className="actions-right">
              <button className="btn" disabled={busy} onClick={() => setConfirmDraw(false)}>Cancelar</button>
              <button className="btn primary" disabled={busy} onClick={draw}>{game.drawn ? 'Rehacer' : 'Sortear'}</button>
            </div>
          </div>
        ) : (
          <button className={`btn block ${game.drawn ? '' : 'primary'}`} disabled={busy || people.length < 2} onClick={() => setConfirmDraw(true)}>
            {game.drawn ? <><RefreshCw size={18} /> Rehacer sorteo</> : <><Dices size={20} /> Sortear amigos secretos</>}
          </button>
        )
      )}
    </>
  )
}
