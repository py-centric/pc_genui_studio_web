import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  type AccentPreset,
  type CalculatorInput,
  type CanvasViewState,
  type ChartData,
  type DensityMode,
  type M3EConfig,
  type M3ESpec,
  type PresetId,
  type QuoteRow,
  type RadiusPreset,
  type ThemeMode,
  type ViewportMode,
  DEFAULT_PRESET,
  PRESETS,
  applyPromptCommand,
} from './schema';
import {
  BrandMark,
  IconAlertTriangle,
  IconDesktop,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconKeyboard,
  IconLayers,
  IconMobile,
  IconSettings,
  IconShieldCheck,
  IconTablet,
} from './components/Icons';
import {
  ExecutiveKPIStrip,
  LoanCalculatorWidget,
  POPIAConsentWidget,
  QuoteGeneratorWidget,
  RevenueChartWidget,
} from './components/CanvasWidgets';
import { InspectorPanel } from './components/InspectorPanel';
import { A11yAuditDrawer } from './components/A11yAuditDrawer';
import { ExportModal, SettingsModal, ShortcutsModal } from './components/StudioModals';

function CalmModeButton() {
  const [calm, setCalm] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('pycentric_calm_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.dataset.calm = calm ? 'true' : 'false';
    try {
      window.localStorage.setItem('pycentric_calm_mode', String(calm));
    } catch {
      // ignore storage errors
    }
  }, [calm]);

  return (
    <button
      type="button"
      className={`btn btn-secondary btn-sm ${calm ? 'active' : ''}`}
      onClick={() => setCalm((prev) => !prev)}
      aria-pressed={calm}
      title="Calm Mode (reduce motion & saturate)"
    >
      {calm ? 'Calm: On' : 'Calm'}
    </button>
  );
}

const DEFAULT_SPEC: M3ESpec = {
  version: 1,
  tokens: {
    colors: {
      '--accent-primary': '#7C3AED',
      '--accent-light': '#5B21B6',
      '--bg-obsidian': '#0B0F19',
      '--bg-ivory': '#F8F7FC',
    },
    spacing: { '--space-sm': '8px', '--space-md': '16px', '--space-lg': '24px' },
    radius: { '--radius-md': '8px' },
    font: { '--font-sans': 'Inter, system-ui, sans-serif' },
  },
  components: [
    {
      id: 'kpi-strip',
      type: 'kpi-card',
      layout: 'full',
      title: 'Executive KPI Strip',
      schema: {
        type: 'object',
        properties: { monthlyPaymentCents: { type: 'number', minimum: 0 } },
        required: ['monthlyPaymentCents'],
      },
    },
    {
      id: 'loan-calculator',
      type: 'calculator',
      layout: 'full',
      title: 'Loan Calculator',
      schema: {
        type: 'object',
        properties: {
          principalCents: { type: 'number', minimum: 2500000, maximum: 50000000 },
          rateBps: { type: 'number', minimum: 950, maximum: 1650 },
          termMonths: { type: 'number', minimum: 12, maximum: 60 },
        },
        required: ['principalCents', 'rateBps', 'termMonths'],
      },
    },
    {
      id: 'quote-table',
      type: 'quote-table',
      layout: 'full',
      title: 'Quote Schedule',
      schema: {
        type: 'object',
        properties: { rows: { type: 'array' } },
        required: ['rows'],
      },
    },
    {
      id: 'revenue-chart',
      type: 'chart',
      layout: 'full',
      title: 'Revenue Trend',
      schema: {
        type: 'object',
        properties: { type: { type: 'string', enum: ['bar', 'line'] } },
        required: ['type'],
      },
    },
    {
      id: 'popia-card',
      type: 'popia-card',
      layout: 'card',
      title: 'POPIA Consent',
      schema: {
        type: 'object',
        properties: { consentGiven: { type: 'boolean' } },
        required: ['consentGiven'],
      },
    },
  ],
};

const INITIAL_CHART: ChartData = {
  type: 'bar',
  title: 'Projected Monthly Revenue & Savings (ZAR)',
  dataPoints: [
    { label: 'Jan', value: 14500000 },
    { label: 'Feb', value: 16200000 },
    { label: 'Mar', value: 18400000 },
    { label: 'Apr', value: 20100000 },
    { label: 'May', value: 22900000 },
    { label: 'Jun', value: 25400000 },
    { label: 'Jul', value: 27800000 },
    { label: 'Aug', value: 30200000 },
    { label: 'Sep', value: 31900000 },
    { label: 'Oct', value: 34500000 },
    { label: 'Nov', value: 37200000 },
    { label: 'Dec', value: 41000000 },
  ],
};

const DEFAULT_CONFIG: M3EConfig = {
  theme: 'dark',
  specUrl: '',
  streaming: true,
  offline: true,
  density: 'standard',
  radius: 'standard',
  accent: 'violet',
  autoSave: true,
};

export function App() {
  const [config, setConfig] = useState<M3EConfig>(DEFAULT_CONFIG);
  const [activePreset, setActivePreset] = useState<PresetId>(DEFAULT_PRESET);
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [canvasState, setCanvasState] = useState<CanvasViewState>('live');
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [selectedId, setSelectedId] = useState<string>('loan-calculator');
  const [visibleIds, setVisibleIds] = useState<string[]>(PRESETS[DEFAULT_PRESET].visibleComponentIds);

  const [calculatorInput, setCalculatorInput] = useState<CalculatorInput>(
    PRESETS[DEFAULT_PRESET].calculatorInput
  );
  const [quoteRows, setQuoteRows] = useState<QuoteRow[]>(PRESETS[DEFAULT_PRESET].quoteRows);
  const [chartData, setChartData] = useState<ChartData>(INITIAL_CHART);

  const [a11yOpen, setA11yOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [promptHistory, setPromptHistory] = useState<
    Array<{ id: string; prompt: string; result: string; time: string }>
  >([]);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', config.theme);
    document
      .querySelector('meta[name="color-scheme"]')
      ?.setAttribute('content', config.theme === 'light' ? 'light' : 'dark');
    root.setAttribute('data-density', config.density);
    root.setAttribute('data-radius', config.radius);
    root.setAttribute('data-accent', config.accent);
  }, [config.theme, config.density, config.radius, config.accent]);

  const handlePresetChange = useCallback(
    (presetId: PresetId) => {
      const next = PRESETS[presetId];
      setActivePreset(presetId);
      setCalculatorInput(next.calculatorInput);
      setQuoteRows(next.quoteRows);
      setVisibleIds(next.visibleComponentIds);
      setCanvasState('live');
      notify(`Loaded workspace: ${next.name}`);
    },
    [notify]
  );

  const toggleComponentVisibility = (id: string) => {
    setVisibleIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleRunPrompt = useCallback(
    (prompt: string) => {
      const outcome = applyPromptCommand(prompt);
      const applyMutation = () => {
        if (outcome.presetId) {
          handlePresetChange(outcome.presetId);
        }
        if (outcome.calculatorPatch) {
          setCalculatorInput((prev) => ({ ...prev, ...outcome.calculatorPatch }));
        }
        if (outcome.appendQuoteRow) {
          setQuoteRows((prev) => [...prev, outcome.appendQuoteRow!]);
          setVisibleIds((prev) => (prev.includes('quote-table') ? prev : [...prev, 'quote-table']));
        }
        if (outcome.chartType) {
          setChartData((prev) => ({ ...prev, type: outcome.chartType! }));
        }
        if (outcome.theme) {
          setConfig((prev) => ({ ...prev, theme: outcome.theme! }));
        }
        if (outcome.viewport) {
          setViewport(outcome.viewport);
        }
        setPromptHistory((prev) => [
          {
            id: `run-${Date.now()}`,
            prompt,
            result: outcome.summary,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
          ...prev.slice(0, 7),
        ]);
        setCanvasState('live');
        notify(outcome.summary);
      };

      if (config.streaming) {
        setCanvasState('loading');
        window.setTimeout(applyMutation, 260);
      } else {
        applyMutation();
      }
    },
    [config.streaming, handlePresetChange, notify]
  );

  const handleDownloadConsentReceipt = useCallback(() => {
    const payload = JSON.stringify(
      {
        standard: 'POPIA Section 19',
        workspace: activePreset,
        timestamp: new Date().toISOString(),
        encryption: 'Fernet + SHA-256 blind index',
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `popia-consent-${activePreset}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded POPIA JSON consent receipt.');
  }, [activePreset, notify]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        setA11yOpen(false);
        setExportOpen(false);
        setSettingsOpen(false);
        setShortcutsOpen(false);
        return;
      }
      if (isInput) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (e.key === '1') {
        setViewport('desktop');
      } else if (e.key === '2') {
        setViewport('tablet');
      } else if (e.key === '3') {
        setViewport('mobile');
      } else if (e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setConfig((prev) => ({
          ...prev,
          theme: prev.theme === 'dark' ? 'light' : prev.theme === 'light' ? 'high-contrast' : 'dark',
        }));
      } else if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setA11yOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setExportOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setSettingsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentPreset = useMemo(() => PRESETS[activePreset], [activePreset]);
  const viewportLabel =
    viewport === 'desktop' ? '100% Fluid' : viewport === 'tablet' ? '768px Tablet' : '390px Mobile';

  return (
    <div className="studio-shell">
      <a href="#studio-canvas" className="skip-link">
        Skip to live canvas
      </a>

      <header className="studio-topbar">
        <div className="topbar-left">
          <div className="brand-lockup">
            <span className="brand-icon">
              <BrandMark size={20} />
            </span>
            <span className="brand-name">PyCentric GenUI Studio</span>
            <span className="version-pill">GA 1.0</span>
          </div>

          <div className="topbar-divider" aria-hidden="true" />

          <div className="workspace-switcher">
            <label htmlFor="workspace-select" className="sr-only">
              Workspace Preset
            </label>
            <select
              id="workspace-select"
              className="studio-select workspace-select"
              value={activePreset}
              onChange={(e) => handlePresetChange(e.target.value as PresetId)}
            >
              {Object.values(PRESETS).map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
            <span className="session-pill" aria-live="polite">
              <span className="session-dot" />
              {currentPreset.workspaceTag} · Saved
            </span>
          </div>
        </div>

        <div className="topbar-right">
          <CalmModeButton />
          <div className="segmented-control" role="group" aria-label="Theme mode">
            {(
              [
                ['dark', 'Obsidian'],
                ['light', 'Ivory'],
                ['high-contrast', 'AAA'],
              ] as Array<[ThemeMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                className={`seg-btn ${config.theme === mode ? 'active' : ''}`}
                onClick={() => setConfig((prev) => ({ ...prev, theme: mode }))}
                aria-pressed={config.theme === mode}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setA11yOpen(true)}
            aria-label="Open accessibility and contrast audit drawer"
          >
            <IconShieldCheck /> A11y Audit
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setExportOpen(true)}
          >
            <IconDownload /> Export
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open studio settings"
            title="Settings (Alt+S)"
          >
            <IconSettings />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Open keyboard shortcuts"
            title="Keyboard Shortcuts (?)"
          >
            <IconKeyboard />
          </button>
        </div>
      </header>

      <div className="studio-workbench">
        <nav className="left-rail" aria-label="Component tree and design tokens">
          <div className="rail-section">
            <div className="rail-section-head">
              <span className="section-kicker">
                <IconLayers size={13} /> Canvas Layers
              </span>
              <span className="count-pill tabular-nums">
                {visibleIds.length}/{DEFAULT_SPEC.components.length}
              </span>
            </div>
            <ul className="layer-tree">
              {DEFAULT_SPEC.components.map((comp) => {
                const isVisible = visibleIds.includes(comp.id);
                const isSelected = selectedId === comp.id;
                return (
                  <li key={comp.id} className={`layer-item ${isSelected ? 'is-selected' : ''}`}>
                    <button
                      type="button"
                      className="layer-select-btn"
                      onClick={() => setSelectedId(comp.id)}
                    >
                      <span className="layer-name">{comp.title}</span>
                      <span className="layer-type">{comp.type}</span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => toggleComponentVisibility(comp.id)}
                      aria-label={`${isVisible ? 'Hide' : 'Show'} ${comp.title}`}
                    >
                      {isVisible ? <IconEye /> : <IconEyeOff />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rail-section">
            <span className="section-kicker">Brand Accent Token</span>
            <div className="swatch-row" role="group" aria-label="Accent color token">
              {(
                [
                  ['violet', '#7C3AED', 'Royal Violet'],
                  ['cobalt', '#2563EB', 'Enterprise Cobalt'],
                  ['emerald', '#059669', 'Emerald'],
                  ['slate', '#475569', 'Slate'],
                ] as Array<[AccentPreset, string, string]>
              ).map(([key, hex, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`swatch-btn ${config.accent === key ? 'active' : ''}`}
                  style={{ '--swatch': hex } as React.CSSProperties}
                  onClick={() => setConfig((prev) => ({ ...prev, accent: key }))}
                  aria-label={label}
                  aria-pressed={config.accent === key}
                  title={label}
                />
              ))}
            </div>
          </div>

          <div className="rail-section">
            <span className="section-kicker">Radius & Density</span>
            <div className="token-control-stack">
              <div className="segmented-control" role="group" aria-label="Border radius preset">
                {(['sharp', 'standard', 'soft'] as RadiusPreset[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`seg-btn ${config.radius === r ? 'active' : ''}`}
                    onClick={() => setConfig((prev) => ({ ...prev, radius: r }))}
                  >
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>
              <div className="segmented-control" role="group" aria-label="Surface density">
                {(['standard', 'compact'] as DensityMode[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`seg-btn ${config.density === d ? 'active' : ''}`}
                    onClick={() => setConfig((prev) => ({ ...prev, density: d }))}
                  >
                    {d.charAt(0).toUpperCase() + d.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </nav>

        <main id="studio-canvas" className="center-stage">
          <div className="canvas-toolbar">
            <div className="toolbar-group">
              <div className="segmented-control" role="group" aria-label="Viewport preview">
                <button
                  type="button"
                  className={`seg-btn ${viewport === 'desktop' ? 'active' : ''}`}
                  onClick={() => setViewport('desktop')}
                  aria-pressed={viewport === 'desktop'}
                >
                  <IconDesktop /> Desktop
                </button>
                <button
                  type="button"
                  className={`seg-btn ${viewport === 'tablet' ? 'active' : ''}`}
                  onClick={() => setViewport('tablet')}
                  aria-pressed={viewport === 'tablet'}
                >
                  <IconTablet /> Tablet
                </button>
                <button
                  type="button"
                  className={`seg-btn ${viewport === 'mobile' ? 'active' : ''}`}
                  onClick={() => setViewport('mobile')}
                  aria-pressed={viewport === 'mobile'}
                >
                  <IconMobile /> Mobile
                </button>
              </div>
              <span className="viewport-badge tabular-nums">{viewportLabel}</span>
            </div>

            <div className="toolbar-group">
              <div className="segmented-control" role="group" aria-label="Canvas state preview">
                {(['live', 'loading', 'error'] as CanvasViewState[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`seg-btn ${canvasState === st ? 'active' : ''}`}
                    onClick={() => setCanvasState(st)}
                    aria-pressed={canvasState === st}
                  >
                    {st.charAt(0).toUpperCase() + st.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="canvas-scroll-area">
            <div className={`viewport-frame viewport-${viewport}`}>
              {showOnboarding && canvasState === 'live' && (
                <div className="onboarding-banner" role="region" aria-label="Studio quick start">
                  <div>
                    <strong>Enterprise Generative UI Workbench</strong>
                    <p>
                      Inspect schema-driven ZAR financial components, test WCAG 2.2 AA/AAA token contrast, or export static React/HTML bundles.
                    </p>
                  </div>
                  <div className="onboarding-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setA11yOpen(true)}
                    >
                      Run A11y Audit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowOnboarding(false)}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {canvasState === 'loading' && (
                <div className="skeleton-stack" role="status" aria-live="polite" aria-label="Hydrating generative UI components">
                  <div className="skeleton-kpi-grid">
                    <div className="skeleton-box h-24" />
                    <div className="skeleton-box h-24" />
                    <div className="skeleton-box h-24" />
                    <div className="skeleton-box h-24" />
                  </div>
                  <div className="skeleton-box h-56" />
                  <div className="skeleton-box h-44" />
                </div>
              )}

              {canvasState === 'error' && (
                <div className="state-panel state-error" role="alert">
                  <IconAlertTriangle size={24} />
                  <h3>Schema Hydration Interrupted</h3>
                  <p>
                    The remote M3E specification stream returned a timeout or schema mismatch. Local state remains preserved.
                  </p>
                  <div className="state-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setCanvasState('live');
                        notify('Recovered live canvas from local snapshot.');
                      }}
                    >
                      Retry Hydration
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handlePresetChange('sa-sme-solar-loan')}
                    >
                      Load Verified Preset
                    </button>
                  </div>
                </div>
              )}

              {canvasState === 'live' && visibleIds.length === 0 && (
                <div className="state-panel" role="region" aria-label="Empty canvas state">
                  <h3>Canvas Ready for Synthesis</h3>
                  <p>
                    No components are currently mounted in this workspace. Load an enterprise preset or issue a directive in the Prompt Studio.
                  </p>
                  <div className="state-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handlePresetChange('sa-sme-solar-loan')}
                    >
                      Load Solar Financing Preset
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handlePresetChange('afrihost-tiered-saas')}
                    >
                      Load Afrihost SaaS Preset
                    </button>
                  </div>
                </div>
              )}

              {canvasState === 'live' && visibleIds.length > 0 && (
                <div className="canvas-stack">
                  {visibleIds.includes('kpi-strip') && (
                    <ExecutiveKPIStrip
                      calculatorInput={calculatorInput}
                      selected={selectedId === 'kpi-strip'}
                      onSelect={() => setSelectedId('kpi-strip')}
                    />
                  )}
                  {visibleIds.includes('loan-calculator') && (
                    <LoanCalculatorWidget
                      calculatorInput={calculatorInput}
                      onCalculatorChange={setCalculatorInput}
                      selected={selectedId === 'loan-calculator'}
                      onSelect={() => setSelectedId('loan-calculator')}
                    />
                  )}
                  {visibleIds.includes('quote-table') && (
                    <QuoteGeneratorWidget
                      quoteRows={quoteRows}
                      onQuoteRowsChange={setQuoteRows}
                      selected={selectedId === 'quote-table'}
                      onSelect={() => setSelectedId('quote-table')}
                    />
                  )}
                  {visibleIds.includes('revenue-chart') && (
                    <RevenueChartWidget
                      data={chartData}
                      onChartTypeChange={(type) => setChartData((prev) => ({ ...prev, type }))}
                      selected={selectedId === 'revenue-chart'}
                      onSelect={() => setSelectedId('revenue-chart')}
                    />
                  )}
                  {visibleIds.includes('popia-card') && (
                    <POPIAConsentWidget
                      selected={selectedId === 'popia-card'}
                      onSelect={() => setSelectedId('popia-card')}
                      onDownloadReceipt={handleDownloadConsentReceipt}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </main>

        <InspectorPanel
          spec={DEFAULT_SPEC}
          selectedComponentId={selectedId}
          calculatorInput={calculatorInput}
          quoteRows={quoteRows}
          promptHistory={promptHistory}
          onRunPrompt={handleRunPrompt}
          onCalculatorChange={setCalculatorInput}
          onNotify={notify}
        />
      </div>

      <footer className="studio-statusbar">
        <span>PyCentric Generative UI Studio · MIT License (osi-permissive)</span>
        <span className="statusbar-meta">
          React 19 Static Bundle · INV-ZAR-CENTS · WCAG 2.2 AA/AAA · Press ? for Shortcuts
        </span>
      </footer>

      <A11yAuditDrawer
        open={a11yOpen}
        theme={config.theme}
        onClose={() => setA11yOpen(false)}
        onSelectTheme={(theme) => {
          setConfig((prev) => ({ ...prev, theme }));
          notify(`Theme switched to ${theme}.`);
        }}
      />

      <ExportModal
        open={exportOpen}
        preset={currentPreset}
        config={config}
        calculatorInput={calculatorInput}
        quoteRows={quoteRows}
        onClose={() => setExportOpen(false)}
        onNotify={notify}
      />

      <SettingsModal
        open={settingsOpen}
        config={config}
        onConfigChange={setConfig}
        onResetWorkspace={() => {
          setConfig(DEFAULT_CONFIG);
          handlePresetChange(DEFAULT_PRESET);
          setViewport('desktop');
          setShowOnboarding(true);
          notify('Workspace restored to factory defaults.');
        }}
        onClose={() => setSettingsOpen(false)}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {toast && (
        <div className="studio-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
