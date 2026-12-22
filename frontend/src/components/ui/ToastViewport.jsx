import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, Sparkles, X } from 'lucide-react'
import { SMOOTH_EASE } from '../../constants/motionPresets'

const STYLES = {
  success: {
    border: 'border-blue-500/35 bg-[#0c1524]/95 text-slate-100',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-400" />,
  },
  celebrate: {
    border: 'border-emerald-400/45 bg-gradient-to-r from-[#0b1b18]/95 to-[#0c1526]/95 text-emerald-50 shadow-emerald-500/15',
    icon: <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />,
  },
  error: {
    border: 'border-rose-500/40 bg-[#1c0f16]/95 text-rose-100',
    icon: <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />,
  },
  info: {
    border: 'border-sky-500/35 bg-[#0d1522]/95 text-sky-100',
    icon: <Info className="h-4 w-4 shrink-0 text-sky-400" />,
  },
}

export default function ToastViewport({ toasts, onDismiss }) {
  return (
    <div className="pointer-events-none fixed top-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const style = STYLES[toast.type] || STYLES.info
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: -12, x: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 36, scale: 0.95 }}
              transition={{ duration: 0.24, ease: SMOOTH_EASE }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-xl ${style.border}`}
            >
              <div className="mt-0.5">{style.icon}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-tight">{toast.title}</p>
                {toast.description && (
                  <p className="mt-1 text-xs leading-relaxed text-slate-300/90">{toast.description}</p>
                )}
              </div>
              <motion.button
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9 }}
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </motion.button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
