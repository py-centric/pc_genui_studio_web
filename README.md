# PyCentric Generative UI Studio

**Zero-dependency Generative UI Studio** for embedding interactive financial calculators, quote generators, and charts on static WordPress sites hosted on cheap Afrihost cPanel (R49-R99/mo).

## Features

- **React 19 + Vite 6** static export - no Node.js server required
- **M3E Tri-Theme**: Light, Dark, High-Contrast AAA (WCAG 2.1)
- **Calm Mode**: Reduced motion, softer colors for accessibility
- **ZAR Cents Invariant**: All monetary values as 64-bit integer cents
- **Components**: KPI Cards, Loan Calculator, Quote Tables, Charts (Bar/Line/Pie)
- **WordPress Plugin**: `[pc_genui_studio]` shortcode for Gutenberg/Classic Editor
- **Offline Support**: Service Worker + IndexedDB caching
- **Streaming**: Progressive spec loading via ReadableStream
- **Zero Production Dependencies**: Only 3 dev dependencies (react, react-dom, vite)

## Quick Start

### Development

```bash
# Install dependencies
bun install

# Start dev server
bun run dev

# Run tests
bun test

# Build for production
bun run build
```

### WordPress Deployment

1. Build the SPA:
   ```bash
   bun run build
   ```

2. Copy `dist/` contents to `wordpress/pc-genui-studio/assets/`

3. Zip the `wordpress/pc-genui-studio` folder and upload to WordPress

4. Activate "PyCentric Generative UI Studio" plugin

5. Use the shortcode:
   ```markdown
   [pc_genui_studio theme="auto" spec_url="/wp-content/uploads/spec.json"]
   ```

### Afrihost cPanel Deployment

1. Run `bun run build`
2. Upload `dist/` contents to `public_html/` via cPanel File Manager or FTP
3. Configure `.htaccess` for SPA routing (see below)

## Configuration

### Shortcode Attributes

| Attribute | Values | Default | Description |
|-----------|--------|---------|-------------|
| `theme` | `light`, `dark`, `high-contrast`, `auto` | `auto` | Color theme |
| `spec_url` | URL | (settings) | Path to JSON spec file |
| `streaming` | `true`, `false` | `false` | Progressive loading |
| `offline` | `true`, `false` | `true` | Service Worker caching |
| `calm_mode` | `true`, `false` | `false` | Reduced motion |
| `spec` | JSON string | - | Inline spec (escaped) |

### Spec File Schema

```json
{
  "version": 1,
  "tokens": {
    "colors": { "--color-primary": "#1e3a5f" },
    "spacing": { "--spacing-md": "16px" },
    "radius": { "--radius-md": "8px" },
    "font": { "--font-sans": "system-ui, sans-serif" }
  },
  "components": [
    { "id": "calc1", "type": "calculator", "layout": "full", "title": "Loan Calculator", "schema": {...} },
    { "id": "quote1", "type": "quote-table", "layout": "full", "title": "Quote", "schema": {...} },
    { "id": "chart1", "type": "chart", "layout": "full", "title": "Revenue", "schema": {...} },
    { "id": "kpi1", "type": "kpi-card", "layout": "card", "title": "Revenue", "schema": {...} }
  ]
}
```

### Component Types

- **calculator**: Loan/financial calculator with ZAR cents precision
- **quote-table**: Professional quote generator with VAT calculation
- **chart**: Bar, line, or pie charts with custom data points
- **kpi-card**: Key metric cards with trend indicators

## Architecture

### Hexagonal Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Driver Ports (Primary)                   │
│  ┌─────────────────┐    ┌────────────────────────────────┐  │
│  │   SPA Entry     │    │   WP Block (Shortcode)         │  │
│  │ mount(root, cfg)│    │ registerBlockType()            │  │
│  └────────┬────────┘    └────────────────────────────────┘  │
└───────────│───────────────────────────────────────────────────┘
            │
┌───────────▼───────────────────────────────────────────────────┐
│                      Application Core                         │
│  ┌─────────────┐ ┌─────────────┐ ┌────────────────────────┐  │
│  │ M3E Engine  │ │ Theme Mgr   │ │ Component Registry     │  │
│  │ (React 19)  │ │ (Tri-Theme) │ │ (Calculator, Quote,    │  │
│  └─────────────┘ └─────────────┘ │  Chart, KPI)           │  │
│                                  └────────────────────────┘  │
└───────────│───────────────────────────────────────────────────┘
            │
┌───────────▼───────────────────────────────────────────────────┐
│                    Driven Ports (Secondary)                   │
│  ┌─────────────────┐ ┌─────────────────┐ ┌────────────────┐  │
│  │ Streaming Port  │ │ Persistence     │ │ AI Enhancement │  │
│  │ FetchStream     │ │ IndexedDB + SW  │ │ LocalAI (opt)  │  │
│  └─────────────────┘ └─────────────────┘ └────────────────┘  │
└───────────────────────────────────────────────────────────────┘
```

### Tech Stack

| Layer | Technology | Version | Runtime Dep? |
|-------|------------|---------|--------------|
| SPA Framework | React | 19 | No (static export) |
| Build Tool | Vite | 6 | No (dev only) |
| Styling | CSS Variables | Native | No |
| WordPress Block | PHP | 8.2+ | Yes (WP runtime) |
| Streaming | Fetch ReadableStream | Web Standard | Native |
| Offline | Service Worker + IndexedDB | Web Standard | Native |

## Theming

### M3E Tri-Theme System

The studio supports three themes with full WCAG 2.1 AAA contrast compliance:

1. **Light** - Clean, professional default
2. **Dark** - Low-light optimized
3. **High-Contrast** - Maximum accessibility (AAA)
4. **Auto** - Follows system preference (`prefers-color-scheme`)

### Calm Mode

Enables:
- Reduced motion (`prefers-reduced-motion`)
- Softer color palette
- Slower transitions (300ms → 500ms)
- Lower shadow intensity

Activate via shortcode: `[pc_genui_studio calm_mode="true"]`

## Monetary Invariants

**All monetary values use 64-bit integer ZAR cents** (`[INV-ZAR-CENTS]`):

```typescript
// Internal representation
interface QuoteRow {
  unitPriceCents: number;  // ZAR cents (int64)
  totalCents: number;      // ZAR cents (int64)
}

// Display formatting
formatZarCents(1234567)  // "R12,345.67"
toZarCents(12345.67)     // 1234567
fromZarCents(1234567)    // 12345.67
```

This eliminates floating-point errors in financial calculations.

## CLI Commands

```bash
# Development
bun run dev          # Start Vite dev server
bun test             # Run unit tests
bun run build        # Production build to dist/

# WordPress (via WP-CLI)
wp pc-genui-studio build           # Copy dist/ to plugin assets
wp pc-genui-studio validate_spec <file>  # Validate JSON spec

# Quality
bun run lint         # Build + PHP lint
task audit           # Check for em/en-dashes
task ci              # Full CI pipeline (lint + test + audit)
```

## File Structure

```
pc_genui_studio_web/
├── src/
│   ├── main.tsx           # SPA entry point
│   ├── App.tsx            # Main application
│   ├── schema.ts          # Types, schemas, ZAR utils
│   ├── schema.test.ts     # Unit tests
│   └── styles.css         # M3E Tri-Theme CSS
├── wordpress/
│   └── pc-genui-studio/
│       └── pc-genui-studio.php  # WordPress plugin
├── dist/                  # Production build (generated)
├── package.json
├── tsconfig.json
├── vite.config.ts
├── index.html
├── pc.toml
├── Taskfile.yml
├── LICENSE
└── README.md
```

## Deployment Checklist

- [ ] `bun install` completes without errors
- [ ] `bun test` passes (all tests green)
- [ ] `bun run build` produces `dist/` with `index.html`, `assets/index-[hash].js`, `assets/style-[hash].css`
- [ ] `php -l wordpress/pc-genui-studio/pc-genui-studio.php` passes
- [ ] No em-dashes or en-dashes in any source file
- [ ] All modules ≤ 350 lines
- [ ] ZAR cents used for all monetary values
- [ ] Shortcode works in WordPress post/page

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 15+
- Edge 90+
- Mobile Safari (iOS 15+)
- Chrome for Android

Requires: `ReadableStream`, `fetch`, `CSS Variables`, `IndexedDB`, `Service Worker`

## License

MIT License - Copyright (c) 2026 PyCentric (Pty) Ltd

WordPress plugin: GPL-2.0-or-later (required for WordPress repository)

## Support

- Documentation: https://pycentric.tech/docs/pc-genui-studio
- Issues: https://github.com/pycentric/pc_genui_studio_web/issues
- Email: support@pycentric.tech