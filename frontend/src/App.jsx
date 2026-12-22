import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { symbolsApi, tradesApi } from './api/client'
import Sidebar from './components/Sidebar'
import HomePage from './pages/HomePage'
import AnalyzePage from './pages/AnalyzePage'
import HistoryPage from './pages/HistoryPage'
import ReportsPage from './pages/ReportsPage'
import SettingsPage from './pages/SettingsPage'
import TradeFormDrawer from './components/TradeFormDrawer'
import CloseTradeModal from './components/CloseTradeModal'
import TradeDetailModal from './components/TradeDetailModal'
import DeleteConfirmModal from './components/DeleteConfirmModal'
import ToastViewport from './components/ui/ToastViewport'
import { formatINR, todayDateValue } from './utils/tradeUtils'

const VALID_ROUTES = new Set(['/', '/history', '/analyze', '/reports', '/settings'])

function normalizeRoute(pathname) {
  return VALID_ROUTES.has(pathname) ? pathname : '/'
}

export default function App() {
  const [route, setRoute] = useState(() => normalizeRoute(window.location.pathname))
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true)
  const [selectedDate, setSelectedDate] = useState(() => todayDateValue())
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [backendOnline, setBackendOnline] = useState(true)
  const [syncingSymbols, setSyncingSymbols] = useState(false)
  const [strictNseValidation, setStrictNseValidation] = useState(false)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingTrade, setEditingTrade] = useState(null)
  const [closingTrade, setClosingTrade] = useState(null)
  const [detailTrade, setDetailTrade] = useState(null)
  const [deletingTrade, setDeletingTrade] = useState(null)

  const [toasts, setToasts] = useState([])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback(
    (toast) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-3), { id, ...toast }])
      setTimeout(() => dismissToast(id), 4500)
    },
    [dismissToast],
  )

  const navigate = useCallback((nextPath) => {
    const target = normalizeRoute(nextPath)
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target)
    }
    setRoute(target)
  }, [])

  useEffect(() => {
    function onPopState() {
      setRoute(normalizeRoute(window.location.pathname))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const loadAllTrades = useCallback(async () => {
    setLoading(true)
    try {
      const allTrades = await tradesApi.listAll({ sort_by: 'trade_date', sort_dir: 'desc' })
      setTrades(allTrades)
      setBackendOnline(true)
    } catch (err) {
      if (err.isNetwork) {
        setBackendOnline(false)
      } else {
        pushToast({
          type: 'error',
          title: 'Failed to load trades',
          description: err.message,
        })
      }
    } finally {
      setLoading(false)
    }
  }, [pushToast])

  useEffect(() => {
    let active = true
    tradesApi
      .listAll({ sort_by: 'trade_date', sort_dir: 'desc' })
      .then((allTrades) => {
        if (!active) return
        setTrades(allTrades)
        setBackendOnline(true)
        setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        if (err.isNetwork) {
          setBackendOnline(false)
        } else {
          pushToast({
            type: 'error',
            title: 'Failed to load trades',
            description: err.message,
          })
        }
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [pushToast])

  useEffect(() => {
    function onKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase()
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select'

      if (e.key === 'Escape') {
        setDrawerOpen(false)
        setClosingTrade(null)
        setDetailTrade(null)
        setDeletingTrade(null)
        return
      }

      if ((e.key === 'n' || e.key === 'N') && !typing && !drawerOpen && !closingTrade && !detailTrade) {
        e.preventDefault()
        setEditingTrade(null)
        setDrawerOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen, closingTrade, detailTrade])

  function openNewTrade() {
    setEditingTrade(null)
    setDrawerOpen(true)
  }

  async function handleSyncSymbols() {
    setSyncingSymbols(true)
    try {
      const stats = await symbolsApi.refresh()
      setBackendOnline(true)
      pushToast({
        type: 'success',
        title: 'NSE Master Synced',
        description: `${stats.equity_symbols_count} Equity & ${stats.fno_symbols_count} F&O symbols ready.`,
      })
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'NSE Sync Failed',
        description: err.message,
      })
    } finally {
      setSyncingSymbols(false)
    }
  }

  async function handleSaveTrade(payload, validateSymbol, tradeId) {
    const shouldValidate = validateSymbol || strictNseValidation
    if (tradeId) {
      const updated = await tradesApi.update(tradeId, payload, shouldValidate)
      pushToast({
        type: 'success',
        title: `Updated ${updated.symbol}`,
        description: `Status: ${updated.status}`,
      })
    } else {
      const created = await tradesApi.create(payload, shouldValidate)
      pushToast({
        type: created.status === 'CLOSED' && Number(created.net_pnl) > 0 ? 'celebrate' : 'success',
        title: `Saved ${created.symbol} (${created.position_side})`,
        description:
          created.status === 'CLOSED'
            ? `Net P&L: ${formatINR(created.net_pnl, { signed: true })}`
            : `Open position @ ₹${created.entry_price}`,
      })
    }
    await loadAllTrades()
  }

  async function handleConfirmClose(tradeId, payload) {
    const closed = await tradesApi.close(tradeId, payload)
    const isWin = Number(closed.net_pnl) > 0
    pushToast({
      type: isWin ? 'celebrate' : 'info',
      title: isWin ? `Nice trade! Closed ${closed.symbol}` : `Closed ${closed.symbol}`,
      description: `Net P&L: ${formatINR(closed.net_pnl, { signed: true })} (${closed.return_percent}%)`,
    })
    await loadAllTrades()
    return closed
  }

  async function handleConfirmDelete(trade) {
    try {
      await tradesApi.remove(trade.trade_id)
      pushToast({
        type: 'info',
        title: `Deleted ${trade.symbol}`,
      })
      await loadAllTrades()
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to delete trade',
        description: err.message,
      })
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col bg-[#070a10] text-slate-100 lg:flex-row">
        {/* Ambient Glows */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-blue-600/8 blur-[140px]" />
          <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-sky-500/6 blur-[150px]" />
        </div>

        <Sidebar
          currentRoute={route}
          onNavigate={navigate}
          onOpenNewTrade={openNewTrade}
          backendOnline={backendOnline}
          onRetryConnection={loadAllTrades}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        />

        <main className="relative z-10 min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <AnimatePresence mode="wait">
              {route === '/analyze' ? (
                <AnalyzePage
                  key="analyze"
                  trades={trades}
                  syncingSymbols={syncingSymbols}
                  onSyncSymbols={handleSyncSymbols}
                  onBackHome={() => navigate('/')}
                  onViewTrade={(trade) => setDetailTrade(trade)}
                  onCloseTrade={(trade) => setClosingTrade(trade)}
                  onEditTrade={(trade) => {
                    setEditingTrade(trade)
                    setDrawerOpen(true)
                  }}
                  onDeleteTrade={(trade) => setDeletingTrade(trade)}
                />
              ) : route === '/history' ? (
                <HistoryPage
                  key="history"
                  trades={trades}
                  onOpenNewTrade={openNewTrade}
                  onViewTrade={(trade) => setDetailTrade(trade)}
                  onCloseTrade={(trade) => setClosingTrade(trade)}
                  onEditTrade={(trade) => {
                    setEditingTrade(trade)
                    setDrawerOpen(true)
                  }}
                  onDeleteTrade={(trade) => setDeletingTrade(trade)}
                />
              ) : route === '/reports' ? (
                <ReportsPage key="reports" trades={trades} />
              ) : route === '/settings' ? (
                <SettingsPage
                  key="settings"
                  backendOnline={backendOnline}
                  syncingSymbols={syncingSymbols}
                  strictNseValidation={strictNseValidation}
                  onToggleStrictValidation={setStrictNseValidation}
                  onSyncSymbols={handleSyncSymbols}
                  onRetryConnection={loadAllTrades}
                />
              ) : (
                <HomePage
                  key="home"
                  trades={trades}
                  loading={loading}
                  selectedDate={selectedDate}
                  onChangeDate={setSelectedDate}
                  onSaveQuickTrade={(payload, validate) => handleSaveTrade(payload, validate, null)}
                  onNavigateAnalyze={() => navigate('/analyze')}
                  onNavigateHistory={() => navigate('/history')}
                  onViewTrade={(trade) => setDetailTrade(trade)}
                  onCloseTrade={(trade) => setClosingTrade(trade)}
                />
              )}
            </AnimatePresence>
          </div>
        </main>

        <TradeFormDrawer
          open={drawerOpen}
          editingTrade={editingTrade}
          onClose={() => {
            setDrawerOpen(false)
            setEditingTrade(null)
          }}
          onSubmit={handleSaveTrade}
        />

        <CloseTradeModal
          trade={closingTrade}
          onClose={() => setClosingTrade(null)}
          onConfirmClose={handleConfirmClose}
        />

        <TradeDetailModal
          trade={detailTrade}
          onClose={() => setDetailTrade(null)}
          onEdit={(trade) => {
            setEditingTrade(trade)
            setDrawerOpen(true)
          }}
          onCloseTrade={(trade) => setClosingTrade(trade)}
        />

        <DeleteConfirmModal
          trade={deletingTrade}
          onCancel={() => setDeletingTrade(null)}
          onConfirm={handleConfirmDelete}
        />

        <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  )
}
