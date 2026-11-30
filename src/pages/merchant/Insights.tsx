import { useApp } from '../../store/store';
import { useT } from '../../i18n';
import { useMe, useNow } from '../../hooks/useNow';
import { merchantInsights } from '../../domain/metrics';
import { Stat, Stars } from '../../components/bits';
import { Columns } from '../../components/Charts';
import { MerchantBanner } from './shared';

export function MerchantInsights() {
  const { t, sar, lang } = useT();
  const now = useNow();
  const data = useApp((s) => s.data);
  const { merchant: m } = useMe();
  if (!m) return null;
  const i = merchantInsights(data, m.id, now);
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const day = (d: Date) => d.toLocaleDateString(lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB', { weekday: 'short' });
  return (
    <div className="stack" style={{ ['--gap' as string]: '24px' }}>
      <MerchantBanner />
      <h1>{t('i.title')}</h1>
      <div className="stats">
        <Stat k={t('i.sellThrough')} v={pct(i.sellThrough)} n={t('i.sellThroughNote')} variant="impact" />
        <Stat k={t('i.noShow')} v={pct(i.noShowRate)} />
        <Stat k={t('i.rating')} v={i.rating.count ? i.rating.avg.toFixed(1) : '–'} n={i.rating.count ? <Stars value={i.rating.avg} size={14} /> : t('merchant.noRatings')} />
        <Stat k={t('i.items')} v={i.collectedUnits} n={`${i.collectedUnits} / ${i.listedUnits}`} />
      </div>
      <section className="card pad-lg">
        <h2 style={{ marginBottom: 8 }}>{t('i.week')}</h2>
        <Columns
          label={t('i.week')}
          highlightLast
          data={i.days.map((d, idx) => ({ label: idx === 6 ? t('g.today') : day(d.date), value: d.items, tip: `${idx === 6 ? t('g.today') : day(d.date)}: ${d.items}` }))}
        />
      </section>
      <section>
        <div className="section-head"><h2>{t('i.money')}</h2></div>
        <div className="stats three">
          <Stat k={t('i.gross')} v={sar(i.gross)} />
          <Stat k={t('i.commission')} v={sar(i.commission)} n={`${Math.round(data.settings.commissionRate * 100)}%`} />
          <Stat k={t('i.payout')} v={sar(i.payout)} variant="dark" />
        </div>
      </section>
    </div>
  );
}
