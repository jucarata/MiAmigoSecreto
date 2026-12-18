import { createContext, useCallback, useContext, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const Ctx = createContext(() => Promise.resolve(false))
export const useConfirm = () => useContext(Ctx)

// Reemplaza window.confirm por un diálogo con el estilo de la app.
export function ConfirmProvider({ children }) {
  const [dlg, setDlg] = useState(null)

  const confirm = useCallback(
    (opts) => new Promise((resolve) => setDlg({ ...opts, resolve })),
    []
  )
  const close = (v) => {
    dlg.resolve(v)
    setDlg(null)
  }

  return (
    <Ctx.Provider value={confirm}>
      {children}
      <AnimatePresence>
        {dlg && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => close(false)}>
            <motion.div
              className="dialog"
              role="dialog"
              initial={{ scale: 0.9, y: 16, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3>{dlg.title}</h3>
              <p className="muted">{dlg.text}</p>
              <div className="dialog-actions">
                <button className="btn" onClick={() => close(false)}>Cancelar</button>
                <button className="btn primary" onClick={() => close(true)}>{dlg.okLabel || 'Confirmar'}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  )
}
