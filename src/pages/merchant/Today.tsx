import { Link } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useT } from '../../i18n';
import { useMe, useNow } from '../../hooks/useNow';
import { merchantToday } from '../../domain/metrics';
import { listingState } from '../../domain/listing';
import { ms } from '../../domain/util';
import { Icon } from '../../components/Icon';
import { Stat } from '../../components/bits';
import { MerchantBanner, QueueItem } from './shared';
import { ListingRow } from './Listings';
import { VerifyCodeBox } from './Orders';

export function MerchantToday() {
  const { t, loc, sar } = useT();
  const now = useNow();
  const data = useApp((s) => s.data);
  const { merchant: m } = useMe();
  if (!m) return null;
  const k = merchantToday(data, m.id, now);
  const queue = data.orders
    .filter((o) => o.merchantId === m.id && (o.status === 'reserved' || o.status === 'ready'))
    .sort((a, b) => ms(a.snapshot.pickupStart) - ms(b.snapshot.pickupStart));
  const live = data.listings
    .filter((l) => l.merchantId === m.id && listingState(l, now) !== 'ended')
    .sort((a, b) => ms(a.pickupStart) - ms(b.pickupStart));

  return (
    <>
      <MerchantBanner />
      <div className="page-head">
        <h1>{t('m.today.title', { name: loc(m, 'name') })}</h1>
        <Link className="btn btn-primary" to="/merchant/listings/new"><Icon name="plus" size={18} /> {t('m.newListing')}</Link>
      </div>
      <div className="stats">
        <Stat k={t('m.stat.toCollect')} v={k.toCollect} variant="dark" />
        <Stat k={t('m.stat.collected')} v={k.collectedToday} />
        <Stat k={t('m.stat.payout')} v={sar(k.payoutToday)} n={t('m.stat.payoutNote', { rate: Math.round(data.settings.commissionRate * 100) })} variant="impact" />
        <Stat k={t('m.stat.items')} v={k.itemsToday} variant="impact" />
      </div>

      <section className="section" style={{ marginTop: 28 }}>
        <VerifyCodeBox merchantId={m.id} />
      </section>

      <section className="section">
        <div className="section-head"><h2>{t('m.next')}</h2><Link to="/merchant/orders" className="small">{t('nav.merchantOrders')}</Link></div>
        {queue.length ? (
          <div className="card">{queue.slice(0, 6).map((o) => <QueueItem key={o.id} order={o} brandColor={m.brandColor} />)}</div>
        ) : (
          <div className="card pad muted">{t('m.next.empty')}</div>
        )}
      </section>

      <section className="section">
        <div className="section-head"><h2>{t('m.active')}</h2><Link to="/merchant/listings" className="small">{t('nav.listings')}</Link></div>
        {live.length ? (
          <div className="card">{live.map((l) => <ListingRow key={l.id} listing={l} brandColor={m.brandColor} />)}</div>
        ) : (
          <div className="card pad row between wrap">
            <span className="muted">{t('m.active.empty')}</span>
            <Link className="btn btn-secondary btn-sm" to="/merchant/listings/new">{t('m.newListing')}</Link>
          </div>
        )}
      </section>
    </>
  );
}
