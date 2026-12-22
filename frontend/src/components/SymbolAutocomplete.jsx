import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, Search, Sparkles } from 'lucide-react'
import { symbolsApi } from '../api/client'

export default function SymbolAutocomplete({
  value,
  segment,
  onChange,
  onSelectSymbol,
  error,
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])
  const [activeIndex, setActiveIndex] = useState(-1)
  const [lookupError, setLookupError] = useState('')
  const containerRef = useRef(null)

  useEffect(() => {
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  useEffect(() => {
    if (!open) return undefined

    let cancelled = false
    const timer = setTimeout(async () => {
      setLoading(true)
      setLookupError('')
      try {
        const items = await symbolsApi.search(value.trim(), segment || '', 12)
        if (!cancelled) {
          setResults(items || [])
          setActiveIndex(items?.length ? 0 : -1)
        }
      } catch (err) {
        if (!cancelled) {
          setResults([])
          setLookupError(err.message || 'NSE symbol lookup unavailable')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 200)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [value, segment, open])

  function handleSelect(item) {
    onSelectSymbol(item)
    setOpen(false)
  }

  function handleKeyDown(e) {
    if (!open || results.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault()
      handleSelect(results[activeIndex])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-blue-400/80" />
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value.toUpperCase())
            setOpen(true)
          }}
          onKeyDown={handleKeyDown}
          placeholder={segment === 'FNO' ? 'NIFTY, BANKNIFTY...' : 'RELIANCE, TCS...'}
          className={`w-full rounded-xl border bg-[#0a1019] py-3 pr-8 pl-9 font-mono text-sm uppercase text-white transition-all duration-200 placeholder:normal-case placeholder:font-sans placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
            error
              ? 'border-rose-500/60 focus:ring-rose-500/20'
              : 'border-white/10 focus:border-blue-500/70 focus:ring-blue-500/20'
          }`}
        />
        {loading && (
          <Loader2 className="absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-blue-400" />
        )}
      </div>

      <AnimatePresence>
        {open && (results.length > 0 || lookupError || (!loading && value.trim().length > 0)) && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute z-40 mt-1.5 max-h-64 w-full min-w-[240px] overflow-y-auto rounded-xl border border-white/15 bg-[#0e1625]/98 p-1.5 shadow-2xl backdrop-blur-xl"
          >
            {lookupError ? (
              <div className="px-3 py-2 text-xs text-amber-300">{lookupError}</div>
            ) : results.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-400">
                No exact NSE master match — you can still type an F&amp;O contract symbol like{' '}
                <code className="text-cyan-300">NIFTY26DEC24500CE</code>.
              </div>
            ) : (
              results.map((item, idx) => {
                const isActive = idx === activeIndex
                return (
                  <button
                    key={`${item.segment}-${item.symbol}`}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(item)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-150 ${
                      isActive ? 'bg-blue-500/15 text-white' : 'text-slate-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white">{item.symbol}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            item.segment === 'FNO'
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'bg-indigo-500/20 text-indigo-300'
                          }`}
                        >
                          {item.segment}
                        </span>
                        {item.market_lot && item.market_lot > 1 && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                            <Sparkles className="h-2.5 w-2.5" />
                            Lot {item.market_lot}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">{item.name}</p>
                    </div>
                    {item.isin && (
                      <span className="hidden font-mono text-[10px] text-slate-500 sm:inline">
                        {item.isin}
                      </span>
                    )}
                  </button>
                )
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
