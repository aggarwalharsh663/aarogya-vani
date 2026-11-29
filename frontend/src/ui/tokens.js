// Sticker & Keycap Design Tokens — Painted Government Clinic Palette
// Thick 3px near-black ink outlines, hard 6px offset shadows (zero blur), uniform 12px radius,
// mint-green wall background (#C9E8D8), white paper surfaces, turmeric yellow primary key, terracotta urgent, teal accent.

export const RADIUS = '12px';

export const COLORS = {
  bgTable: '#C9E8D8',        // Painted mint-green clinic wall
  wallPattern: '#B4DEC7',    // Slightly darker mint for decorative wall glyphs (>= 900px)
  bgCard: '#FFFFFF',         // Crisp white paper slip
  bgInset: '#EDF7F1',        // Soft mint paper tray
  ink: '#13221C',            // Near-black ink for 3px borders & hard shadows
  borderCard: '#13221C',
  textPrimary: '#13221C',    // 15.8:1 on white, 12.1:1 on mint, 11.1:1 on turmeric
  textSecondary: '#2C4238',  // 10.5:1 on white, 8.1:1 on mint
  primary: '#F4C430',        // Turmeric yellow primary key (ink text 11.1:1)
  primaryText: '#13221C',
  primaryLip: '#13221C',
  teal: '#0D6E6E',           // Accent teal for YES key & focus ring (white text 5.9:1)
  micTeal: '#149A95',        // Brighter clinic teal for hero 3D/CSS mic body
  micHighlight: '#9DF4EF',   // Hard sticker highlight stripe on mic head
  secondary: '#FFFFFF',
  secondaryLip: '#13221C',
  success: '#0D6E6E',        // Teal accent for YES
  successLip: '#13221C',
  danger: '#BA381D',         // Terracotta for URGENT & NO (white text 5.5:1)
  dangerLip: '#13221C',
  dangerBg: '#FCEBE7',
  warning: '#F4C430',        // Turmeric warning fill with dark ink
  warningLip: '#13221C',
  warningBg: '#FFF8DB',
  marigold: '#F4C430',
  marigoldBg: '#FFF8DB',
  marigoldText: '#13221C',
  focusRing: '#0D6E6E'
};

export const SPACING = {
  xs: '0.375rem',
  sm: '0.75rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem'
};

export const TYPE_SCALE = {
  displayFontFamily: "'Noto Sans Devanagari', 'Noto Sans Tamil', 'Plus Jakarta Sans', sans-serif",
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
  1: '4px 4px 0 #13221C',
  2: '6px 6px 0 #13221C',
  3: '6px 6px 0 #13221C'
};

export const MOTION = {
  fast: '90ms linear',
  normal: '150ms ease'
};
