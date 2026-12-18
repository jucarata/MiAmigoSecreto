import { useEffect, useState } from 'react'
import { configured, ensureSession } from './supabase.js'
import Home from './pages/Home.jsx'
import NewGame from './pages/NewGame.jsx'
import Game from './pages/Game.jsx'

function parseHash() {
  const h = window.location.hash.replace(/^#/, '') || '/'
  const m = h.match(/^\/g\/([0-9a-fA-F-]{36})$/)
  if (m) return { page: 'game', id: m[1] }
  if (h === '/new') return { page: 'new' }
  return { page: 'home' }
}

export default function App() {
  const [route, setRoute] = useState(parseHash())
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const onHash = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!configured) return
    ensureSession().then(setUser).catch((e) => setError(e.message))
  }, [])

  if (!configured) {
    return (
      <Shell>
        <div className="card">
          <h2>Falta configurar Supabase</h2>
          <p>Completa <code>VITE_SUPABASE_URL</code> en el archivo <code>.env</code> y reinicia el servidor.</p>
        </div>
      </Shell>
    )
  }
  if (error) {
    return (
      <Shell>
        <div className="card">
          <h2>No se pudo iniciar tu perfil</h2>
          <p className="error">{error}</p>
          <p>Revisa que «Allow anonymous sign-ins» esté activado en Supabase.</p>
        </div>
      </Shell>
    )
  }
  if (!user) return <Shell><p className="muted center">Cargando…</p></Shell>

  return (
    <Shell>
      {route.page === 'home' && <Home user={user} />}
      {route.page === 'new' && <NewGame />}
      {route.page === 'game' && <Game key={route.id} id={route.id} user={user} />}
    </Shell>
  )
}

function Shell({ children }) {
  return (
    <div className="app">
      <header>
        <a href="#/" className="logo">🎁 Amigo Secreto</a>
      </header>
      <main>{children}</main>
    </div>
  )
}
