import { Link, useParams } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import { useMe, useNow } from '../../hooks/useNow';
import { filterAndSort, DEFAULT_FILTERS } from '../../domain/listing';
import { merchantRating } from '../../domain/metrics';
import { Icon } from '../../components/Icon';
import { Empty, MerchantLogo, OfferCard, Stars } from '../../components/bits';

export function Outlet() {
  const { id } = useParams();
  const { t, loc, date } = useT();
  const now = useNow();
  const data = useApp((s) => s.data);
  const { buyer } = useMe();
  const m = data.merchants.find((x) => x.id === id);
  if (!m) return <Empty emoji="🏪" title={t('g.notFound')} action={<Link className="btn btn-secondary" to="/">{t('nav.discover')}</Link>} />;
  const offers = filterAndSort(data.listings.filter((l) => l.merchantId === m.id), data.merchants, DEFAULT_FILTERS, now);
  const rating = merchantRating(data, m.id);
  const reviews = data.orders.filter((o) => o.merchantId === m.id && o.review).sort((a, b) => b.review!.at.localeCompare(a.review!.at)).slice(0, 6);
  const isFav = !!buyer?.favorites.includes(m.id);
  const names = new Map(data.buyers.map((b) => [b.id, b.id === 'b_sara' ? t('role.buyerName') : b.name]));

  return (
    <div className="stack" style={{ ['--gap' as string]: '28px' }}>
      <section className="card pad-lg">
        <div className="merchant-card" style={{ alignItems: 'flex-start' }}>
          <MerchantLogo m={m} large />
          <div className="grow stack" style={{ ['--gap' as string]: '6px' }}>
            <h1>{loc(m, 'name')}</h1>
            <p className="muted" style={{ maxWidth: '60ch' }}>{loc(m, 'description')}</p>
            <div className="row wrap small" style={{ ['--gap' as string]: '14px', marginTop: 6 }}>
              <span className="row" style={{ ['--gap' as string]: '5px' }}><Icon name="pin" size={16} /> {loc(m, 'address')}, {t('card.km', { km: m.distanceKm })} {t('merchant.from')}</span>
              <span className="row" style={{ ['--gap' as string]: '5px' }}><Icon name="phone" size={16} /> <span dir="ltr" className="num">{m.phone}</span></span>
              {m.verification.status === 'verified' && <span className="safety-mini"><Icon name="shield" size={16} /> {t('offer.safety.verified')}</span>}
            </div>
            <div className="row small" style={{ ['--gap' as string]: '6px' }}>
              {rating.count ? <><Stars value={rating.avg} /> <span className="muted num">{t('merchant.rating', { avg: rating.avg.toFixed(1), n: rating.count })}</span></> : <span className="muted">{t('merchant.noRatings')}</span>}
            </div>
          </div>
          {buyer && (
            <button className="heart" aria-pressed={isFav} aria-label={t(isFav ? 'merchant.unfavorite' : 'merchant.favorite')} onClick={() => useApp.getState().toggleFavorite(m.id)}>
              <Icon name="heart" solid={isFav} />
            </button>
          )}
        </div>
      </section>

      <section>
        <div className="section-head"><h2>{t('merchant.liveOffers')}</h2></div>
        {offers.length ? (
          <div className="offer-grid">{offers.map((l) => <OfferCard key={l.id} listing={l} merchant={m} now={now} />)}</div>
        ) : (
          <Empty emoji="🕰️" title={t('merchant.noLive')} />
        )}
      </section>

      {reviews.length > 0 && (
        <section>
          <div className="section-head"><h2>{t('merchant.reviews')}</h2></div>
          <div className="card">
            {reviews.map((o) => (
              <div key={o.id} className="order-row" style={{ alignItems: 'flex-start' }}>
                <div className="grow stack" style={{ ['--gap' as string]: '6px' }}>
                  <div className="row between">
                    <strong>{names.get(o.buyerId) ?? ''}</strong>
                    <span className="tiny muted">{date(o.review!.at)}</span>
                  </div>
                  <Stars value={o.review!.stars} size={15} />
                  {o.review!.comment && <p className="small">{o.review!.comment}</p>}
                  <div className="tags">{o.review!.tags.map((x) => <span key={x} className="tag">{t(`tag.${x}` as TKey)}</span>)}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
