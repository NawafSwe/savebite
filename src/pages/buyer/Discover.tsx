import { useMemo, useState } from 'react';
import { useApp } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import { useMe, useNow } from '../../hooks/useNow';
import { CATEGORIES, ALLERGENS, type Allergen, type Category } from '../../domain/types';
import { DEFAULT_FILTERS, filterAndSort, isVisibleToBuyers, type DiscoverFilters, type SortKey } from '../../domain/listing';
import { buyerImpact } from '../../domain/metrics';
import { Icon, LeafArt } from '../../components/Icon';
import { Empty, OfferCard } from '../../components/bits';

export function Discover() {
  const { t, sar } = useT();
  const now = useNow();
  const data = useApp((s) => s.data);
  const { buyer } = useMe();
  const [f, setF] = useState<DiscoverFilters>(DEFAULT_FILTERS);
  const [showAllergens, setShowAllergens] = useState(false);
  const mById = useMemo(() => new Map(data.merchants.map((m) => [m.id, m])), [data.merchants]);

  const results = filterAndSort(data.listings, data.merchants, f, now);
  const anyVisible = data.listings.some((l) => isVisibleToBuyers(l, mById.get(l.merchantId), now));
  const impact = buyer ? buyerImpact(data, buyer.id) : null;
  const filtered = f.category !== 'all' || f.query || f.openNow || f.excludeAllergens.length > 0;

  const toggleAllergen = (a: Allergen) =>
    setF((x) => ({ ...x, excludeAllergens: x.excludeAllergens.includes(a) ? x.excludeAllergens.filter((y) => y !== a) : [...x.excludeAllergens, a] }));

  return (
    <>
      <section className="hero-strip">
        <LeafArt className="leafy" />
        <div className="stack" style={{ ['--gap' as string]: '8px' }}>
          <h1>{t('discover.hello', { name: buyer?.id === 'b_sara' ? t('role.buyerName') : buyer?.name ?? '' })}</h1>
          <p className="lead">
            {impact && impact.meals > 0 ? (
              <span className="impact-line">{t('discover.impactLine', { meals: impact.meals, saved: sar(impact.saved) })}</span>
            ) : (
              t('discover.newLine')
            )}
          </p>
        </div>
        <div className="search">
          <Icon name="search" />
          <label htmlFor="q" className="sr-only">{t('discover.search')}</label>
          <input id="q" className="input" type="search" placeholder={t('discover.search')} value={f.query} onChange={(e) => setF({ ...f, query: e.target.value })} />
        </div>
      </section>

      <div className="filters">
        <div className="chips" role="group" aria-label={t('f.category')}>
          {(['all', ...CATEGORIES] as (Category | 'all')[]).map((c) => (
            <button key={c} className="chip" aria-pressed={f.category === c} onClick={() => setF({ ...f, category: c })}>
              {t(`cat.${c}` as TKey)}
            </button>
          ))}
        </div>
        <div className="filter-row">
          <label className="sr-only" htmlFor="sort">{t('discover.sort')}</label>
          <select id="sort" className="select inline" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value as SortKey })}>
            {(['soonest', 'discount', 'nearest', 'price'] as SortKey[]).map((s) => (
              <option key={s} value={s}>{t(`discover.sort.${s}` as TKey)}</option>
            ))}
          </select>
          <label className="toggle">
            <input type="checkbox" checked={f.openNow} onChange={(e) => setF({ ...f, openNow: e.target.checked })} />
            {t('discover.openNow')}
          </label>
          <button className="chip sm" aria-expanded={showAllergens} aria-pressed={f.excludeAllergens.length > 0} onClick={() => setShowAllergens((x) => !x)}>
            {t('discover.allergens')}{f.excludeAllergens.length ? ` (${f.excludeAllergens.length})` : ''}
          </button>
          <span className="muted small num" style={{ marginInlineStart: 'auto' }} aria-live="polite">{t('discover.count', { n: results.length })}</span>
        </div>
        {showAllergens && (
          <div className="chips" role="group" aria-label={t('discover.allergens')}>
            {ALLERGENS.map((a) => (
              <button key={a} className="chip sm" aria-pressed={f.excludeAllergens.includes(a)} onClick={() => toggleAllergen(a)}>
                {f.excludeAllergens.includes(a) && <Icon name="x" size={14} style={{ display: 'inline', marginInlineEnd: 4, verticalAlign: -2 }} />}
                {t(`allergen.${a}` as TKey)}
              </button>
            ))}
          </div>
        )}
      </div>

      {results.length > 0 ? (
        <div className="offer-grid">
          {results.map((l) => (
            <OfferCard key={l.id} listing={l} merchant={mById.get(l.merchantId)} now={now} />
          ))}
        </div>
      ) : !anyVisible ? (
        <Empty
          emoji="🌙"
          title={t('discover.ended.title')}
          body={t('discover.ended.body')}
          action={<button className="btn btn-secondary" onClick={() => useApp.getState().resetDemo()}><Icon name="refresh" size={18} /> {t('a.data.reset')}</button>}
        />
      ) : (
        <Empty
          emoji="🔎"
          title={t('discover.empty.title')}
          body={t('discover.empty.body')}
          action={filtered ? <button className="btn btn-secondary" onClick={() => setF(DEFAULT_FILTERS)}>{t('discover.empty.clear')}</button> : undefined}
        />
      )}
    </>
  );
}
