import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Listing, Merchant, OrderStatus } from '../domain/types';
import { useT, type TKey } from '../i18n';
import { discountPct } from '../domain/pricing';
import { isFeatured, listingState } from '../domain/listing';
import { WindowBar } from './WindowBar';
import { Icon } from './Icon';
import { useToasts } from '../store/toast';

export function tint(hex: string, alpha = 0.2): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  // mix with white
  const mix = (c: number) => Math.round(c * alpha + 255 * (1 - alpha));
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export function Plate({ listing, merchant, now, large }: { listing: Listing; merchant?: Merchant; now: Date; large?: boolean }) {
  const { t } = useT();
  const pct = discountPct(listing.originalPrice, listing.price);
  const st = listingState(listing, now);
  return (
    <div className={large ? 'detail-plate' : 'plate'} style={{ background: tint(merchant?.brandColor ?? '#9BCB3C', 0.22) }}>
      <div className="disc-ring" />
      <span className="emoji" aria-hidden="true">{listing.emoji}</span>
      <div className="tl">
        <span className="badge save">−{pct}%</span>
        {isFeatured(listing, now) && <span className="badge feat">{t('card.featured')}</span>}
      </div>
      <div className="tr">
        {st === 'sold_out' ? (
          <span className="badge out">{t('card.soldOut')}</span>
        ) : st !== 'ended' ? (
          <span className={`badge ${listing.quantityLeft <= 2 ? 'low' : ''}`}>{t('card.left', { n: listing.quantityLeft })}</span>
        ) : null}
      </div>
    </div>
  );
}

export function OfferCard({ listing, merchant, now }: { listing: Listing; merchant?: Merchant; now: Date }) {
  const { loc, sar, t } = useT();
  const out = listing.quantityLeft <= 0;
  return (
    <Link to={`/offer/${listing.id}`} className={`offer${out ? ' is-out' : ''}`}>
      <Plate listing={listing} merchant={merchant} now={now} />
      <div className="offer-body">
        <div className="offer-title">{loc(listing, 'title')}</div>
        <div className="offer-meta">
          <span className="m-name">{merchant ? loc(merchant, 'name') : ''}</span>
          <span aria-hidden="true">•</span>
          <Icon name="pin" size={15} />
          <span className="num" style={{ flex: 'none' }}>{t('card.km', { km: merchant?.distanceKm ?? '–' })}</span>
        </div>
        <div className="row between">
          <div className="prices">
            <span className="price">{sar(listing.price)}</span>
            <span className="was">{sar(listing.originalPrice)}</span>
          </div>
          {merchant?.verification.status === 'verified' && (
            <span className="safety-mini" title={t('offer.safety.verified')}>
              <Icon name="shield" size={16} />
              <span className="sr-only">{t('offer.safety.verified')}</span>
            </span>
          )}
        </div>
        <WindowBar start={listing.pickupStart} end={listing.pickupEnd} now={now} />
      </div>
    </Link>
  );
}

export function StatusChip({ status }: { status: OrderStatus | 'pending' | 'verified' | 'suspended' }) {
  const { t } = useT();
  const key = (['pending', 'verified', 'suspended'].includes(status) ? `r.status.${status}` : `status.${status}`) as TKey;
  return <span className={`status ${status}`}>{t(key)}</span>;
}

export function Stat({ k, v, n, variant }: { k: string; v: ReactNode; n?: ReactNode; variant?: 'impact' | 'dark' }) {
  return (
    <div className={`stat ${variant ?? ''}`}>
      <span className="k">{k}</span>
      <span className="v">{v}</span>
      {n && <span className="n">{n}</span>}
    </div>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const { t } = useT();
  return (
    <span className="stars" role="img" aria-label={t('stars.aria', { n: value })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star" size={size} solid={i <= Math.round(value)} />
      ))}
    </span>
  );
}

export function PickupCode({ code, stamp }: { code: string; stamp?: boolean }) {
  return (
    <div className={`pickup-code${stamp ? ' stamp' : ''}`} aria-label={code.split('').join(' ')}>
      {code.split('').map((c, i) => (
        <span key={i} aria-hidden="true">{c}</span>
      ))}
    </div>
  );
}

export function Dialog({ title, onClose, children, sheet }: { title: string; onClose: () => void; children: ReactNode; sheet?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useT();
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>('input, button:not(.dialog-x), select, textarea, [href]');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const els = Array.from(ref.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea'));
        if (!els.length) return;
        const f = els[0];
        const l = els[els.length - 1];
        if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); }
        else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus(); };
  }, [onClose]);
  return (
    <div className={`scrim${sheet ? ' sheet' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="row between" style={{ marginBottom: 14 }}>
          <h2>{title}</h2>
          <button className="icon-btn dialog-x" onClick={onClose} aria-label={t('g.close')} style={{ color: 'var(--ink-2)' }}>
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, body, confirm, cancel, danger, onConfirm, onClose }: {
  title: string; body?: ReactNode; confirm: string; cancel: string; danger?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      {body && <div className="muted" style={{ marginBottom: 20 }}>{body}</div>}
      <div className="form-actions">
        <button className="btn btn-ghost" onClick={onClose}>{cancel}</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => { onConfirm(); onClose(); }}>{confirm}</button>
      </div>
    </Dialog>
  );
}

export function Toasts() {
  const { toasts, dismiss } = useToasts();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((x) => (
        <div key={x.id} className={`toast ${x.tone === 'error' ? 'error' : ''}`} onClick={() => dismiss(x.id)}>
          {x.tone === 'ok' && <Icon name="check" className="tick" />}
          {x.tone === 'error' && <Icon name="alert" />}
          <span>{x.text}</span>
        </div>
      ))}
    </div>
  );
}

export function MerchantLogo({ m, large }: { m: Pick<Merchant, 'logoEmoji' | 'brandColor'>; large?: boolean }) {
  return (
    <span className={`m-logo${large ? ' lg' : ''}`} style={{ background: tint(m.brandColor, 0.25) }} aria-hidden="true">
      {m.logoEmoji}
    </span>
  );
}

export function Empty({ emoji, title, body, action }: { emoji: string; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="card empty">
      <span className="big" aria-hidden="true">{emoji}</span>
      <h3>{title}</h3>
      {body && <p className="muted" style={{ maxWidth: '46ch' }}>{body}</p>}
      {action}
    </div>
  );
}
