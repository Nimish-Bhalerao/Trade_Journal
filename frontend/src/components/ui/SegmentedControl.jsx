import { motion } from 'framer-motion'
import { PILL_SPRING } from '../../constants/motionPresets'

export default function SegmentedControl({
  options,
  value,
  onChange,
  layoutId,
  size = 'md',
  fullWidth = false,
  ariaLabel,
  className = '',
}) {
  const paddingClass =
    size === 'sm'
      ? 'px-2.5 py-1 text-xs'
      : size === 'lg'
        ? 'px-3 py-2 text-xs sm:text-sm'
        : 'px-3.5 py-1.5 text-xs sm:text-sm'

  return (
    <div
      className={`inline-flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#0a1019] p-1 ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((opt) => {
        const active = opt.value === value
        const activeColor = opt.activeClass || 'text-blue-200'
        const pillBg = opt.pillClass || 'bg-blue-500/20 border border-blue-400/40 shadow-sm'

        return (
          <button
            key={String(opt.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`relative rounded-lg font-medium transition-colors duration-200 ${
              fullWidth ? 'flex-1' : ''
            } ${paddingClass} ${active ? activeColor : 'text-slate-400 hover:text-slate-200'}`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={PILL_SPRING}
                className={`absolute inset-0 rounded-lg ${pillBg}`}
              />
            )}
            <span
              className={`relative z-10 flex items-center gap-1.5 whitespace-nowrap ${
                fullWidth ? 'justify-center' : ''
              }`}
            >
              {opt.icon}
              {opt.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
