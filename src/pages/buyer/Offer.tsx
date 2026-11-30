import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import { useMe, useNow } from '../../hooks/useNow';
import { isReservable, isVisibleToBuyers, listingState } from '../../domain/listing';
import { activeOrderFor } from '../../domain/orders';
import { merchantRating } from '../../domain/metrics';
import { round2 } from '../../domain/util';
import type { PaymentMethod, SafetyChecklist } from '../../domain/types';
import { Icon } from '../../components/Icon';
import { Empty, MerchantLogo, OfferCard, Plate, Stars } from '../../components/bits';
import { WindowBar } from '../../components/WindowBar';
import { toast } from '../../store/toast';

export function Offer() {
  const { id } = useParams();
  const { t, loc, sar, time, date } = useT();
  const nav = useNavigate();
  const now = useNow();
  const data = useApp((s) => s.data);
  const { session, buyer } = useMe();
  const [qty, setQty] = useState(1);
  const [pay, setPay] = useState<PaymentMethod>('pay_at_pickup');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const l = data.listings.find((x) => x.id === id);
  if (!l) return <Empty emoji="🍽️" title={t('offer.notFound')} action={<Link className="btn btn-secondary" to="/">{t('nav.discover')}</Link>} />;
  const m = data.merchants.find((x) => x.id === l.merchantId);
  const st = listingState(l, now);
  const reservable = isReservable(l, m, now);
  const max = Math.max(1, Math.min(l.quantityLeft, data.settings.maxPerOrder));
  const q = Math.min(qty, max);
  const total = round2(l.price * q);
  const saving = round2((l.originalPrice - l.price) * q);
  const existing = buyer ? activeOrderFor(data, buyer.id, l.id) : undefined;
  const rating = m ? merchantRating(data, m.id) : { avg: 0, count: 0 };
  const isFav = !!(buyer && m && buyer.favorites.includes(m.id));
  const more = data.listings.filter((x) => x.merchantId === l.merchantId && x.id !== l.id && isVisibleToBuyers(x, m, now)).slice(0, 3);

  const reason: TKey | null = !m || m.verification.status !== 'verified'
    ? 'offer.notReservable.unverified'
    : st === 'sold_out' ? 'offer.notReservable.sold_out'
    : st === 'ended' ? 'offer.notReservable.ended'
    : st === 'paused' ? 'offer.notReservable.paused'
    : null;

  const canReserve = session.role === 'buyer' && reservable && !existing && !busy;

  const doReserve = async () => {
    if (!canReserve) return;
    setError(null);
    if (pay === 'demo_card') {
      setBusy(true);
      await new Promise((r) => setTimeout(r, 1500));
      setBusy(false);
    }
    const r = useApp.getState().reserve(l.id, q, pay);
    if (r.ok) {
      toast(t('toast.reserved', { code: r.code }));
      nav(`/orders/${r.orderId}?new=1`);
    } else {
      const left = useApp.getState().data.listings.find((x) => x.id === l.id)?.quantityLeft ?? 0;
      setError(t(`reserve.error.${r.error}` as TKey, { merchant: m ? loc(m, 'name') : '', n: r.error === 'too_many' ? data.settings.maxPerOrder : left }));
    }
  };

  const checklist: (keyof SafetyChecklist)[] = ['coldChain', 'labelling', 'handlerTraining', 'cleanPremises'];
  const reserveLabel = busy ? t('offer.processing') : t('offer.reserve', { amount: sar(total) });

  return (
    <>
      <button className="btn btn-ghost btn-sm" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} style={{ marginBottom: 12, marginInlineStart: -12 }}>
        <Icon name="arrowBack" size={18} className="flip-rtl" /> {t('offer.back')}
      </button>
      <div className="detail">
        <div className="stack" style={{ ['--gap' as string]: '24px' }}>
          <Plate listing={l} merchant={m} now={now} large />
          <div className="stack" style={{ ['--gap' as string]: '10px' }}>
            <h1>{loc(l, 'title')}</h1>
            <div className="row wrap">
              <span className="price">{sar(l.price)}</span>
              <span className="was">{sar(l.originalPrice)}</span>
              <span className="save-line"><Icon name="sprout" size={16} /> {t('offer.youSave', { amount: sar(round2(l.originalPrice - l.price)) })}</span>
            </div>
          </div>
          <div className="card pad">
            <WindowBar start={l.pickupStart} end={l.pickupEnd} now={now} large />
          </div>
          <section className="stack" style={{ ['--gap' as string]: '10px' }}>
            <h2>{t('offer.inside')}</h2>
            <p style={{ maxWidth: '65ch' }}>{loc(l, 'description')}</p>
          </section>

          <section className="stack" style={{ ['--gap' as string]: '12px' }}>
            <h2>{t('offer.details')}</h2>
            <div className="facts">
              <div className="fact"><Icon name="clock" /><div><div className="k">{t('offer.bestBefore')}</div><div className="v num">{time(l.bestBefore)}, {date(l.bestBefore)}</div></div></div>
              <div className="fact"><Icon name={l.storage === 'chilled' ? 'snow' : l.storage === 'hot' ? 'flame' : 'box'} /><div><div className="k">{t('offer.storage')}</div><div className="v">{t(`storage.${l.storage}` as TKey)}</div></div></div>
              <div className="fact"><Icon name="alert" /><div><div className="k">{t('offer.allergens')}</div>
                <div className="v">{l.allergens.length ? <div className="tags" style={{ marginTop: 4 }}>{l.allergens.map((a) => <span key={a} className="tag warn">{t(`allergen.${a}` as TKey)}</span>)}</div> : t('offer.noAllergens')}</div></div></div>
              <div className="fact"><Icon name="scale" /><div><div className="k">{t('offer.weight')}</div><div className="v num">{t('impact.kgUnit', { kg: l.estWeightKg })}</div></div></div>
            </div>
            {m?.verification.status === 'verified' && (
              <div className="safety-box">
                <div className="row" style={{ fontWeight: 700, color: 'var(--basil-700)' }}><Icon name="shield" /> {t('offer.safety.verified')}</div>
                <ul>
                  {checklist.map((c) => m.verification.checklist[c] && <li key={c}><Icon name="check" size={18} style={{ color: 'var(--basil)' }} /> {t(`check.${c}` as TKey)}</li>)}
                </ul>
                <p className="tiny muted" style={{ marginTop: 10 }}>
                  {t('offer.safety.lastInspection', { date: date(m.verification.lastInspection) })}. {t('offer.safety.note')}
                </p>
              </div>
            )}
          </section>

          {m && (
            <section className="card pad">
              <div className="merchant-card">
                <MerchantLogo m={m} large />
                <div className="grow stack" style={{ ['--gap' as string]: '4px' }}>
                  <Link to={`/outlet/${m.id}`} style={{ fontWeight: 700, fontSize: 18 }}>{loc(m, 'name')}</Link>
                  <div className="row small muted" style={{ ['--gap' as string]: '6px' }}><Icon name="pin" size={15} /> {loc(m, 'address')}, {t('card.km', { km: m.distanceKm })} {t('merchant.from')}</div>
                  <div className="row small" style={{ ['--gap' as string]: '6px' }}>
                    {rating.count ? <><Stars value={rating.avg} size={15} /> <span className="muted num">{t('merchant.rating', { avg: rating.avg.toFixed(1), n: rating.count })}</span></> : <span className="muted">{t('merchant.noRatings')}</span>}
                  </div>
                </div>
                {buyer && (
                  <button className="heart" aria-pressed={isFav} aria-label={t(isFav ? 'merchant.unfavorite' : 'merchant.favorite')} onClick={() => useApp.getState().toggleFavorite(m.id)}>
                    <Icon name="heart" solid={isFav} />
                  </button>
                )}
              </div>
            </section>
          )}

          {more.length > 0 && m && (
            <section className="stack" style={{ ['--gap' as string]: '12px' }}>
              <h2>{t('offer.moreFrom', { merchant: loc(m, 'name') })}</h2>
              <div className="offer-grid">{more.map((x) => <OfferCard key={x.id} listing={x} merchant={m} now={now} />)}</div>
            </section>
          )}
        </div>

        <aside className="reserve-panel card pad-lg stack" aria-label={t('offer.reserveShort')}>
          {session.role !== 'buyer' ? (
            <div className="banner info"><Icon name="alert" /> {t('offer.mustBeBuyer')}</div>
          ) : existing ? (
            <>
              <div className="banner ok"><Icon name="check" /> {t('offer.already')}</div>
              <Link className="btn btn-primary btn-block" to={`/orders/${existing.id}`}>{t('offer.viewOrder')}</Link>
            </>
          ) : reason ? (
            <div className="banner warn"><Icon name="alert" /> {t(reason)}</div>
          ) : (
            <>
              <div className="row between">
                <span className="label">{t('offer.quantity')}</span>
                <div className="stepper">
                  <button onClick={() => setQty(Math.max(1, q - 1))} disabled={q <= 1} aria-label={t('offer.decrease')}><Icon name="minus" /></button>
                  <output aria-live="polite" className="num">{q}</output>
                  <button onClick={() => setQty(Math.min(max, q + 1))} disabled={q >= max} aria-label={t('offer.increase')}><Icon name="plus" /></button>
                </div>
              </div>
              <p className="help" style={{ marginTop: 6 }}>{t('offer.maxNote', { n: data.settings.maxPerOrder })}</p>
              <fieldset className="stack" style={{ border: 0, padding: 0, margin: '16px 0 0', ['--gap' as string]: '8px' }}>
                <legend className="label" style={{ marginBottom: 8 }}>{t('offer.payment')}</legend>
                {(['pay_at_pickup', 'demo_card'] as PaymentMethod[]).map((p) => (
                  <label key={p} className="pay-opt">
                    <input type="radio" name="pay" checked={pay === p} onChange={() => setPay(p)} />
                    <span>
                      <span style={{ fontWeight: 650, display: 'block' }}>{t(p === 'pay_at_pickup' ? 'offer.pay.atPickup' : 'offer.pay.demo')}</span>
                      <span className="help">{t(p === 'pay_at_pickup' ? 'offer.pay.atPickupNote' : 'offer.pay.demoNote')}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <hr className="divider" />
              <div className="total-row">
                <span className="label">{t('offer.total')}</span>
                <span className="price">{sar(total)}</span>
              </div>
              <div><span className="save-line">{t('order.saved', { amount: sar(saving) })}</span></div>
              {error && <div className="banner error" role="alert"><Icon name="alert" /> {error}</div>}
              <button className="btn btn-primary btn-block" onClick={doReserve} disabled={!canReserve} aria-busy={busy}>{reserveLabel}</button>
            </>
          )}
        </aside>
      </div>

      {session.role === 'buyer' && !existing && !reason && (
        <div className="sticky-reserve">
          <div className="grow">
            <div className="price" style={{ fontSize: 20 }}>{sar(total)}</div>
            <div className="tiny muted num">{q} × {sar(l.price)}</div>
          </div>
          <button className="btn btn-primary" onClick={doReserve} disabled={!canReserve}>{busy ? t('offer.processing') : t('offer.reserveShort')}</button>
        </div>
      )}
    </>
  );
}
