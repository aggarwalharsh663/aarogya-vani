// Design tokens for Aarogya Vani — warm, grounded, tactile 3D surface system
// High contrast (>= 4.5:1), >= 56px touch targets, Devanagari & Tamil offline font pairing.

export const COLORS = {
  bgTable: '#F7F3EC',        // Warm linen table surface
  bgCard: '#FFFDF9',         // Warm ivory card
  bgInset: '#EFE9DE',        // Recessed transcript / inset tray
  borderCard: '#DDD5C7',
  textPrimary: '#1C1917',    // Warm charcoal (contrast > 13:1 on ivory)
  textSecondary: '#57534E',  // Warm stone (contrast > 6.3:1 on ivory)
  primary: '#0F6E6E',        // Deep clinic teal (contrast > 5.8:1 with white)
  primaryLip: '#094A4A',
  secondary: '#EFE9DE',
  secondaryLip: '#C9BFAE',
  success: '#1E6B43',        // Deep forest green (contrast > 6.5:1 with white)
  successLip: '#12472B',
  danger: '#B91C1C',         // Deep crimson (contrast > 6.4:1 with white)
  dangerLip: '#7F1D1D',
  dangerBg: '#FEF2F2',
  warning: '#B45309',        // Deep amber (contrast > 5.0:1 with white)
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
  fontFamily: "'Plus Jakarta Sans', 'Noto Sans Devanagari', 'Noto Sans Tamil', sans-serif",
  xs: '0.875rem',
  sm: '1rem',
  md: '1.125rem',
  lg: '1.35rem',
  xl: '1.75rem',
  xxl: '2.25rem'
};

export const ELEVATION = {
  1: '0 2px 0 #DDD5C7, 0 4px 10px rgba(28, 25, 23, 0.06)',
  2: '0 4px 0 #D5CCBC, 0 8px 18px rgba(28, 25, 23, 0.09)',
  3: '0 6px 0 #C8BDA9, 0 12px 24px rgba(28, 25, 23, 0.12)'
};

export const MOTION = {
  fast: '120ms cubic-bezier(0.2, 0.8, 0.2, 1)',
  normal: '220ms cubic-bezier(0.2, 0.8, 0.2, 1)'
};
