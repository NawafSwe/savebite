import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import { useMe, useNow } from '../../hooks/useNow';
import { ALLERGENS, CATEGORIES, STORAGES, type Allergen, type Listing } from '../../domain/types';
import { isFeatured, listingState, validateListing, type ListingDraft } from '../../domain/listing';
import { discountOf, merchantPayout, priceAfterDiscount } from '../../domain/pricing';
import { HOUR, MIN, ms } from '../../domain/util';
import { Icon } from '../../components/Icon';
import { ConfirmDialog, Empty, tint } from '../../components/bits';
import { MerchantBanner } from './shared';
import { toast } from '../../store/toast';

export const FOOD_EMOJI = ['🥐', '🥯', '🍞', '🥖', '🫓', '🥟', '🧁', '🍰', '🍩', '🍪', '🍯', '🌴', '☕', '🧋', '🧃', '🥪', '🥗', '🧆', '🍛', '🐟', '🍕', '🍱', '🍜', '🥙', '🌯', '🍳'];

export function ListingRow({ listing: l, brandColor }: { listing: Listing; brandColor: string }) {
  const { t, loc, sar, time, date } = useT();
  const now = useNow();
  const nav = useNavigate();
  const data = useApp((s) => s.data);
  const [feature, setFeature] = useState(false);
  const st = listingState(l, now);
  const sold = l.quantityTotal - l.quantityLeft;
  const hasOrders = data.orders.some((o) => o.listingId === l.id);
  const featured = isFeatured(l, now);
  const store = useApp.getState();
  const stateClass = st === 'live' || st === 'closing_soon' ? 'ready' : st === 'upcoming' ? 'reserved' : st === 'sold_out' ? 'collected' : 'cancelled';
  const isToday = new Date(l.pickupStart).toDateString() === now.toDateString();

  return (
    <div className="listing-row">
      <span className="o-emoji" style={{ background: tint(brandColor, 0.22) }} aria-hidden="true">{l.emoji}</span>
      <div className="grow" style={{ minWidth: 200 }}>
        <div className="row wrap" style={{ ['--gap' as string]: '8px' }}>
          <strong>{loc(l, 'title')}</strong>
          {featured && <span className="badge feat">{t('card.featured')}</span>}
        </div>
        <div className="small muted num">
          {isToday ? t('g.today') : date(l.pickupStart)} {time(l.pickupStart)}–{time(l.pickupEnd)}, {sar(l.price)} <span className="was">{sar(l.originalPrice)}</span>
        </div>
        <div className="row" style={{ ['--gap' as string]: '8px', marginTop: 6 }}>
          <div className="meter" aria-hidden="true"><div style={{ width: `${(sold / l.quantityTotal) * 100}%` }} /></div>
          <span className="tiny muted num">{t('l.sold', { sold, total: l.quantityTotal })}</span>
        </div>
      </div>
      <span className={`status ${stateClass}`}>{t(`l.state.${st}` as TKey)}</span>
      <div className="queue-actions">
        {st !== 'ended' && (
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => nav(`/merchant/listings/${l.id}/edit`)}>{t('l.edit')}</button>
            {l.status === 'active' ? (
              <button className="btn btn-ghost btn-sm" onClick={() => { store.setListingStatus(l.id, 'paused'); toast(t('toast.paused')); }}><Icon name="pause" size={16} /> {t('l.pause')}</button>
            ) : (
              <button className="btn btn-ghost btn-sm" onClick={() => { store.setListingStatus(l.id, 'active'); toast(t('toast.resumed')); }}><Icon name="play" size={16} /> {t('l.resume')}</button>
            )}
            {!featured && l.status === 'active' && l.quantityLeft > 0 && (
              <button className="btn btn-secondary btn-sm" onClick={() => setFeature(true)}><Icon name="sparkle" size={16} /> {t('l.feature')}</button>
            )}
          </>
        )}
        <button className="btn btn-ghost btn-sm" onClick={() => { store.duplicateListing(l.id); toast(t('toast.duplicated')); }}><Icon name="copy" size={16} /> {t('l.duplicate')}</button>
        <button
          className="btn btn-ghost btn-sm"
          style={{ color: 'var(--tomato)' }}
          onClick={() => { if (hasOrders) toast(t('l.deleteBlocked'), 'error'); else if (store.deleteListing(l.id)) toast(t('toast.deleted')); }}
          aria-label={t('l.delete')}
        >
          <Icon name="trash" size={16} />
        </button>
      </div>
      {feature && (
        <ConfirmDialog
          title={t('l.feature')}
          body={t('l.featureConfirm', { fee: sar(data.settings.featuredFeePerDay) })}
          confirm={t('l.feature')}
          cancel={t('g.cancel')}
          onConfirm={() => { store.featureListing(l.id); toast(t('toast.featured', { fee: sar(data.settings.featuredFeePerDay) })); }}
          onClose={() => setFeature(false)}
        />
      )}
    </div>
  );
}

export function MerchantListings() {
  const { t } = useT();
  const now = useNow();
  const data = useApp((s) => s.data);
  const { merchant: m } = useMe();
  const [tab, setTab] = useState<'live' | 'past'>('live');
  if (!m) return null;
  const mine = data.listings.filter((l) => l.merchantId === m.id);
  const list = mine
    .filter((l) => (tab === 'live' ? listingState(l, now) !== 'ended' : listingState(l, now) === 'ended'))
    .sort((a, b) => (tab === 'live' ? ms(a.pickupStart) - ms(b.pickupStart) : ms(b.pickupStart) - ms(a.pickupStart)));
  return (
    <>
      <MerchantBanner />
      <div className="page-head">
        <h1>{t('l.title')}</h1>
        <div className="row wrap">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'live'} onClick={() => setTab('live')}>{t('l.tab.live')}</button>
            <button role="tab" aria-selected={tab === 'past'} onClick={() => setTab('past')}>{t('l.tab.past')}</button>
          </div>
          <Link className="btn btn-primary" to="/merchant/listings/new"><Icon name="plus" size={18} /> {t('m.newListing')}</Link>
        </div>
      </div>
      {list.length ? (
        <div className="card">{list.slice(0, 60).map((l) => <ListingRow key={l.id} listing={l} brandColor={m.brandColor} />)}</div>
      ) : (
        <Empty emoji="🧺" title={t('l.empty')} action={tab === 'live' ? <Link className="btn btn-primary" to="/merchant/listings/new">{t('m.newListing')}</Link> : undefined} />
      )}
    </>
  );
}

/* ---------------- Form ---------------- */

const pad = (n: number) => String(n).padStart(2, '0');
const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const toHM = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const onDay = (day: Date, hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
};

interface FormState {
  title: string; titleAr: string; description: string; descriptionAr: string; category: Listing['category']; emoji: string;
  originalPrice: string; discount: number; quantity: string; start: string; end: string; bestBefore: string;
  storage: Listing['storage']; allergens: Allergen[]; weight: string;
}

export function ListingFormPage() {
  const { id } = useParams();
  const { t, sar } = useT();
  const nav = useNavigate();
  const now = useNow();
  const data = useApp((s) => s.data);
  const { merchant: m } = useMe();
  const existing = id ? data.listings.find((l) => l.id === id && l.merchantId === m?.id) : undefined;
  const reserved = existing ? existing.quantityTotal - existing.quantityLeft : 0;
  const day = useMemo(() => (existing ? new Date(existing.pickupStart) : now), [existing?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const [f, setF] = useState<FormState>(() => {
    if (existing) {
      return {
        title: existing.title, titleAr: existing.titleAr, description: existing.description, descriptionAr: existing.descriptionAr,
        category: existing.category, emoji: existing.emoji, originalPrice: String(existing.originalPrice),
        discount: Math.round(discountOf(existing.originalPrice, existing.price) * 100) / 100, quantity: String(existing.quantityTotal),
        start: toHM(new Date(existing.pickupStart)), end: toHM(new Date(existing.pickupEnd)), bestBefore: toLocalInput(new Date(existing.bestBefore)),
        storage: existing.storage, allergens: existing.allergens, weight: String(existing.estWeightKg),
      };
    }
    const start = new Date(Math.ceil((now.getTime() + 15 * MIN) / (30 * MIN)) * 30 * MIN);
    const end = new Date(start.getTime() + 90 * MIN);
    return {
      title: '', titleAr: '', description: '', descriptionAr: '', category: m?.category ?? 'bakery', emoji: m?.logoEmoji && FOOD_EMOJI.includes(m.logoEmoji) ? m.logoEmoji : '🥐',
      originalPrice: '', discount: data.settings.defaultDiscount, quantity: '3', start: toHM(start), end: toHM(end),
      bestBefore: toLocalInput(new Date(end.getTime() + 12 * HOUR)), storage: 'ambient', allergens: [], weight: '0.3',
    };
  });
  const [tried, setTried] = useState(false);
  if (!m) return null;
  if (id && !existing) return <Empty emoji="🧺" title={t('offer.notFound')} />;

  const draft: ListingDraft = {
    title: f.title, titleAr: f.titleAr, description: f.description, descriptionAr: f.descriptionAr, category: f.category, emoji: f.emoji,
    originalPrice: Number(f.originalPrice), discount: f.discount, quantity: Number(f.quantity),
    pickupStart: onDay(day, f.start).toISOString(), pickupEnd: onDay(day, f.end).toISOString(),
    bestBefore: f.bestBefore ? new Date(f.bestBefore).toISOString() : '', storage: f.storage, allergens: f.allergens, estWeightKg: Number(f.weight),
  };
  const errors = validateListing(draft, data.settings, now, reserved);
  const shown = tried ? errors : {};
  const price = Number(f.originalPrice) > 0 ? priceAfterDiscount(Number(f.originalPrice), f.discount) : 0;
  const rate = data.settings.commissionRate;
  const errMsg = (k: keyof ListingDraft) => {
    const e = shown[k];
    if (!e) return null;
    return <span id={`e-${k}`} className="err">{t(`f.err.${e}` as TKey, { min: Math.round(data.settings.minDiscount * 100), n: reserved })}</span>;
  };
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) {
      toast(t('f.fixErrors'), 'error');
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const s = useApp.getState();
    if (existing) {
      s.updateListing(existing.id, draft);
      toast(t('toast.listingUpdated'));
    } else {
      s.createListing(draft);
      toast(t(m.verification.status === 'verified' ? 'toast.listingCreated' : 'toast.listingCreatedPending'));
    }
    nav('/merchant/listings');
  };

  return (
    <form onSubmit={submit} noValidate className="stack" style={{ maxWidth: 820, margin: '0 auto', ['--gap' as string]: '20px' }}>
      <MerchantBanner />
      <h1>{t(existing ? 'f.editTitle' : 'f.newTitle')}</h1>

      <section className="card pad-lg grid-form two">
        <h2 className="span2">{t('f.basics')}</h2>
        <div className="field">
          <label htmlFor="lt">{t('f.title')}</label>
          <input id="lt" className="input" value={f.title} onChange={(e) => set('title', e.target.value)} maxLength={60} aria-invalid={!!shown.title} aria-describedby={shown.title ? 'e-title' : undefined} />
          {errMsg('title')}
        </div>
        <div className="field">
          <label htmlFor="lta">{t('f.titleAr')}</label>
          <input id="lta" className="input" dir="rtl" lang="ar" value={f.titleAr} onChange={(e) => set('titleAr', e.target.value)} maxLength={60} />
        </div>
        <div className="field">
          <label htmlFor="ld">{t('f.description')}</label>
          <textarea id="ld" className="textarea" value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={240} />
        </div>
        <div className="field">
          <label htmlFor="lda">{t('f.descriptionAr')}</label>
          <textarea id="lda" className="textarea" dir="rtl" lang="ar" value={f.descriptionAr} onChange={(e) => set('descriptionAr', e.target.value)} maxLength={240} />
        </div>
        <div className="field">
          <label htmlFor="lc">{t('f.category')}</label>
          <select id="lc" className="select" value={f.category} onChange={(e) => set('category', e.target.value as Listing['category'])}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat.${c}` as TKey)}</option>)}
          </select>
        </div>
        <div className="field span2">
          <span className="label" id="emoji-l">{t('f.emoji')}</span>
          <div className="emoji-pick" role="group" aria-labelledby="emoji-l">
            {FOOD_EMOJI.map((x) => <button type="button" key={x} aria-pressed={f.emoji === x} onClick={() => set('emoji', x)}>{x}</button>)}
          </div>
        </div>
      </section>

      <section className="card pad-lg grid-form two">
        <h2 className="span2">{t('f.price')}</h2>
        <div className="field">
          <label htmlFor="lp">{t('f.originalPrice')}</label>
          <input id="lp" className="input num" type="number" inputMode="decimal" min={1} step="0.5" value={f.originalPrice} onChange={(e) => set('originalPrice', e.target.value)} aria-invalid={!!shown.originalPrice} aria-describedby={shown.originalPrice ? 'e-originalPrice' : undefined} />
          {errMsg('originalPrice')}
        </div>
        <div className="field">
          <label htmlFor="lq">{t('f.quantity')}</label>
          <input id="lq" className="input num" type="number" inputMode="numeric" min={Math.max(1, reserved)} max={50} value={f.quantity} onChange={(e) => set('quantity', e.target.value)} aria-invalid={!!shown.quantity} aria-describedby={shown.quantity ? 'e-quantity' : undefined} />
          {errMsg('quantity')}
        </div>
        <div className="field span2">
          <label htmlFor="lx" className="row between">
            <span>{t('f.discount')}</span>
            <span className="badge save num">−{Math.round(f.discount * 100)}%</span>
          </label>
          <input id="lx" className="range" type="range" min={0.05} max={0.9} step={0.05} value={f.discount} onChange={(e) => set('discount', Number(e.target.value))} aria-invalid={!!shown.discount} aria-describedby={shown.discount ? 'e-discount' : undefined} />
          {errMsg('discount')}
          {price > 0 && (
            <div className="calc">
              <span className="row" style={{ ['--gap' as string]: '10px' }}>{t('f.buyerPays')} <span className="price">{sar(price)}</span></span>
              <span className="small muted">{t('f.youGet', { payout: sar(merchantPayout(price, rate)), rate: Math.round(rate * 100) })}</span>
            </div>
          )}
        </div>
      </section>

      <section className="card pad-lg grid-form two">
        <h2 className="span2">{t('f.pickup')}</h2>
        <div className="field">
          <label htmlFor="ls">{t('f.pickupStart')}</label>
          <input id="ls" className="input num" type="time" value={f.start} onChange={(e) => set('start', e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="le">{t('f.pickupEnd')}</label>
          <input id="le" className="input num" type="time" value={f.end} onChange={(e) => set('end', e.target.value)} aria-invalid={!!shown.pickupEnd} aria-describedby={shown.pickupEnd ? 'e-pickupEnd' : undefined} />
          {errMsg('pickupEnd')}
        </div>
      </section>

      <section className="card pad-lg grid-form two">
        <h2 className="span2">{t('f.safety')}</h2>
        <div className="field">
          <label htmlFor="lb">{t('f.bestBefore')}</label>
          <input id="lb" className="input num" type="datetime-local" value={f.bestBefore} onChange={(e) => set('bestBefore', e.target.value)} aria-invalid={!!shown.bestBefore} aria-describedby={shown.bestBefore ? 'e-bestBefore' : undefined} />
          {errMsg('bestBefore')}
        </div>
        <div className="field">
          <label htmlFor="lst">{t('f.storage')}</label>
          <select id="lst" className="select" value={f.storage} onChange={(e) => set('storage', e.target.value as Listing['storage'])}>
            {STORAGES.map((s) => <option key={s} value={s}>{t(`storage.${s}` as TKey)}</option>)}
          </select>
        </div>
        <div className="field span2">
          <span className="label" id="al-l">{t('f.allergens')}</span>
          <div className="chips" style={{ flexWrap: 'wrap' }} role="group" aria-labelledby="al-l">
            {ALLERGENS.map((a) => (
              <button type="button" key={a} className="chip sm" aria-pressed={f.allergens.includes(a)} onClick={() => set('allergens', f.allergens.includes(a) ? f.allergens.filter((x) => x !== a) : [...f.allergens, a])}>
                {t(`allergen.${a}` as TKey)}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="lw">{t('f.weight')}</label>
          <input id="lw" className="input num" type="number" inputMode="decimal" step="0.05" min={0.01} value={f.weight} onChange={(e) => set('weight', e.target.value)} aria-invalid={!!shown.estWeightKg} aria-describedby={shown.estWeightKg ? 'e-estWeightKg' : 'lw-h'} />
          {errMsg('estWeightKg') ?? <span id="lw-h" className="help">{t('f.weightHelp')}</span>}
        </div>
      </section>

      <div className="form-actions">
        <Link className="btn btn-ghost" to="/merchant/listings">{t('f.cancel')}</Link>
        <button type="submit" className="btn btn-primary">{t(existing ? 'f.save' : 'f.publish')}</button>
      </div>
    </form>
  );
}
