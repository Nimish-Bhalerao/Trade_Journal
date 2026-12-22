export const SMOOTH_EASE = [0.22, 1, 0.36, 1]

export const PAGE_TRANSITION = {
  duration: 0.28,
  ease: SMOOTH_EASE,
}

export const SIDEBAR_TRANSITION = {
  duration: 0.3,
  ease: SMOOTH_EASE,
}

export const PILL_SPRING = {
  type: 'spring',
  stiffness: 320,
  damping: 32,
  mass: 0.8,
}

export const PANEL_SPRING = {
  type: 'spring',
  stiffness: 280,
  damping: 30,
  mass: 0.9,
}

export const CARD_HOVER = {
  y: -3,
  transition: { duration: 0.22, ease: SMOOTH_EASE },
}

export const BUTTON_HOVER = {
  scale: 1.018,
  y: -1,
  transition: { duration: 0.18, ease: SMOOTH_EASE },
}

export const BUTTON_TAP = {
  scale: 0.975,
  transition: { duration: 0.1, ease: SMOOTH_EASE },
}
