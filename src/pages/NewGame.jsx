import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { Plus, X, Sparkles, ArrowLeft } from 'lucide-react'
import { supabase } from '../supabase.js'

let uid = 0
const blank = () => ({ key: ++uid, value: '' })

export default function NewGame() {
  const [name, setName] = useState('')
  const [rows, setRows] = useState([blank(), blank(), blank()])
  const [busy, setBusy] = useState(false)

  const setAt = (key, value) => setRows(rows.map((r) => (r.key === key ? { ...r, value } : r)))
  const filled = rows.map((r) => r.value.trim()).filter(Boolean)
  const dup = new Set(filled.map((n) => n.toLowerCase())).size !== filled.length
  const valid = name.trim() && filled.length >= 2 && !dup

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    const { data, error } = await supabase.rpc('create_game', { p_name: name, p_names: filled })
    if (error) {
      toast.error(error.message)
      setBusy(false)
      return
    }
    window.location.hash = `#/g/${data}`
  }

  return (
    <>
      <a href="#/" className="back-link"><ArrowLeft size={16} /> Volver</a>
      <form onSubmit={submit} className="card">
        <h2 className="flush">Nuevo juego</h2>

        <label>Nombre del juego</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Navidad familia 2026" maxLength={80} />

        <label>Participantes (incluyéndote a ti)</label>
        <AnimatePresence initial={false}>
          {rows.map((r, i) => (
            <motion.div key={r.key} className="inline" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <input value={r.value} onChange={(e) => setAt(r.key, e.target.value)} placeholder={`Participante ${i + 1}`} maxLength={60} />
              {rows.length > 2 && (
                <button type="button" className="icon-btn" onClick={() => setRows(rows.filter((x) => x.key !== r.key))} aria-label="Quitar">
                  <X size={18} />
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        <button type="button" className="btn ghost" onClick={() => setRows([...rows, blank()])}><Plus size={16} /> Agregar otro</button>

        {dup && <p className="error">Hay nombres repetidos; agrega un apellido o inicial para distinguirlos.</p>}
        <button className="btn primary block" disabled={!valid || busy}>
          <Sparkles size={18} /> {busy ? 'Creando…' : 'Crear juego'}
        </button>
      </form>
    </>
  )
}
