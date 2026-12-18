import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Plus, ChevronRight, Gift, PartyPopper, Clock, Loader2 } from 'lucide-react'
import { supabase } from '../supabase.js'

export default function Home() {
  const [games, setGames] = useState(null)

  useEffect(() => {
    supabase
      .from('games')
      .select('id,name,drawn,created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error(error.message)
        setGames(data || [])
      })
  }, [])

  return (
    <>
      <a href="#/new" className="btn primary block"><Plus size={18} /> Crear un juego</a>
      <h2>Mis juegos</h2>

      {games === null && <p className="center muted loading"><Loader2 className="spin" /> Cargando…</p>}

      {games?.length === 0 && (
        <div className="card empty">
          <Gift size={40} strokeWidth={1.5} />
          <p><strong>Aún no estás en ningún juego</strong></p>
          <p className="muted">Crea uno nuevo o abre el link que te compartieron.</p>
        </div>
      )}

      <ul className="list">
        {games?.map((g, i) => (
          <motion.li key={g.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <a href={`#/g/${g.id}`} className="card game-item">
              <span className="game-icon">{g.drawn ? <PartyPopper size={22} /> : <Gift size={22} />}</span>
              <span className="grow">
                <strong>{g.name}</strong>
                <span className={`tag ${g.drawn ? 'ok' : ''}`}>
                  {g.drawn ? <><PartyPopper size={12} /> Sorteado</> : <><Clock size={12} /> Pendiente</>}
                </span>
              </span>
              <ChevronRight size={20} className="muted" />
            </a>
          </motion.li>
        ))}
      </ul>
    </>
  )
}
