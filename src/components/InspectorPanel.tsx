import React, { useState, useEffect, useMemo } from 'react';
import {
  type CalculatorInput,
  type M3ESpec,
  type QuoteRow,
  type SchemaValidationResult,
  validateSchema,
} from '../schema';
import { IconCode, IconSliders, IconTerminal } from './Icons';

interface InspectorPanelProps {
  spec: M3ESpec;
  selectedComponentId: string;
  calculatorInput: CalculatorInput;
  quoteRows: QuoteRow[];
  promptHistory: Array<{ id: string; prompt: string; result: string; time: string }>;
  onRunPrompt: (prompt: string) => void;
  onCalculatorChange: (input: CalculatorInput) => void;
  onNotify: (msg: string) => void;
}

const QUICK_PROMPTS = [
  'Set 48-month 11.5% R350,000 solar loan',
  'Switch to Afrihost SaaS quote',
  'Add enterprise SLA line item',
  'Switch chart to line trend',
  'Switch to Daylight Ivory theme',
];

export function InspectorPanel({
  spec,
  selectedComponentId,
  calculatorInput,
  quoteRows,
  promptHistory,
  onRunPrompt,
  onCalculatorChange,
  onNotify,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<'prompt' | 'schema' | 'props'>('prompt');
  const [promptText, setPromptText] = useState('');
  const [schemaText, setSchemaText] = useState('');
  const [validation, setValidation] = useState<SchemaValidationResult>({
    valid: true,
    errors: [],
    warnings: [],
  });

  const liveDocument = useMemo(
    () => ({
      version: spec.version,
      selectedComponentId,
      calculatorInput,
      quoteItemCount: quoteRows.length,
      components: spec.components.map((c) => ({
        id: c.id,
        type: c.type,
        layout: c.layout,
        title: c.title,
      })),
    }),
    [spec, selectedComponentId, calculatorInput, quoteRows]
  );

  useEffect(() => {
    setSchemaText(JSON.stringify(liveDocument, null, 2));
    setValidation({ valid: true, errors: [], warnings: [] });
  }, [liveDocument]);

  const handleSchemaEdit = (nextText: string) => {
    setSchemaText(nextText);
    try {
      const parsed = JSON.parse(nextText);
      const res = validateSchema(
        {
          type: 'object',
          properties: {
            version: { type: 'number', minimum: 1 },
            components: { type: 'array' },
          },
          required: ['version', 'components'],
        },
        parsed
      );
      setValidation(res);
    } catch {
      setValidation({ valid: false, errors: ['Invalid JSON syntax'], warnings: [] });
    }
  };

  const handleSubmitPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) return;
    onRunPrompt(promptText.trim());
    setPromptText('');
  };

  const selectedComp =
    spec.components.find((c) => c.id === selectedComponentId) || spec.components[0];

  return (
    <aside className="inspector-rail" aria-label="Prompt, Schema, and Props Inspector">
      <div className="inspector-tabs" role="tablist" aria-label="Inspector views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'prompt'}
          className={`inspector-tab ${tab === 'prompt' ? 'active' : ''}`}
          onClick={() => setTab('prompt')}
        >
          <IconTerminal size={13} /> Prompt
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'schema'}
          className={`inspector-tab ${tab === 'schema' ? 'active' : ''}`}
          onClick={() => setTab('schema')}
        >
          <IconCode size={13} /> Schema
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'props'}
          className={`inspector-tab ${tab === 'props' ? 'active' : ''}`}
          onClick={() => setTab('props')}
        >
          <IconSliders size={13} /> Props
        </button>
      </div>

      <div className="inspector-body">
        {tab === 'prompt' && (
          <div className="inspector-pane" role="tabpanel" aria-label="Prompt studio">
            <form onSubmit={handleSubmitPrompt} className="prompt-form">
              <label htmlFor="genui-prompt-input" className="field-label">
                Generative UI Directive
              </label>
              <textarea
                id="genui-prompt-input"
                className="studio-textarea"
                rows={3}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Describe a UI mutation (e.g. Set 48-month 11.5% R350,000 solar loan)..."
              />
              <button type="submit" className="btn btn-primary btn-full">
                Synthesize Update
              </button>
            </form>

            <div className="inspector-section">
              <h4 className="section-kicker">Enterprise Quick Directives</h4>
              <div className="chip-list">
                {QUICK_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="prompt-chip"
                    onClick={() => onRunPrompt(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="inspector-section">
              <h4 className="section-kicker">Mutation Audit Log</h4>
              {promptHistory.length === 0 ? (
                <p className="muted-note">No synthesis runs yet in this session.</p>
              ) : (
                <ul className="audit-log">
                  {promptHistory.map((item) => (
                    <li key={item.id} className="audit-log-item">
                      <div className="audit-log-head">
                        <span className="audit-prompt">{item.prompt}</span>
                        <span className="audit-time tabular-nums">{item.time}</span>
                      </div>
                      <p className="audit-result">{item.result}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {tab === 'schema' && (
          <div className="inspector-pane" role="tabpanel" aria-label="Live JSON Schema">
            <div className="schema-toolbar">
              <span className={`status-badge ${validation.valid ? 'badge-success' : 'badge-error'}`}>
                {validation.valid ? 'Valid M3E Schema' : `${validation.errors.length} Error(s)`}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setSchemaText(JSON.stringify(liveDocument, null, 2));
                  setValidation({ valid: true, errors: [], warnings: [] });
                  onNotify('Schema reset to live canvas state.');
                }}
              >
                Reset
              </button>
            </div>
            <textarea
              className={`code-editor ${validation.valid ? '' : 'has-error'}`}
              value={schemaText}
              onChange={(e) => handleSchemaEdit(e.target.value)}
              spellCheck={false}
              aria-label="M3E JSON Schema editor"
            />
            {validation.errors.length > 0 && (
              <div className="validation-errors" role="alert">
                {validation.errors.map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'props' && (
          <div className="inspector-pane" role="tabpanel" aria-label="Component Props">
            <div className="props-header-card">
              <span className="widget-tag">{selectedComp.type.toUpperCase()}</span>
              <h4 className="props-comp-title">{selectedComp.title}</h4>
              <p className="muted-note">ID: <code>{selectedComp.id}</code> · Layout: <code>{selectedComp.layout}</code></p>
            </div>

            <div className="inspector-section">
              <h4 className="section-kicker">Calculator State Overrides (ZAR Cents)</h4>
              <div className="prop-field">
                <label htmlFor="prop-principal" className="field-label">
                  principalCents (int64)
                </label>
                <input
                  id="prop-principal"
                  type="number"
                  className="studio-input tabular-nums"
                  value={calculatorInput.principalCents}
                  onChange={(e) =>
                    onCalculatorChange({
                      ...calculatorInput,
                      principalCents: Math.max(2500000, parseInt(e.target.value, 10) || 2500000),
                    })
                  }
                />
              </div>
              <div className="prop-field">
                <label htmlFor="prop-rate" className="field-label">
                  rateBps (basis points)
                </label>
                <input
                  id="prop-rate"
                  type="number"
                  className="studio-input tabular-nums"
                  value={calculatorInput.rateBps}
                  onChange={(e) =>
                    onCalculatorChange({
                      ...calculatorInput,
                      rateBps: Math.min(1650, Math.max(950, parseInt(e.target.value, 10) || 950)),
                    })
                  }
                />
              </div>
              <div className="prop-field">
                <label htmlFor="prop-term" className="field-label">
                  termMonths (12-60)
                </label>
                <input
                  id="prop-term"
                  type="number"
                  className="studio-input tabular-nums"
                  value={calculatorInput.termMonths}
                  onChange={(e) =>
                    onCalculatorChange({
                      ...calculatorInput,
                      termMonths: Math.min(60, Math.max(12, parseInt(e.target.value, 10) || 12)),
                    })
                  }
                />
              </div>
            </div>

            <div className="inspector-section">
              <h4 className="section-kicker">Schema Contract</h4>
              <pre className="code-preview">{JSON.stringify(selectedComp.schema, null, 2)}</pre>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
