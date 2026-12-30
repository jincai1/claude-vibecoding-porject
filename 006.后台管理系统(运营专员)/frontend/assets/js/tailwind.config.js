/* ============================================================
   Tailwind 主题配置（全站唯一一份，页面通过 <script src> 引入）
   颜色令牌来自 DESIGN.md，与 PRD 6.3 配色方案一致
   ============================================================ */

tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ---- 表面层级（暖白系） ----
        cream: '#FFF9F5', // 页面背景
        'pale-pink': '#FFF0F3', // 卡片背景
        surface: '#fbf9f8',
        'surface-lowest': '#ffffff',
        'surface-low': '#f5f3f3',
        'surface-container': '#efeded',
        'surface-container-high': '#eae8e7',
        'surface-container-highest': '#e4e2e2',
        // ---- 主色（玫瑰粉） ----
        primary: '#864e5a',
        'primary-container': '#ffb7c5',
        'on-primary-container': '#7b4551',
        'primary-fixed': '#ffd9df',
        'primary-fixed-dim': '#fbb3c1',
        // ---- 语义色：收入 / 支出 ----
        income: '#7DD3C0', // PRD：薄荷绿
        expense: '#FFA09B', // PRD：珊瑚红
        // ---- 强调与辅助 ----
        secondary: '#655781',
        'secondary-container': '#deccfd',
        lavender: '#C9B8E8', // PRD：薰衣草紫
        text: '#4A4A4A', // PRD：暖灰（文字主）
        'text-sub': '#8E8E8E', // PRD：浅灰（文字次）
        outline: '#837375',
        'outline-variant': '#d6c2c4',
        error: '#ba1a1a',
        'error-container': '#ffdad6',
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg: '0.5rem',
        xl: '0.75rem',
        xxl: '1.5rem',
        full: '9999px',
      },
      spacing: {
        unit: '4px',
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        xxl: '48px',
        gutter: '16px',
        margin: '20px',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Noto Sans SC', 'sans-serif'],
      },
      fontSize: {
        h1: ['32px', { lineHeight: '1.2', letterSpacing: '-0.02em', fontWeight: '700' }],
        h2: ['24px', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '600' }],
        h3: ['20px', { lineHeight: '1.4', fontWeight: '600' }],
        'price-display': ['28px', { lineHeight: '1.1', fontWeight: '700' }],
        body: ['16px', { lineHeight: '1.6', fontWeight: '400' }],
        'body-sm': ['14px', { lineHeight: '1.5', fontWeight: '400' }],
        label: ['12px', { lineHeight: '1.2', letterSpacing: '0.05em', fontWeight: '600' }],
      },
    },
  },
};
