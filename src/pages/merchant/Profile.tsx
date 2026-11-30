import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import { useMe, useNow } from '../../hooks/useNow';
import { CATEGORIES, type Category, type Merchant, type SafetyChecklist } from '../../domain/types';
import { MerchantLogo, StatusChip } from '../../components/bits';
import { MerchantBanner } from './shared';
import { toast } from '../../store/toast';

const LOGOS = ['🥐', '🍞', '☕', '🧋', '🥗', '🍛', '🍰', '🫓', '🍩', '🍕', '🥙', '🍱'];
const COLORS = ['#E2A04A', '#C98A2B', '#8A5A3B', '#B5532C', '#C2577A', '#6E8B3D', '#3E9C6B', '#4A6FA5', '#7A5BA6'];
const CHECKS: (keyof SafetyChecklist)[] = ['coldChain', 'labelling', 'handlerTraining', 'cleanPremises'];

type F = {
  name: string; nameAr: string; description: string; category: Category; area: string; distance: string; phone: string;
  logo: string; color: string; licenseNo: string; lastInspection: string; checklist: SafetyChecklist;
};

function MerchantForm({ initial, submitLabel, onSubmit }: { initial: F; submitLabel: string; onSubmit: (f: F) => void }) {
  const { t } = useT();
  const [f, setF] = useState<F>(initial);
  const [tried, setTried] = useState(false);
  const set = <K extends keyof F>(k: K, v: F[K]) => setF((x) => ({ ...x, [k]: v }));
  const errs: Partial<Record<keyof F, TKey>> = {};
  if (!f.name.trim()) errs.name = 'r.err.name';
  if (!f.area.trim()) errs.area = 'r.err.area';
  const d = Number(f.distance);
  if (f.distance === '' || !(d >= 0 && d <= 20)) errs.distance = 'r.err.distance';
  if (!f.phone.trim()) errs.phone = 'r.err.phone';
  if (!f.licenseNo.trim()) errs.licenseNo = 'r.err.license';
  const show = (k: keyof F) => (tried && errs[k] ? <span id={`e-${k}`} className="err">{t(errs[k]!)}</span> : null);
  const inv = (k: keyof F) => ({ 'aria-invalid': !!(tried && errs[k]), 'aria-describedby': tried && errs[k] ? `e-${k}` : undefined });

  return (
    <form
      noValidate
      className="stack"
      style={{ ['--gap' as string]: '20px' }}
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (Object.keys(errs).length) { requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); return; }
        onSubmit(f);
      }}
    >
      <section className="card pad-lg grid-form two">
        <div className="field"><label htmlFor="rn">{t('r.name')}</label><input id="rn" className="input" value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={50} {...inv('name')} />{show('name')}</div>
        <div className="field"><label htmlFor="rna">{t('r.nameAr')}</label><input id="rna" className="input" dir="rtl" lang="ar" value={f.nameAr} onChange={(e) => set('nameAr', e.target.value)} maxLength={50} /></div>
        <div className="field span2"><label htmlFor="rd">{t('r.description')}</label><textarea id="rd" className="textarea" value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={200} /></div>
        <div className="field"><label htmlFor="rc">{t('r.category')}</label>
          <select id="rc" className="select" value={f.category} onChange={(e) => set('category', e.target.value as Category)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat.${c}` as TKey)}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="ra">{t('r.area')}</label><input id="ra" className="input" value={f.area} onChange={(e) => set('area', e.target.value)} maxLength={60} {...inv('area')} />{show('area')}</div>
        <div className="field"><label htmlFor="rdi">{t('r.distance')}</label><input id="rdi" className="input num" type="number" step="0.1" min={0} max={20} value={f.distance} onChange={(e) => set('distance', e.target.value)} {...inv('distance')} />{show('distance')}</div>
        <div className="field"><label htmlFor="rp">{t('r.phone')}</label><input id="rp" className="input num" type="tel" dir="ltr" value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="050 000 0000" {...inv('phone')} />{show('phone')}</div>
        <div className="field"><span className="label" id="rl-l">{t('r.logo')}</span>
          <div className="emoji-pick" role="group" aria-labelledby="rl-l">{LOGOS.map((x) => <button type="button" key={x} aria-pressed={f.logo === x} onClick={() => set('logo', x)}>{x}</button>)}</div>
        </div>
        <div className="field"><span className="label" id="rcol-l">{t('r.color')}</span>
          <div className="swatches" role="group" aria-labelledby="rcol-l">{COLORS.map((c) => <button type="button" key={c} aria-label={c} aria-pressed={f.color === c} style={{ background: c }} onClick={() => set('color', c)} />)}</div>
          <div className="row" style={{ marginTop: 8 }}><MerchantLogo m={{ logoEmoji: f.logo, brandColor: f.color }} /> <strong>{f.name || '…'}</strong></div>
        </div>
      </section>

      <section className="card pad-lg grid-form two">
        <div className="span2">
          <h2>{t('r.safety')}</h2>
          <p className="help" style={{ marginTop: 4 }}>{t('r.safetyHelp')}</p>
        </div>
        {CHECKS.map((c) => (
          <label key={c} className="check">
            <input type="checkbox" checked={f.checklist[c]} onChange={(e) => set('checklist', { ...f.checklist, [c]: e.target.checked })} />
            {t(`check.${c}` as TKey)}
          </label>
        ))}
        <div className="field"><label htmlFor="rli">{t('r.license')}</label><input id="rli" className="input num" dir="ltr" value={f.licenseNo} onChange={(e) => set('licenseNo', e.target.value)} {...inv('licenseNo')} />{show('licenseNo')}</div>
        <div className="field"><label htmlFor="rin">{t('r.lastInspection')}</label><input id="rin" className="input num" type="date" value={f.lastInspection} onChange={(e) => set('lastInspection', e.target.value)} /></div>
      </section>

      <div className="form-actions"><button type="submit" className="btn btn-primary">{submitLabel}</button></div>
    </form>
  );
}

const ymd = (iso: string) => (iso ? iso.slice(0, 10) : '');

export function RegisterOutlet() {
  const { t } = useT();
  const nav = useNavigate();
  const now = useNow();
  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }} className="stack">
      <h1>{t('r.title')}</h1>
      <p className="muted">{t('r.lead')}</p>
      <MerchantForm
        submitLabel={t('r.submit')}
        initial={{ name: '', nameAr: '', description: '', category: 'cafe', area: '', distance: '', phone: '', logo: '☕', color: COLORS[6], licenseNo: '', lastInspection: ymd(now.toISOString()), checklist: { coldChain: false, labelling: false, handlerTraining: false, cleanPremises: false } }}
        onSubmit={(f) => {
          useApp.getState().registerMerchant({
            name: f.name.trim(), nameAr: f.nameAr.trim(), category: f.category, description: f.description.trim(), descriptionAr: '',
            area: f.area.trim(), areaAr: '', distanceKm: Number(f.distance), address: f.area.trim(), addressAr: '', phone: f.phone.trim(),
            logoEmoji: f.logo, brandColor: f.color,
            verification: { licenseNo: f.licenseNo.trim(), lastInspection: f.lastInspection ? new Date(f.lastInspection).toISOString() : '', checklist: f.checklist },
          });
          toast(t('toast.registered'));
          nav('/merchant');
        }}
      />
    </div>
  );
}

export function MerchantProfile() {
  const { t } = useT();
  const { merchant: m } = useMe();
  if (!m) return null;
  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }} className="stack">
      <MerchantBanner />
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>{t('r.profileTitle')}</h1>
        <span className="row small">{t('r.status')}: <StatusChip status={m.verification.status} /></span>
      </div>
      <MerchantForm
        key={m.id}
        submitLabel={t('r.save')}
        initial={{
          name: m.name, nameAr: m.nameAr, description: m.description, category: m.category, area: m.area, distance: String(m.distanceKm), phone: m.phone,
          logo: m.logoEmoji, color: m.brandColor, licenseNo: m.verification.licenseNo, lastInspection: ymd(m.verification.lastInspection), checklist: m.verification.checklist,
        }}
        onSubmit={(f) => {
          const patch: Partial<Merchant> = {
            name: f.name.trim(), nameAr: f.nameAr.trim(), description: f.description.trim(), category: f.category, area: f.area.trim(),
            address: f.area.trim() === m.area ? m.address : f.area.trim(), distanceKm: Number(f.distance), phone: f.phone.trim(), logoEmoji: f.logo, brandColor: f.color,
            verification: { ...m.verification, licenseNo: f.licenseNo.trim(), lastInspection: f.lastInspection ? new Date(f.lastInspection).toISOString() : '', checklist: f.checklist },
          };
          useApp.getState().updateMerchant(m.id, patch);
          toast(t('toast.profileSaved'));
        }}
      />
    </div>
  );
}
