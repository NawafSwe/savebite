import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import { useMe, useNow } from '../../hooks/useNow';
import { canBuyerCancel } from '../../domain/orders';
import { round2 } from '../../domain/util';
import { REVIEW_TAGS, type Order, type ReviewTag } from '../../domain/types';
import { Icon } from '../../components/Icon';
import { ConfirmDialog, Empty, MerchantLogo, PickupCode, Stars, StatusChip, tint } from '../../components/bits';
import { WindowBar } from '../../components/WindowBar';
import { toast } from '../../store/toast';

const ACTIVE = (o: Order) => o.status === 'reserved' || o.status === 'ready';

export function Orders() {
  const { t, loc, sar, time, date } = useT();
  const data = useApp((s) => s.data);
  const { buyer } = useMe();
  const [tab, setTab] = useState<'active' | 'past'>('active');
  const mine = data.orders.filter((o) => o.buyerId === buyer?.id);
  const list = mine.filter((o) => (tab === 'active' ? ACTIVE(o) : !ACTIVE(o)));
  if (tab === 'active') list.sort((a, b) => a.snapshot.pickupStart.localeCompare(b.snapshot.pickupStart));
  const mById = new Map(data.merchants.map((m) => [m.id, m]));

  return (
    <>
      <div className="page-head">
        <h1>{t('orders.title')}</h1>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'active'} onClick={() => setTab('active')}>{t('orders.active')} ({mine.filter(ACTIVE).length})</button>
          <button role="tab" aria-selected={tab === 'past'} onClick={() => setTab('past')}>{t('orders.past')}</button>
        </div>
      </div>
      {list.length === 0 ? (
        <Empty emoji={tab === 'active' ? '🛍️' : '🧾'} title={t(tab === 'active' ? 'orders.empty.active' : 'orders.empty.past')} action={tab === 'active' ? <Link className="btn btn-primary" to="/">{t('orders.browse')}</Link> : undefined} />
      ) : (
        <div className="card" role="tabpanel">
          {list.map((o) => {
            const m = mById.get(o.merchantId);
            return (
              <Link key={o.id} to={`/orders/${o.id}`} className="order-row">
                <span className="o-emoji" style={{ background: tint(m?.brandColor ?? '#9BCB3C', 0.22) }} aria-hidden="true">{o.snapshot.emoji}</span>
                <div className="grow">
                  <div style={{ fontWeight: 700 }}>{o.quantity} × {loc(o.snapshot, 'title')}</div>
                  <div className="small muted num">{m ? loc(m, 'name') : ''}, {date(o.snapshot.pickupStart)} {time(o.snapshot.pickupStart)}–{time(o.snapshot.pickupEnd)}</div>
                </div>
                <div style={{ textAlign: 'end' }} className="stack" >
                  <StatusChip status={o.status} />
                  {ACTIVE(o) ? <div className="code-mini">{o.code}</div> : <div className="small num muted">{sar(o.total)}</div>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const { t, loc, sar, time } = useT();
  const now = useNow();
  const data = useApp((s) => s.data);
  const { buyer } = useMe();
  const [confirm, setConfirm] = useState(false);
  const o = data.orders.find((x) => x.id === id && x.buyerId === buyer?.id);
  if (!o) return <Empty emoji="🧾" title={t('order.notFound')} action={<Link className="btn btn-secondary" to="/orders">{t('orders.title')}</Link>} />;
  const m = data.merchants.find((x) => x.id === o.merchantId);
  const active = ACTIVE(o);
  const cutoff = data.settings.cancelCutoffMinutes;
  const cancellable = canBuyerCancel(o, cutoff, now);
  const saved = round2((o.unitOriginalPrice - o.unitPrice) * o.quantity);
  const steps: Order['status'][] = ['reserved', 'ready', 'collected'];
  const reached = o.status === 'collected' ? 2 : o.status === 'ready' ? 1 : 0;

  return (
    <div className="stack" style={{ maxWidth: 720, margin: '0 auto', ['--gap' as string]: '20px' }}>
      <Link to="/orders" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start', marginInlineStart: -12 }}><Icon name="arrowBack" size={18} className="flip-rtl" /> {t('orders.title')}</Link>

      {active ? (
        <section className="confirm-hero">
          <div className="row" style={{ justifyContent: 'center' }}>
            <StatusChip status={o.status} />
          </div>
          <h1 style={{ fontSize: 26 }}>{o.quantity} × {loc(o.snapshot, 'title')}</h1>
          <div className="small" style={{ opacity: 0.85 }}>{t('order.codeLabel')}</div>
          <PickupCode code={o.code} stamp={sp.get('new') === '1'} />
          <p style={{ fontWeight: 650 }}>{t('order.showCode')}</p>
        </section>
      ) : (
        <section className="card pad-lg stack" style={{ ['--gap' as string]: '10px' }}>
          <div className="row between wrap">
            <h1 style={{ fontSize: 26 }}>{o.quantity} × {loc(o.snapshot, 'title')}</h1>
            <StatusChip status={o.status} />
          </div>
          {o.status === 'collected' && <span className="save-line" style={{ alignSelf: 'flex-start' }}><Icon name="sprout" size={16} /> {t('order.saved', { amount: sar(saved) })}</span>}
          {o.status === 'cancelled' && <p className="muted">{o.cancelledBy === 'merchant' ? t('order.cancelledBy.merchant', { reason: o.cancelReason ?? '' }) : t('order.cancelledBy.buyer')}</p>}
          {o.status === 'no_show' && <p className="muted">{t('order.noShow')}</p>}
        </section>
      )}

      {o.status !== 'cancelled' && o.status !== 'no_show' && (
        <div className="card pad">
          <div className="progress" aria-label={t(`status.${o.status}` as TKey)}>
            {steps.map((s, i) => (
              <div key={s} style={{ display: 'contents' }}>
                {i > 0 && <div className={`bar ${i <= reached ? 'done' : ''}`} />}
                <div className={`step ${i <= reached ? 'done' : ''}`}>
                  <span className="dotc">{i <= reached && <Icon name="check" size={16} />}</span>
                  {t(`order.step.${s}` as TKey)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card pad stack">
        {m && (
          <div className="merchant-card">
            <MerchantLogo m={m} />
            <div className="grow">
              <div className="label">{t('order.where')}</div>
              <Link to={`/outlet/${m.id}`} style={{ fontWeight: 700 }}>{loc(m, 'name')}</Link>
              <div className="small muted">{loc(m, 'address')}, {t('card.km', { km: m.distanceKm })}</div>
            </div>
          </div>
        )}
        <hr className="divider" />
        <div>
          <div className="label" style={{ marginBottom: 4 }}>{t('order.when')}</div>
          <WindowBar start={o.snapshot.pickupStart} end={o.snapshot.pickupEnd} now={now} large />
        </div>
        <hr className="divider" />
        <div className="total-row">
          <span>{o.paymentMethod === 'demo_card' ? t('order.paid') : t('order.payAtPickup', { amount: sar(o.total) })}</span>
          <span className="price">{sar(o.total)}</span>
        </div>
        {active && <p className="help">{t('order.instructions')}</p>}
      </div>

      {active && (
        cancellable ? (
          <button className="btn btn-danger" style={{ alignSelf: 'flex-start' }} onClick={() => setConfirm(true)}>{t('order.cancel')}</button>
        ) : (
          <p className="help">{t('order.cancelClosed', { n: cutoff })}</p>
        )
      )}

      {o.status === 'collected' && <ReviewBox orderId={o.id} />}

      {confirm && (
        <ConfirmDialog
          title={t('order.cancel')}
          body={t('order.cancelConfirm')}
          confirm={t('order.cancelYes')}
          cancel={t('order.cancelKeep')}
          danger
          onConfirm={() => { if (useApp.getState().cancelAsBuyer(o.id)) toast(t('toast.cancelled')); }}
          onClose={() => setConfirm(false)}
        />
      )}
      <span className="sr-only">{time(now)}</span>
    </div>
  );
}

function ReviewBox({ orderId }: { orderId: string }) {
  const { t } = useT();
  const o = useApp((s) => s.data.orders.find((x) => x.id === orderId))!;
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<ReviewTag[]>([]);
  const [comment, setComment] = useState('');
  if (o.review) {
    return (
      <section className="card pad stack" style={{ ['--gap' as string]: '10px' }}>
        <h2>{t('order.rated')}</h2>
        <Stars value={o.review.stars} size={22} />
        <div className="tags">{o.review.tags.map((x) => <span key={x} className="tag">{t(`tag.${x}` as TKey)}</span>)}</div>
        {o.review.comment && <p className="muted">“{o.review.comment}”</p>}
      </section>
    );
  }
  return (
    <section className="card pad stack" style={{ ['--gap' as string]: '14px' }}>
      <h2>{t('order.rate')}</h2>
      <div className="rate-stars" role="radiogroup" aria-label={t('order.rate')}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} role="radio" aria-checked={stars === i} aria-label={t('stars.aria', { n: i })} className={i <= stars ? 'on' : ''} onClick={() => setStars(i)}>
            <Icon name="star" size={34} solid={i <= stars} />
          </button>
        ))}
      </div>
      <div className="chips" style={{ flexWrap: 'wrap' }}>
        {REVIEW_TAGS.map((x) => (
          <button key={x} className="chip sm" aria-pressed={tags.includes(x)} onClick={() => setTags(tags.includes(x) ? tags.filter((y) => y !== x) : [...tags, x])}>{t(`tag.${x}` as TKey)}</button>
        ))}
      </div>
      <div className="field">
        <label htmlFor="rc">{t('order.rate.comment')}</label>
        <textarea id="rc" className="textarea" maxLength={280} value={comment} onChange={(e) => setComment(e.target.value)} />
        <span className="help num" style={{ textAlign: 'end' }}>{comment.length}/280</span>
      </div>
      <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={!stars} onClick={() => {
        useApp.getState().review(orderId, { stars: stars as 1 | 2 | 3 | 4 | 5, tags, comment: comment.trim() || undefined });
        toast(t('toast.reviewed'));
      }}>{t('order.rate.submit')}</button>
    </section>
  );
}
