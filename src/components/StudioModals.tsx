import { useState, useMemo } from 'react';
import {
  type CalculatorInput,
  type M3EConfig,
  type PresetConfig,
  type QuoteRow,
  type ThemeMode,
  generateHtmlExport,
  generateReactExport,
  generateTokensExport,
  generateWPShortcode,
} from '../schema';
import { IconClose, IconCopy, IconDownload } from './Icons';

export function ExportModal({
  open,
  preset,
  config,
  calculatorInput,
  quoteRows,
  onClose,
  onNotify,
}: {
  open: boolean;
  preset: PresetConfig;
  config: M3EConfig;
  calculatorInput: CalculatorInput;
  quoteRows: QuoteRow[];
  onClose: () => void;
  onNotify: (msg: string) => void;
}) {
  const [format, setFormat] = useState<'react' | 'html' | 'tokens' | 'wordpress'>('react');

  const content = useMemo(() => {
    if (format === 'react') {
      return generateReactExport(preset, calculatorInput, quoteRows, config.theme);
    }
    if (format === 'html') {
      return generateHtmlExport(preset, calculatorInput, quoteRows, config.theme);
    }
    if (format === 'tokens') {
      return generateTokensExport(config.theme, config);
    }
    return generateWPShortcode(preset.id, {
      theme: config.theme,
      principal: Math.round(calculatorInput.principalCents / 100),
      rate: (calculatorInput.rateBps / 100).toFixed(2),
      term: calculatorInput.termMonths,
      offline: config.offline,
    }).shortcode;
  }, [format, preset, calculatorInput, quoteRows, config]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      onNotify(`Copied ${format.toUpperCase()} export to clipboard.`);
    } catch {
      onNotify(`Prepared ${format.toUpperCase()} export output.`);
    }
  };

  const handleDownload = () => {
    const ext = format === 'react' ? 'tsx' : format === 'html' ? 'html' : format === 'tokens' ? 'json' : 'txt';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pc-genui-${preset.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded pc-genui-${preset.id}.${ext}`);
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="studio-modal modal-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="export-modal-title" className="modal-title">
              Export Artifact Bundle
            </h2>
            <p className="modal-subtitle">
              Production-ready output for {preset.name}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close export modal">
            <IconClose />
          </button>
        </div>

        <div className="modal-body">
          <div className="segmented-control export-tabs" role="tablist" aria-label="Export formats">
            {(
              [
                ['react', 'React (TSX)'],
                ['html', 'HTML (Static)'],
                ['tokens', 'JSON Tokens'],
                ['wordpress', 'WP Shortcode'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={format === key}
                className={`seg-btn ${format === key ? 'active' : ''}`}
                onClick={() => setFormat(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <pre className="export-code-block" aria-label="Exported code preview">
            {content}
          </pre>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={handleDownload}>
            <IconDownload /> Download File
          </button>
          <button type="button" className="btn btn-primary" onClick={handleCopy}>
            <IconCopy /> Copy to Clipboard
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({
  open,
  config,
  onConfigChange,
  onResetWorkspace,
  onClose,
}: {
  open: boolean;
  config: M3EConfig;
  onConfigChange: (next: M3EConfig) => void;
  onResetWorkspace: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="studio-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="settings-modal-title" className="modal-title">
              Studio Settings
            </h2>
            <p className="modal-subtitle">
              Runtime configuration, persistence, and rendering invariants
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings modal">
            <IconClose />
          </button>
        </div>

        <div className="modal-body settings-stack">
          <div className="setting-row">
            <div>
              <label htmlFor="settings-theme" className="field-label">
                Color Theme System
              </label>
              <p className="muted-note">Enterprise contrast tokens across studio shell and canvas.</p>
            </div>
            <select
              id="settings-theme"
              className="studio-select"
              value={config.theme}
              onChange={(e) => onConfigChange({ ...config, theme: e.target.value as ThemeMode })}
            >
              <option value="dark">Obsidian Dark</option>
              <option value="light">Daylight Ivory</option>
              <option value="high-contrast">High-Contrast AAA</option>
            </select>
          </div>

          <div className="setting-row">
            <div>
              <label htmlFor="settings-spec-url" className="field-label">
                Remote M3E Spec URL
              </label>
              <p className="muted-note">Optional WordPress uploads JSON spec endpoint.</p>
            </div>
            <input
              id="settings-spec-url"
              type="url"
              className="studio-input"
              placeholder="/wp-content/uploads/genui-spec.json"
              value={config.specUrl}
              onChange={(e) => onConfigChange({ ...config, specUrl: e.target.value })}
            />
          </div>

          <label className="toggle-row">
            <div>
              <span className="field-label">Progressive Stream Preview</span>
              <p className="muted-note">Simulate chunked schema hydration during prompt mutations.</p>
            </div>
            <input
              type="checkbox"
              checked={config.streaming}
              onChange={(e) => onConfigChange({ ...config, streaming: e.target.checked })}
            />
          </label>

          <label className="toggle-row">
            <div>
              <span className="field-label">Offline Cache Mode (Afrihost Static)</span>
              <p className="muted-note">Keep workspace state resilient without external network calls.</p>
            </div>
            <input
              type="checkbox"
              checked={config.offline}
              onChange={(e) => onConfigChange({ ...config, offline: e.target.checked })}
            />
          </label>

          <label className="toggle-row">
            <div>
              <span className="field-label">Auto-Save Session State</span>
              <p className="muted-note">Persist workspace tokens and presets in local browser storage.</p>
            </div>
            <input
              type="checkbox"
              checked={config.autoSave}
              onChange={(e) => onConfigChange({ ...config, autoSave: e.target.checked })}
            />
          </label>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onResetWorkspace}>
            Reset Defaults
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  const shortcuts = [
    { keys: '?', desc: 'Open Keyboard Shortcuts' },
    { keys: '1 / 2 / 3', desc: 'Switch Viewport (Desktop / Tablet / Mobile)' },
    { keys: 'Alt + T', desc: 'Cycle Theme (Obsidian / Ivory / AAA)' },
    { keys: 'Alt + A', desc: 'Toggle Accessibility & Contrast Audit Drawer' },
    { keys: 'Alt + E', desc: 'Open Export Bundle Modal' },
    { keys: 'Alt + S', desc: 'Open Studio Settings' },
    { keys: 'Esc', desc: 'Close Active Modal or Drawer' },
  ];

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="studio-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="shortcuts-modal-title" className="modal-title">
              Keyboard Shortcuts
            </h2>
            <p className="modal-subtitle">
              Rapid workbench navigation and inspection controls
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close shortcuts modal">
            <IconClose />
          </button>
        </div>

        <div className="modal-body">
          <ul className="shortcut-list">
            {shortcuts.map((item) => (
              <li key={item.keys} className="shortcut-item">
                <span>{item.desc}</span>
                <kbd className="kbd">{item.keys}</kbd>
              </li>
            ))}
          </ul>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
