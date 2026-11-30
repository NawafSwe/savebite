import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp, meKey } from '../store/store';
import { useT, fmtTime } from '../i18n';
import { notifText } from '../components/Layout';
import { Empty } from '../components/bits';

export function Notifications() {
  const { t, lang, date } = useT();
  const session = useApp((s) => s.session);
  const all = useApp((s) => s.data.notifications);
  const me = meKey(session);
  const list = all.filter((n) => me && n.to.role === me.role && n.to.id === me.id);
  const unread = list.filter((n) => !n.read).length;

  // Mark as read shortly after viewing, so unread styling is visible first.
  useEffect(() => {
    if (!unread) return;
    const id = setTimeout(() => useApp.getState().markNotificationsRead(), 2500);
    return () => clearTimeout(id);
  }, [unread]);

  return (
    <div className="stack" style={{ maxWidth: 720, margin: '0 auto', ['--gap' as string]: '20px' }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>{t('notif.title')}</h1>
        {unread > 0 && <button className="btn btn-ghost btn-sm" onClick={() => useApp.getState().markNotificationsRead()}>{t('notif.markAll')}</button>}
      </div>
      {list.length === 0 ? (
        <Empty emoji="🔔" title={t('notif.empty')} />
      ) : (
        <div className="card">
          {list.slice(0, 60).map((n) => {
            const body = (
              <>
                <span className={`ndot ${n.read ? 'read' : ''}`} />
                <div className="grow">
                  <div style={{ fontWeight: n.read ? 500 : 700 }}>{notifText(n, lang)}</div>
                  <div className="tiny muted num">{date(n.at)}, {fmtTime(n.at, lang)}</div>
                </div>
              </>
            );
            return n.link ? (
              <Link key={n.id} to={n.link} className={`notif ${n.read ? '' : 'unread'}`}>{body}</Link>
            ) : (
              <div key={n.id} className={`notif ${n.read ? '' : 'unread'}`}>{body}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
