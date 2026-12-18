import { useEffect, useState } from 'react'
import { supabase } from '../supabase.js'

export default function Home() {
  const [games, setGames] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('games')
      .select('id,name,drawn,created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => (error ? setError(error.message) : setGames(data)))
  }, [])

  return (
    <>
      <a href="#/new" className="btn primary block">+ Crear un juego</a>
      <h2>Mis juegos</h2>
      {error && <p className="error">{error}</p>}
      {games === null && !error && <p className="muted">Cargando…</p>}
      {games?.length === 0 && (
        <p className="muted">Aún no estás en ningún juego. Crea uno o abre el link que te compartieron.</p>
      )}
      <ul className="list">
        {games?.map((g) => (
          <li key={g.id}>
            <a href={`#/g/${g.id}`} className="row">
              <span>{g.name}</span>
              <span className={`tag ${g.drawn ? 'ok' : ''}`}>{g.drawn ? 'Sorteado' : 'Pendiente'}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
