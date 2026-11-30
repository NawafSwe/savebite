import { Link } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import { pilotKpis } from '../../domain/metrics';
import { Icon } from '../../components/Icon';
import { MerchantLogo, Stat } from '../../components/bits';
import { HBars } from '../../components/Charts';
import { toast } from '../../store/toast';
import type { OrderStatus } from '../../domain/types';

export function AdminOverview() {
  const { t, sar, loc } = useT();
  const data = useApp((s) => s.data);
  const k = pilotKpis(data);
  const mById = new Map(data.merchants.map((m) => [m.id, m]));
  const statuses: OrderStatus[] = ['reserved', 'ready', 'collected', 'cancelled', 'no_show'];
  return (
    <div className="stack" style={{ ['--gap' as string]: '28px' }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div className="stack" style={{ ['--gap' as string]: '6px' }}>
          <h1>{t('a.title')}</h1>
          <p className="muted small" style={{ maxWidth: '70ch' }}>{t('a.lead')}</p>
        </div>
        <div className="head-action">
          <button className="btn btn-secondary" onClick={() => toast(t('toast.simulated', { n: useApp.getState().simulateActivity() }))}>
            <Icon name="sparkle" size={18} /> {t('a.simulate')}
          </button>
          <span className="tiny muted">{t('a.simulateHelp')}</span>
        </div>
      </div>

      <div className="stats">
        <Stat k={t('a.revenue')} v={sar(k.platformRevenue)} n={t('a.revenueNote', { commission: sar(k.commission), fees: sar(k.featuredFees) })} variant="dark" />
        <Stat k={t('a.gmv')} v={sar(k.gmv)} n={t('a.avgDiscount', { pct: Math.round(k.avgDiscount * 100) })} />
        <Stat k={t('a.payout')} v={sar(k.merchantPayout)} />
        <Stat k={t('a.collectionRate')} v={`${Math.round(k.collectionRate * 100)}%`} n={`${k.collected} / ${k.collected + k.byStatus.no_show}`} />
        <Stat k={t('a.meals')} v={k.meals} variant="impact" />
        <Stat k={t('a.kg')} v={t('impact.kgUnit', { kg: Math.round(k.kg) })} variant="impact" />
        <Stat k={t('a.savings')} v={sar(Math.round(k.buyerSavings))} variant="impact" />
        <Stat k={t('a.merchants')} v={k.verifiedMerchants} n={k.pendingMerchants ? <Link to="/admin/merchants">{t('a.pendingCount', { n: k.pendingMerchants })}</Link> : `${t('a.buyers')}: ${k.activeBuyers}`} />
      </div>

      <div className="grid-form two" style={{ gap: 20 }}>
        <section className="card pad-lg">
          <h2 style={{ marginBottom: 16 }}>{t('a.byStatus')}</h2>
          <HBars data={statuses.map((s) => ({ label: t(`status.${s}` as TKey), value: k.byStatus[s], display: String(k.byStatus[s]) }))} />
          <p className="tiny muted" style={{ marginTop: 14 }}>{t('a.orders')}: {k.orders}</p>
        </section>
        <section className="card pad-lg">
          <h2 style={{ marginBottom: 16 }}>{t('a.byMerchant')}</h2>
          <HBars data={[...k.byMerchant].filter((r) => r.gmv > 0).sort((a, b) => b.commission + b.fees - (a.commission + a.fees)).map((r) => ({ label: mById.get(r.merchantId) ? loc(mById.get(r.merchantId)!, 'name') : '', value: r.commission + r.fees, display: sar(Math.round((r.commission + r.fees) * 100) / 100) }))} />
        </section>
      </div>

      <section className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('a.col.outlet')}</th>
                <th className="end">{t('a.col.orders')}</th>
                <th className="end">{t('a.col.gmv')}</th>
                <th className="end">{t('a.col.commission')}</th>
                <th className="end">{t('a.col.fees')}</th>
              </tr>
            </thead>
            <tbody>
              {k.byMerchant.map((r) => {
                const m = mById.get(r.merchantId)!;
                return (
                  <tr key={r.merchantId}>
                    <td><span className="row" style={{ ['--gap' as string]: '10px' }}><MerchantLogo m={m} /> {loc(m, 'name')}</span></td>
                    <td className="end">{r.orders}</td>
                    <td className="end">{sar(r.gmv)}</td>
                    <td className="end">{sar(r.commission)}</td>
                    <td className="end">{sar(r.fees)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
