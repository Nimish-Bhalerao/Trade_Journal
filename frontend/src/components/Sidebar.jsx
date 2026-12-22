import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3,
  FileText,
  Home,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PieChart,
  Plus,
  PlusCircle,
  Settings,
  WifiOff,
  X,
} from 'lucide-react'
import { PILL_SPRING, SIDEBAR_TRANSITION, SMOOTH_EASE } from '../constants/motionPresets'

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: Home },
  { path: '#log-trade', label: 'Log Trade', icon: PlusCircle, isAction: true },
  { path: '/history', label: 'Trading History', icon: FileText },
  { path: '/analyze', label: 'Analytics', icon: BarChart3 },
  { path: '/reports', label: 'Reports', icon: PieChart },
  { path: '/settings', label: 'Settings', icon: Settings },
]

function CandlestickLogo({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <line x1="7" y1="3" x2="7" y2="21" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="4.5" y="7" width="5" height="9" rx="1.2" fill="#ef4444" />
      <line x1="17" y1="3" x2="17" y2="21" stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="14.5" y="5" width="5" height="10" rx="1.2" fill="#22c55e" />
    </svg>
  )
}

function SidebarBody({
  currentRoute,
  onNavigate,
  onOpenNewTrade,
  backendOnline,
  onRetryConnection,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse,
}) {
  return (
    <div
      className={`flex h-full flex-col justify-between bg-[#080d16] py-5 ${
        collapsed ? 'px-2.5' : 'px-3.5'
      }`}
    >
      <div className="space-y-6">
        {/* Brand + Desktop Retract Toggle */}
        <div
          className={`flex items-center ${
            collapsed ? 'flex-col gap-3' : 'justify-between gap-2 px-1.5'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onNavigate('/')
              onCloseMobile?.()
            }}
            className={`group flex items-center gap-3 text-left ${collapsed ? 'justify-center' : 'min-w-0'}`}
            title="Trade Journal for Nimish"
          >
            <motion.div
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.94 }}
              transition={{ duration: 0.2, ease: SMOOTH_EASE }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#101827] shadow-lg shadow-blue-950/50"
            >
              <CandlestickLogo className="h-5 w-5" />
            </motion.div>
            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  className="min-w-0"
                >
                  <div className="truncate font-display text-sm font-bold text-white transition-colors group-hover:text-blue-300">
                    Trade Journal
                  </div>
                  <div className="truncate text-[11px] font-medium text-blue-400">
                    for Nimish
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </button>

          {onToggleCollapse && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              transition={{ duration: 0.18, ease: SMOOTH_EASE }}
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Retract sidebar'}
              className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-1.5 text-slate-400 transition-colors duration-200 hover:border-blue-400/45 hover:bg-blue-500/10 hover:text-blue-300"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </motion.button>
          )}
        </div>

        {/* Nav Links */}
        <nav className="space-y-1.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = !item.isAction && currentRoute === item.path

            return (
              <motion.button
                key={item.label}
                type="button"
                whileHover={{ x: collapsed ? 0 : 3, scale: collapsed ? 1.04 : 1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                onClick={() => {
                  if (item.isAction) {
                    onOpenNewTrade()
                  } else {
                    onNavigate(item.path)
                  }
                  onCloseMobile?.()
                }}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                className={`group relative flex w-full items-center rounded-xl py-2.5 text-xs font-medium transition-colors duration-200 sm:text-sm ${
                  collapsed ? 'justify-center px-2' : 'gap-3 px-3 text-left'
                } ${
                  active
                    ? 'text-white'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={PILL_SPRING}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] shadow-lg shadow-blue-600/30"
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 shrink-0 transition-colors duration-200 ${
                    active ? 'text-white' : 'text-slate-400 group-hover:text-blue-300'
                  }`}
                />
                <AnimatePresence initial={false}>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -4 }}
                      transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                      className="relative z-10 truncate"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>

                {collapsed && (
                  <span className="pointer-events-none absolute left-full z-50 ml-3 translate-x-[-4px] whitespace-nowrap rounded-lg border border-white/10 bg-[#0f1726] px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-xl transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100">
                    {item.label}
                  </span>
                )}
              </motion.button>
            )
          })}
        </nav>
      </div>

      {/* Bottom Profile + Backend Status */}
      <div className="space-y-2.5 border-t border-white/[0.06] pt-4">
        {!backendOnline && !collapsed && (
          <button
            type="button"
            onClick={onRetryConnection}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/25"
          >
            <WifiOff className="h-3.5 w-3.5" />
            <span>Offline · Retry</span>
          </button>
        )}

        <div
          className={`flex items-center rounded-xl py-1.5 ${
            collapsed ? 'justify-center px-0' : 'gap-3 px-2'
          }`}
          title={collapsed ? 'Nimish Bhalerao' : undefined}
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#152033] font-display text-xs font-bold text-white shadow-md">
            NB
            <span
              className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#080d16] ${
                backendOnline ? 'bg-emerald-400' : 'bg-rose-500'
              }`}
            />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-white">Nimish Bhalerao</div>
              <div className="text-[11px] text-slate-400">
                {backendOnline ? 'Active' : 'API Offline'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Sidebar(props) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { collapsed, onToggleCollapse, ...rest } = props

  return (
    <>
      {/* Desktop Retractable Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 236 }}
        transition={SIDEBAR_TRANSITION}
        className="hidden shrink-0 border-r border-white/[0.06] lg:block"
      >
        <div className="sticky top-0 h-screen">
          <SidebarBody {...rest} collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
        </div>
      </motion.aside>

      {/* Mobile Top Header */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] bg-[#080d16]/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => props.onNavigate('/')}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#101827]">
            <CandlestickLogo className="h-4 w-4" />
          </div>
          <span className="font-display text-sm font-bold text-white">
            Trade Journal for Nimish
          </span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={props.onOpenNewTrade}
            className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-3 py-1.5 text-xs font-bold text-white shadow-md shadow-blue-600/25"
          >
            <Plus className="h-3.5 w-3.5" />
            Log
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg border border-white/10 p-1.5 text-slate-300"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: SMOOTH_EASE }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={SIDEBAR_TRANSITION}
              className="relative z-10 h-full w-64 border-r border-white/10"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-3 z-20 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarBody {...rest} onCloseMobile={() => setMobileOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
