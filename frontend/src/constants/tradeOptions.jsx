import { CheckCircle2, Clock, Landmark, TrendingDown, TrendingUp, Zap } from 'lucide-react'

export const SEGMENT_OPTIONS = [
  {
    value: 'FNO',
    label: 'F&O',
    icon: <Zap className="h-3.5 w-3.5" />,
    activeClass: 'text-sky-200',
    pillClass: 'bg-blue-500/25 border border-blue-400/45 shadow-sm shadow-blue-500/15',
  },
  {
    value: 'EQUITY',
    label: 'Equity',
    icon: <Landmark className="h-3.5 w-3.5" />,
    activeClass: 'text-indigo-200',
    pillClass: 'bg-indigo-500/25 border border-indigo-400/45 shadow-sm shadow-indigo-500/15',
  },
]

export const POSITION_SIDE_OPTIONS = [
  {
    value: 'LONG',
    label: 'Long',
    icon: <TrendingUp className="h-3.5 w-3.5" />,
    activeClass: 'text-emerald-200',
    pillClass: 'bg-emerald-500/20 border border-emerald-400/45',
  },
  {
    value: 'SHORT',
    label: 'Short',
    icon: <TrendingDown className="h-3.5 w-3.5" />,
    activeClass: 'text-rose-200',
    pillClass: 'bg-rose-500/20 border border-rose-400/45',
  },
]

export const TRADE_STATUS_OPTIONS = [
  {
    value: 'CLOSED',
    label: 'Closed',
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    activeClass: 'text-blue-200',
    pillClass: 'bg-blue-500/25 border border-blue-400/45',
  },
  {
    value: 'OPEN',
    label: 'Open',
    icon: <Clock className="h-3.5 w-3.5" />,
    activeClass: 'text-sky-200',
    pillClass: 'bg-sky-500/20 border border-sky-400/40',
  },
]
