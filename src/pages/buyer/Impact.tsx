import { Link } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useT } from '../../i18n';
import { useMe, useNow } from '../../hooks/useNow';
import { buyerImpact } from '../../domain/metrics';
import { isVisibleToBuyers } from '../../domain/listing';
import { Empty, MerchantLogo, Stat } from '../../components/bits';

export function Impact() {
  const { t, sar } = useT();
  const data = useApp((s) => s.data);
  const { buyer } = useMe();
  const i = buyerImpact(data, buyer!.id);
  return (
    <div className="stack" style={{ ['--gap' as string]: '24px' }}>
      <h1>{t('impact.title')}</h1>
      <div className="stats">
        <Stat k={t('impact.meals')} v={i.meals} variant="impact" />
        <Stat k={t('impact.kg')} v={t('impact.kgUnit', { kg: i.kg })} variant="impact" />
        <Stat k={t('impact.saved')} v={sar(i.saved)} variant="impact" />
        <Stat k={t('impact.orders')} v={i.orders} />
      </div>
      {i.orders === 0 && <p className="muted">{t('impact.empty')}</p>}
      <p className="tiny muted">{t('impact.note')}</p>
      <div className="banner ok" style={{ maxWidth: 720 }}>
        <span aria-hidden="true" style={{ fontSize: 24 }}>🌱</span>
        <p>{t('impact.context')}</p>
      </div>
      <FavoriteList title={t('impact.favorites')} />
    </div>
  );
}

export function Saved() {
  const { t } = useT();
  return (
    <div className="stack" style={{ ['--gap' as string]: '20px' }}>
      <h1>{t('saved.title')}</h1>
      <FavoriteList />
    </div>
  );
}

function FavoriteList({ title }: { title?: string }) {
  const { t, loc } = useT();
  const now = useNow();
  const data = useApp((s) => s.data);
  const { buyer } = useMe();
  const favs = data.merchants.filter((m) => buyer?.favorites.includes(m.id));
  if (!favs.length) return title ? null : <Empty emoji="🤍" title={t('saved.empty')} action={<Link className="btn btn-primary" to="/">{t('orders.browse')}</Link>} />;
  return (
    <section>
      {title && <div className="section-head"><h2>{title}</h2></div>}
      <div className="card">
        {favs.map((m) => {
          const live = data.listings.filter((l) => l.merchantId === m.id && isVisibleToBuyers(l, m, now) && l.quantityLeft > 0).length;
          return (
            <Link key={m.id} to={`/outlet/${m.id}`} className="order-row">
              <MerchantLogo m={m} />
              <div className="grow">
                <div style={{ fontWeight: 700 }}>{loc(m, 'name')}</div>
                <div className="small muted">{loc(m, 'area')}, {t('card.km', { km: m.distanceKm })}</div>
              </div>
              <span className={`status ${live ? 'collected' : 'cancelled'}`}>{t('merchant.liveOffers')}: {live}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
