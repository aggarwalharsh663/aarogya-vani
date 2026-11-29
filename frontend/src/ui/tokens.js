// Design tokens for Aarogya Vani — warm clinic-counter clay & paper tactile system
// High contrast (>= 4.5:1), >= 56px touch targets, Fraunces display + Devanagari & Tamil self-hosted fonts.

export const COLORS = {
  bgTable: '#F7F3EC',        // Softly textured linen counter surface
  bgCard: '#FFFEFA',         // Crisp warm paper-white card surface
  bgInset: '#F1EBE0',        // Recessed paper tray
  borderCard: '#DFD6C5',
  textPrimary: '#1C1917',    // Warm ink charcoal (> 14:1 on paper-white)
  textSecondary: '#57534E',  // Warm stone (> 6.5:1 on paper-white)
  primary: '#14533D',        // Deep clinic green (> 8.8:1 with white)
  primaryLip: '#0B3325',
  secondary: '#F1EBE0',
  secondaryLip: '#C7BBA6',
  marigold: '#D97706',       // Marigold warm highlight accent
  marigoldText: '#78350F',   // Contrast > 7.5:1 on marigold tint
  marigoldBg: '#FEF3C7',
  success: '#14533D',        // Deep clinic green for YES
  successLip: '#0B3325',
  danger: '#B83B24',         // Terracotta urgent (> 5.3:1 with white)
  dangerLip: '#7A2414',
  dangerBg: '#FFF3F0',
  warning: '#B45309',        // Deep marigold-amber (> 5.0:1 with white)
  warningLip: '#78350F',
  warningBg: '#FFFBEB',
  focusRing: '#D97706'
};

export const SPACING = {
  xs: '0.375rem',
  sm: '0.75rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem'
};

export const TYPE_SCALE = {
  displayFontFamily: "'Fraunces', 'Noto Sans Devanagari', 'Noto Sans Tamil', serif",
  fontFamily: "'Plus Jakarta Sans', 'Noto Sans Devanagari', 'Noto Sans Tamil', sans-serif",
  patientFontFamily: "'Noto Sans Devanagari', 'Noto Sans Tamil', 'Plus Jakarta Sans', sans-serif",
  xs: '0.875rem',
  sm: '1rem',
  md: '1.125rem',
  lg: '1.35rem',
  xl: '1.75rem',
  xxl: '2.25rem'
};

export const ELEVATION = {
  1: 'inset 0 1px 0 rgba(255,255,255,0.8), 0 2px 0 #DFD6C5, 0 4px 10px rgba(28, 25, 23, 0.05)',
  2: 'inset 0 2px 0 rgba(255,255,255,0.9), 0 5px 0 #D5CBB8, 0 10px 22px rgba(28, 25, 23, 0.08)',
  3: 'inset 0 2px 0 rgba(255,255,255,0.95), 0 7px 0 #C7BBA6, 0 14px 28px rgba(28, 25, 23, 0.11)'
};

export const MOTION = {
  fast: '120ms cubic-bezier(0.2, 0.8, 0.2, 1)',
  normal: '220ms cubic-bezier(0.2, 0.8, 0.2, 1)'
};
