import { useRef, useState } from 'react';
import { useApp } from '../../store/store';
import { useT } from '../../i18n';
import type { Order } from '../../domain/types';
import { Dialog, StatusChip, tint } from '../../components/bits';
import { toast } from '../../store/toast';

export function CodeInput({ value, onChange, bad, idPrefix }: { value: string; onChange: (v: string) => void; bad?: boolean; idPrefix: string }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.padEnd(4, ' ').slice(0, 4).split('');
  const set = (i: number, d: string) => {
    const arr = value.padEnd(4, ' ').slice(0, 4).split('');
    arr[i] = d || ' ';
    onChange(arr.join('').replace(/\s+$/, ''));
  };
  return (
    <div className={`code-input${bad ? ' bad shake' : ''}`} key={bad ? 'bad' : 'ok'}>
      {digits.map((d, i) => (
        <input
          key={i}
          id={`${idPrefix}-${i}`}
          ref={(el) => { refs.current[i] = el; }}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          aria-label={`${i + 1}`}
          value={d.trim()}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '');
            if (v.length > 1) {
              onChange(v.slice(0, 4));
              refs.current[Math.min(3, v.length - 1)]?.focus();
              return;
            }
            set(i, v);
            if (v && i < 3) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !d.trim() && i > 0) refs.current[i - 1]?.focus();
          }}
        />
      ))}
    </div>
  );
}

export function CollectDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const { t, loc, sar } = useT();
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = useApp.getState().collect(order.id, code);
    if (r.ok) {
      toast(t('toast.collected', { amount: sar(r.payout) }));
      onClose();
    } else {
      setErr(r.error === 'outside_window' ? t('m.codeOutside') : t('m.codeWrong'));
    }
  };
  return (
    <Dialog title={t('m.confirmPickup')} onClose={onClose}>
      <form className="stack" onSubmit={submit} style={{ ['--gap' as string]: '18px' }}>
        <p className="muted">{order.quantity} × {loc(order.snapshot, 'title')}</p>
        <div className="field" style={{ alignItems: 'center' }}>
          <label htmlFor="cc-0">{t('m.codeTitle')}</label>
          <CodeInput idPrefix="cc" value={code} onChange={(v) => { setCode(v); setErr(null); }} bad={!!err} />
          {err && <span className="err" role="alert">{err}</span>}
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={code.length !== 4}>{t('m.codeConfirm')}</button>
      </form>
    </Dialog>
  );
}

export function CancelDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const { t } = useT();
  const [reason, setReason] = useState(t('m.cancelReason.default'));
  return (
    <Dialog title={t('m.cancelConfirm')} onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (useApp.getState().cancelAsMerchant(order.id, reason.trim())) toast(t('toast.mCancelled')); onClose(); }}>
        <div className="field">
          <label htmlFor="cr">{t('m.cancelReason')}</label>
          <input id="cr" className="input" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} />
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('g.back')}</button>
          <button type="submit" className="btn btn-danger">{t('m.cancelConfirm')}</button>
        </div>
      </form>
    </Dialog>
  );
}

export function QueueItem({ order, brandColor }: { order: Order; brandColor: string }) {
  const { t, loc, sar, time } = useT();
  const buyers = useApp((s) => s.data.buyers);
  const [collect, setCollect] = useState(false);
  const [cancel, setCancel] = useState(false);
  const buyer = buyers.find((b) => b.id === order.buyerId);
  const active = order.status === 'reserved' || order.status === 'ready';
  return (
    <div className="queue-item">
      <span className="o-emoji" style={{ background: tint(brandColor, 0.22) }} aria-hidden="true">{order.snapshot.emoji}</span>
      <div className="grow" style={{ minWidth: 180 }}>
        <div style={{ fontWeight: 700 }}>{order.quantity} × {loc(order.snapshot, 'title')}</div>
        <div className="small muted num">
          {buyer?.name}, {time(order.snapshot.pickupStart)}–{time(order.snapshot.pickupEnd)}, {sar(order.total)}
          {order.paymentMethod === 'demo_card' ? ` (${t('order.paid')})` : ''}
        </div>
      </div>
      <StatusChip status={order.status} />
      {active && (
        <div className="queue-actions">
          {order.status === 'reserved' && (
            <button className="btn btn-secondary btn-sm" onClick={() => { if (useApp.getState().markOrderReady(order.id)) toast(t('toast.ready')); }}>{t('m.markReady')}</button>
          )}
          <button className="btn btn-primary btn-sm" onClick={() => setCollect(true)}>{t('m.confirmPickup')}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setCancel(true)}>{t('m.cancel')}</button>
        </div>
      )}
      {collect && <CollectDialog order={order} onClose={() => setCollect(false)} />}
      {cancel && <CancelDialog order={order} onClose={() => setCancel(false)} />}
    </div>
  );
}

export function MerchantBanner() {
  const { t } = useT();
  const session = useApp((s) => s.session);
  const m = useApp((s) => s.data.merchants.find((x) => x.id === s.session.merchantId));
  if (!m || !session.merchantId) return null;
  if (m.verification.status === 'pending')
    return (
      <div className="banner warn" style={{ marginBottom: 20 }}>
        <span aria-hidden="true" style={{ fontSize: 22 }}>⏳</span>
        <div><strong>{t('m.pending.title')}</strong><p className="small">{t('m.pending.body')}</p></div>
      </div>
    );
  if (m.verification.status === 'suspended') return <div className="banner error" style={{ marginBottom: 20 }}>{t('m.suspended')}</div>;
  return null;
}
