import { useRef, useState } from 'react';
import { useApp } from '../../store/store';
import { useT } from '../../i18n';
import type { Settings } from '../../domain/types';
import { Icon } from '../../components/Icon';
import { ConfirmDialog } from '../../components/bits';
import { toast } from '../../store/toast';

type Row = { key: keyof Settings; label: 'a.settings.commission' | 'a.settings.defaultDiscount' | 'a.settings.minDiscount' | 'a.settings.featuredFee' | 'a.settings.maxPerOrder' | 'a.settings.cutoff'; pct?: boolean; step: number };
const ROWS: Row[] = [
  { key: 'commissionRate', label: 'a.settings.commission', pct: true, step: 1 },
  { key: 'defaultDiscount', label: 'a.settings.defaultDiscount', pct: true, step: 5 },
  { key: 'minDiscount', label: 'a.settings.minDiscount', pct: true, step: 5 },
  { key: 'featuredFeePerDay', label: 'a.settings.featuredFee', step: 1 },
  { key: 'maxPerOrder', label: 'a.settings.maxPerOrder', step: 1 },
  { key: 'cancelCutoffMinutes', label: 'a.settings.cutoff', step: 5 },
];

export function AdminSettings() {
  const { t } = useT();
  const settings = useApp((s) => s.data.settings);
  const [v, setV] = useState<Record<string, string>>(() =>
    Object.fromEntries(ROWS.map((r) => [r.key, String(r.pct ? Math.round(settings[r.key] * 100) : settings[r.key])])),
  );
  const [bad, setBad] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const next = { ...settings };
    for (const r of ROWS) {
      const n = Number(v[r.key]);
      if (!Number.isFinite(n) || n < 0 || (r.pct && n > 90) || (!r.pct && r.key !== 'cancelCutoffMinutes' && r.key !== 'featuredFeePerDay' && n < 1)) {
        setBad(true);
        return;
      }
      next[r.key] = r.pct ? n / 100 : r.key === 'maxPerOrder' ? Math.round(n) : n;
    }
    if (next.defaultDiscount < next.minDiscount) next.defaultDiscount = next.minDiscount;
    setBad(false);
    useApp.getState().updateSettings(next);
    toast(t('toast.settingsSaved'));
  };

  const exportData = () => {
    const s = useApp.getState();
    const blob = new Blob([JSON.stringify({ app: 'savebite', version: 1, exportedAt: new Date().toISOString(), data: s.data, clockOffsetMs: s.clockOffsetMs }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `savebite-demo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importData = async (f: File) => {
    try {
      const ok = useApp.getState().importData(JSON.parse(await f.text()));
      toast(ok ? t('toast.imported') : t('a.data.importError'), ok ? 'ok' : 'error');
    } catch {
      toast(t('a.data.importError'), 'error');
    }
  };

  return (
    <div className="stack" style={{ maxWidth: 820, ['--gap' as string]: '24px' }}>
      <form className="card pad-lg stack" onSubmit={save} noValidate>
        <h1 style={{ fontSize: 26 }}>{t('a.settings.title')}</h1>
        <p className="muted small">{t('a.settings.lead')}</p>
        <div className="grid-form two">
          {ROWS.map((r) => (
            <div className="field" key={r.key}>
              <label htmlFor={`s-${r.key}`}>{t(r.label)}</label>
              <input id={`s-${r.key}`} className="input num" type="number" step={r.step} min={0} value={v[r.key]} onChange={(e) => setV({ ...v, [r.key]: e.target.value })} aria-invalid={bad} />
            </div>
          ))}
        </div>
        {bad && <p className="err" role="alert">{t('a.settings.invalid')}</p>}
        <div className="form-actions"><button className="btn btn-primary" type="submit">{t('a.settings.save')}</button></div>
      </form>

      <section className="card pad-lg stack">
        <h2>{t('a.data.title')}</h2>
        <div className="row wrap">
          <button className="btn btn-danger" onClick={() => setConfirm(true)}><Icon name="refresh" size={18} /> {t('a.data.reset')}</button>
          <span className="help grow" style={{ minWidth: 200 }}>{t('a.data.resetHelp')}</span>
        </div>
        <hr className="divider" />
        <div className="row wrap">
          <button className="btn btn-secondary" onClick={exportData}><Icon name="download" size={18} /> {t('a.data.export')}</button>
          <button className="btn btn-secondary" onClick={() => file.current?.click()}><Icon name="upload" size={18} /> {t('a.data.import')}</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importData(f); e.target.value = ''; }} />
        </div>
      </section>

      {confirm && (
        <ConfirmDialog
          title={t('a.data.reset')}
          body={t('a.data.resetConfirm')}
          confirm={t('a.data.reset')}
          cancel={t('g.cancel')}
          danger
          onConfirm={() => {
            useApp.getState().resetDemo();
            const s = useApp.getState().data.settings;
            setV(Object.fromEntries(ROWS.map((r) => [r.key, String(r.pct ? Math.round(s[r.key] * 100) : s[r.key])])));
            toast(t('toast.reset'));
          }}
          onClose={() => setConfirm(false)}
        />
      )}
    </div>
  );
}
