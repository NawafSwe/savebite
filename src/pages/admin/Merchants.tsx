import { useState } from 'react';
import { useApp } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import type { Merchant, SafetyChecklist } from '../../domain/types';
import { Icon } from '../../components/Icon';
import { Empty, MerchantLogo, StatusChip } from '../../components/bits';
import { toast } from '../../store/toast';

const CHECKS: (keyof SafetyChecklist)[] = ['coldChain', 'labelling', 'handlerTraining', 'cleanPremises'];

function MerchantReview({ m }: { m: Merchant }) {
  const { t, loc, date } = useT();
  const s = useApp.getState();
  const complete = CHECKS.every((c) => m.verification.checklist[c]);
  return (
    <div className="queue-item" style={{ alignItems: 'flex-start' }}>
      <MerchantLogo m={m} />
      <div className="grow stack" style={{ ['--gap' as string]: '6px', minWidth: 220 }}>
        <div className="row wrap" style={{ ['--gap' as string]: '8px' }}>
          <strong>{loc(m, 'name')}</strong>
          <StatusChip status={m.verification.status} />
        </div>
        <div className="small muted">
          {t(`cat.${m.category}` as TKey)}, {loc(m, 'area')}, {t('card.km', { km: m.distanceKm })}.{' '}
          {t('a.licence', { no: m.verification.licenseNo })}. {t('a.joined', { date: date(m.joinedAt) })}
        </div>
        <ul className="tags" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {CHECKS.map((c) => (
            <li key={c} className={`tag ${m.verification.checklist[c] ? '' : 'warn'}`}>
              <span aria-hidden="true">{m.verification.checklist[c] ? '✓' : '✗'}</span> {t(`check.${c}` as TKey)}
            </li>
          ))}
        </ul>
        {!complete && <span className="err small"><Icon name="alert" size={15} style={{ display: 'inline', verticalAlign: -3 }} /> {t('a.checklistIncomplete')}</span>}
      </div>
      <div className="queue-actions">
        {m.verification.status !== 'verified' && (
          <button className="btn btn-primary btn-sm" disabled={!complete} title={complete ? undefined : t('a.checklistIncomplete')} onClick={() => { s.setMerchantStatus(m.id, 'verified'); toast(t('toast.approved', { name: loc(m, 'name') })); }}>
            <Icon name="check" size={16} /> {m.verification.status === 'suspended' ? t('a.reinstate') : t('a.approve')}
          </button>
        )}
        {m.verification.status !== 'suspended' && (
          <button className="btn btn-danger btn-sm" onClick={() => { s.setMerchantStatus(m.id, 'suspended'); toast(t('toast.suspended', { name: loc(m, 'name') })); }}>{t('a.suspend')}</button>
        )}
      </div>
    </div>
  );
}

export function AdminMerchants() {
  const { t } = useT();
  const merchants = useApp((s) => s.data.merchants);
  const [tab, setTab] = useState<'pending' | 'all'>('pending');
  const pending = merchants.filter((m) => m.verification.status === 'pending');
  const list = tab === 'pending' ? pending : merchants;
  return (
    <div className="stack" style={{ ['--gap' as string]: '20px' }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>{t('a.review.title')}</h1>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'pending'} onClick={() => setTab('pending')}>{t('a.review.pending')} ({pending.length})</button>
          <button role="tab" aria-selected={tab === 'all'} onClick={() => setTab('all')}>{t('a.review.all')} ({merchants.length})</button>
        </div>
      </div>
      {list.length ? <div className="card">{list.map((m) => <MerchantReview key={m.id} m={m} />)}</div> : <Empty emoji="✅" title={t('a.review.none')} />}
    </div>
  );
}
