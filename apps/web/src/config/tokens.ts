/**
 * Centralized Design Tokens for Collaborators Enterprise SaaS
 * Based on an 8px spacing grid and crisp, restrained enterprise visual hierarchy.
 */

export const tokens = {
  // Brand & Accent Colors (Accessible blues)
  colors: {
    brand: {
      50: '#f0f7ff',
      100: '#e0effe',
      200: '#b9ddfd',
      300: '#7cc2fb',
      400: '#36a3f7',
      500: '#0c87eb',
      600: '#234d39', // Primary interactive accent
      700: '#0355a2',
      800: '#074885',
      900: '#0c3d6e',
      950: '#082749',
    },
    // Surface & Neutrals (Clean Slate palette)
    surface: {
      canvas: '#f8fafc',    // slate-50 (Page background)
      card: '#ffffff',      // Pure white card surface
      subtle: '#f1f5f9',    // slate-100 (Secondary blocks, hovers)
      muted: '#e2e8f0',     // slate-200 (Dividers, borders)
    },
    border: {
      default: '#e2e8f0',   // slate-200
      strong: '#cbd5e1',    // slate-300
      focus: '#234d39',     // brand-600
    },
    text: {
      primary: '#0f172a',   // slate-900 (High contrast headlines, primary content)
      secondary: '#475569', // slate-600 (Body, labels, navigation items)
      muted: '#64748b',     // slate-500 (Subtext, timestamps, placeholders)
      disabled: '#94a3b8',  // slate-400 (Disabled states)
    },
    status: {
      success: {
        bg: '#ecfdf5',      // emerald-50
        border: '#a7f3d0',  // emerald-200
        text: '#047857',    // emerald-700
      },
      warning: {
        bg: '#fffbeb',      // amber-50
        border: '#fde68a',  // amber-200
        text: '#b45309',    // amber-700
      },
      danger: {
        bg: '#fff1f2',      // rose-50
        border: '#fecdd3',  // rose-200
        text: '#be123c',    // rose-700
      },
      info: {
        bg: '#eef1eb',      // sky-50
        border: '#dbe3dc',  // sky-200
        text: '#0369a1',    // sky-700
      },
    },
  },

  // 8px-based Spacing Scale Constants
  spacing: {
    1: '0.25rem',  // 4px
    2: '0.5rem',   // 8px
    3: '0.75rem',  // 12px
    4: '1rem',      // 16px
    5: '1.25rem',  // 20px
    6: '1.5rem',    // 24px
    8: '2rem',      // 32px
    10: '2.5rem',  // 40px
    12: '3rem',    // 48px
    16: '4rem',    // 64px
  },

  // Layout Dimensions
  layout: {
    sidebarWidth: '16rem',        // 256px
    sidebarCollapsedWidth: '4.5rem', // 72px
    headerHeight: '3.5rem',       // 56px (Compact, professional enterprise height)
    maxContentWidth: '80rem',     // 1280px (max-w-7xl)
  },

  // Consistent Component Heights
  heights: {
    buttonSm: '2rem',       // 32px (h-8)
    buttonMd: '2.25rem',    // 36px (h-9)
    buttonLg: '2.5rem',     // 40px (h-10)
    inputSm: '2rem',        // 32px
    inputMd: '2.25rem',     // 36px
    tableRow: '3.25rem',    // 52px (Comfortable data density)
    tableHeader: '2.25rem', // 36px
  },

  // Restrained Shadows (Clean, non-blurry)
  shadows: {
    subtle: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    card: '0 1px 3px 0 rgb(0 0 0 / 0.05), 0 1px 2px -1px rgb(0 0 0 / 0.05)',
    dropdown: '0 4px 6px -1px rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.06)',
    modal: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  },

  // Border Radius (Crisp, not overly rounded)
  radii: {
    sm: '0.25rem', // 4px
    md: '0.375rem', // 6px
    lg: '0.5rem',   // 8px
    xl: '0.75rem',  // 12px
    full: '9999px',
  },
} as const;

