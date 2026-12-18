import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { Gift, TriangleAlert, Loader2 } from 'lucide-react'
import { configured, ensureSession } from './supabase.js'
import { ConfirmProvider } from './components/Confirm.jsx'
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
    const onHash = () => {
      setRoute(parseHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!configured) return
    ensureSession().then(setUser).catch((e) => setError(e.message))
  }, [])

  let body
  if (!configured) {
    body = <Notice title="Falta configurar Supabase">Completa <code>VITE_SUPABASE_URL</code> en el archivo <code>.env</code> y reinicia el servidor.</Notice>
  } else if (error) {
    body = <Notice title="No se pudo iniciar tu perfil">{error}. Revisa que «Allow anonymous sign-ins» esté activado en Supabase.</Notice>
  } else if (!user) {
    body = <p className="center muted loading"><Loader2 className="spin" /> Cargando…</p>
  } else if (route.page === 'home') body = <Home />
  else if (route.page === 'new') body = <NewGame />
  else body = <Game key={route.id} id={route.id} user={user} />

  return (
    <ConfirmProvider>
      <div className="app">
        <header>
          <a href="#/" className="logo">
            <span className="logo-mark"><Gift size={20} /></span> Amigo Secreto
          </a>
        </header>
        <main>{body}</main>
      </div>
      <Toaster position="top-center" richColors closeButton />
    </ConfirmProvider>
  )
}

function Notice({ title, children }) {
  return (
    <div className="card notice">
      <TriangleAlert size={28} />
      <h2>{title}</h2>
      <p className="muted">{children}</p>
    </div>
  )
}
