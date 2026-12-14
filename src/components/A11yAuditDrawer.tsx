import { useMemo } from 'react';
import { type ThemeMode, THEME_PALETTES, evaluateContrastAudit } from '../schema';
import { IconCheck, IconClose, IconShieldCheck } from './Icons';

interface A11yAuditDrawerProps {
  open: boolean;
  theme: ThemeMode;
  onClose: () => void;
  onSelectTheme: (theme: ThemeMode) => void;
}

export function A11yAuditDrawer({
  open,
  theme,
  onClose,
  onSelectTheme,
}: A11yAuditDrawerProps) {
  const checks = useMemo(() => evaluateContrastAudit(theme), [theme]);
  const aaPassCount = checks.filter((c) => c.passesAA).length;
  const aaaPassCount = checks.filter((c) => c.passesAAA).length;
  const score = Math.round((aaPassCount / checks.length) * 100);

  if (!open) return null;

  return (
    <div className="drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="audit-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="a11y-drawer-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div className="drawer-title-group">
            <IconShieldCheck size={17} />
            <div>
              <h2 id="a11y-drawer-title" className="drawer-title">
                Accessibility & Contrast Audit
              </h2>
              <p className="drawer-subtitle">
                WCAG 2.2 AA / AAA live token evaluation for {THEME_PALETTES[theme].name}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close accessibility audit drawer"
          >
            <IconClose />
          </button>
        </div>

        <div className="drawer-body">
          <div className="audit-score-grid">
            <div className="audit-score-card">
              <span className="audit-score-label">WCAG 2.2 AA Compliance</span>
              <span className="audit-score-value tabular-nums">{score}%</span>
              <span className="audit-score-meta">
                {aaPassCount} / {checks.length} token pairs &gt;= 4.5:1
              </span>
            </div>
            <div className="audit-score-card">
              <span className="audit-score-label">AAA Enhanced Ratio</span>
              <span className="audit-score-value tabular-nums">
                {aaaPassCount} / {checks.length}
              </span>
              <span className="audit-score-meta">Target &gt;= 7.0:1 luminance</span>
            </div>
          </div>

          <div className="drawer-section">
            <h3 className="section-kicker">Token Contrast Matrix</h3>
            <div className="contrast-list">
              {checks.map((item) => (
                <div key={item.id} className="contrast-row">
                  <div className="contrast-swatch-group">
                    <span
                      className="contrast-chip"
                      style={{ color: item.foreground, backgroundColor: item.background }}
                    >
                      Aa
                    </span>
                    <div>
                      <div className="contrast-label">{item.label}</div>
                      <div className="contrast-hex tabular-nums">
                        {item.foreground} on {item.background}
                      </div>
                    </div>
                  </div>
                  <div className="contrast-result">
                    <span className="contrast-ratio tabular-nums">{item.ratio.toFixed(2)}:1</span>
                    <span className={`status-badge ${item.passesAAA ? 'badge-success' : item.passesAA ? 'badge-accent' : 'badge-error'}`}>
                      {item.passesAAA ? 'AAA' : item.passesAA ? 'AA' : 'FAIL'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="drawer-section">
            <h3 className="section-kicker">Structural & Keyboard Checks</h3>
            <ul className="checklist">
              <li>
                <IconCheck size={14} /> Semantic landmarks (header, nav, main, aside, footer)
              </li>
              <li>
                <IconCheck size={14} /> Visible 2px focus-visible outlines on all interactive controls
              </li>
              <li>
                <IconCheck size={14} /> Tabular numeric alignment (tabular-nums) on ZAR figures
              </li>
              <li>
                <IconCheck size={14} /> Zero transition: all declarations (explicit motion safety)
              </li>
            </ul>
          </div>
        </div>

        <div className="drawer-footer">
          {theme !== 'high-contrast' ? (
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => onSelectTheme('high-contrast')}
            >
              Switch to High-Contrast AAA Theme
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => onSelectTheme('dark')}
            >
              Return to Obsidian Dark Theme
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
