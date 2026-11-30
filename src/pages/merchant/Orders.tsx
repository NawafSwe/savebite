import { useState } from 'react';
import { useApp } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import { useMe } from '../../hooks/useNow';
import type { Order, OrderStatus } from '../../domain/types';
import { ms } from '../../domain/util';
import { Icon } from '../../components/Icon';
import { Empty } from '../../components/bits';
import { CodeInput, CollectDialog, MerchantBanner, QueueItem } from './shared';

export function VerifyCodeBox({ merchantId }: { merchantId: string }) {
  const { t, loc } = useT();
  const orders = useApp((s) => s.data.orders);
  const buyers = useApp((s) => s.data.buyers);
  const [code, setCode] = useState('');
  const [open, setOpen] = useState<Order | null>(null);
  const match = code.length === 4 ? orders.find((o) => o.merchantId === merchantId && o.code === code && (o.status === 'reserved' || o.status === 'ready')) : undefined;
  return (
    <div className="card pad row wrap" style={{ ['--gap' as string]: '20px' }}>
      <div className="grow" style={{ minWidth: 220 }}>
        <h3>{t('m.verifyTitle')}</h3>
        <p className="help" style={{ marginTop: 4 }}>{t('m.verifyHelp')}</p>
        {code.length === 4 && (
          <p className={match ? '' : 'err'} style={{ marginTop: 10, fontWeight: 650 }} role="status">
            {match
              ? t('m.verifyFound', { qty: match.quantity, title: loc(match.snapshot, 'title'), buyer: buyers.find((b) => b.id === match.buyerId)?.name ?? '' })
              : t('m.verifyNone', { code })}
          </p>
        )}
      </div>
      <CodeInput idPrefix="vc" value={code} onChange={setCode} />
      <button className="btn btn-primary" disabled={!match} onClick={() => match && setOpen(match)}>
        <Icon name="check" size={18} /> {t('m.confirmPickup')}
      </button>
      {open && <CollectDialog order={open} onClose={() => { setOpen(null); setCode(''); }} />}
    </div>
  );
}

const FILTERS: (OrderStatus | 'all')[] = ['all', 'reserved', 'ready', 'collected', 'cancelled', 'no_show'];

export function MerchantOrders() {
  const { t } = useT();
  const data = useApp((s) => s.data);
  const { merchant: m } = useMe();
  const [f, setF] = useState<OrderStatus | 'all'>('all');
  if (!m) return null;
  const mine = data.orders.filter((o) => o.merchantId === m.id);
  const list = mine
    .filter((o) => f === 'all' || o.status === f)
    .sort((a, b) => {
      const act = (o: Order) => (o.status === 'reserved' || o.status === 'ready' ? 0 : 1);
      return act(a) - act(b) || (act(a) === 0 ? ms(a.snapshot.pickupStart) - ms(b.snapshot.pickupStart) : b.createdAt.localeCompare(a.createdAt));
    });
  return (
    <>
      <MerchantBanner />
      <div className="page-head"><h1>{t('m.orders.title')}</h1></div>
      <VerifyCodeBox merchantId={m.id} />
      <div className="chips" style={{ margin: '20px 0 14px' }} role="group">
        {FILTERS.map((s) => (
          <button key={s} className="chip sm" aria-pressed={f === s} onClick={() => setF(s)}>
            {s === 'all' ? t('m.filter.all') : t(`status.${s}` as TKey)} ({s === 'all' ? mine.length : mine.filter((o) => o.status === s).length})
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="card">{list.slice(0, 80).map((o) => <QueueItem key={o.id} order={o} brandColor={m.brandColor} />)}</div>
      ) : (
        <Empty emoji="🧾" title={t('m.orders.empty')} />
      )}
    </>
  );
}
