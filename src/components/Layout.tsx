import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp, meKey, storageStatus } from '../store/store';
import { useT, translate, fmtTime, type TKey } from '../i18n';
import type { AppNotification, Lang, Role } from '../domain/types';
import { Icon, LogoMark, type IconName } from './Icon';
import { Dialog, MerchantLogo, Toasts } from './bits';
import { useNow } from '../hooks/useNow';
import { HOUR, MIN } from '../domain/util';

export function notifText(n: AppNotification, lang: Lang): string {
  const p: Record<string, string> = { ...n.params };
  if (lang === 'ar') {
    if (p.titleAr) p.title = p.titleAr;
    if (p.merchantAr) p.merchant = p.merchantAr;
  }
  if (p.time) p.time = fmtTime(p.time, lang);
  return translate(lang, `notif.${n.kind}` as TKey, p);
}

function useUnread() {
  const session = useApp((s) => s.session);
  const notifications = useApp((s) => s.data.notifications);
  const me = meKey(session);
  if (!me) return 0;
  return notifications.filter((n) => !n.read && n.to.role === me.role && n.to.id === me.id).length;
}

const NAV: Record<Role, { to: string; key: TKey; icon: IconName; end?: boolean }[]> = {
  buyer: [
    { to: '/', key: 'nav.discover', icon: 'compass', end: true },
    { to: '/orders', key: 'nav.orders', icon: 'receipt' },
    { to: '/impact', key: 'nav.impact', icon: 'sprout' },
    { to: '/saved', key: 'nav.saved', icon: 'heart' },
  ],
  merchant: [
    { to: '/merchant', key: 'nav.today', icon: 'store', end: true },
    { to: '/merchant/orders', key: 'nav.merchantOrders', icon: 'receipt' },
    { to: '/merchant/listings', key: 'nav.listings', icon: 'list' },
    { to: '/merchant/insights', key: 'nav.insights', icon: 'chart' },
    { to: '/merchant/profile', key: 'nav.profile', icon: 'user' },
  ],
  admin: [
    { to: '/admin', key: 'nav.overview', icon: 'chart', end: true },
    { to: '/admin/merchants', key: 'nav.merchants', icon: 'store' },
    { to: '/admin/settings', key: 'nav.settings', icon: 'gear' },
  ],
};

function DemoClock() {
  const { t, time } = useT();
  const now = useNow();
  const offset = useApp((s) => s.clockOffsetMs);
  const { advanceClock, jumpToNextWindow, realTime } = useApp.getState();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const sim = Math.abs(offset) > MIN;
  return (
    <div className="rel" ref={ref}>
      <button className={`clock${sim ? ' sim' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`${t('clock.label')} ${time(now)}`}>
        <Icon name="clock" size={17} />
        <span className="num">{time(now)}</span>
      </button>
      {open && (
        <div className="popover">
          <div className="row between">
            <strong>{t('clock.label')}</strong>
            {sim && <span className="status pending">{t('clock.simulated')}</span>}
          </div>
          <p className="help" style={{ marginTop: 6 }}>{t('clock.help')}</p>
          <div className="grid2">
            <button className="btn btn-secondary btn-sm" onClick={() => advanceClock(15 * MIN)}>{t('clock.plus15')}</button>
            <button className="btn btn-secondary btn-sm" onClick={() => advanceClock(HOUR)}>{t('clock.plus60')}</button>
            <button className="btn btn-primary btn-sm" style={{ gridColumn: '1 / -1' }} onClick={() => { jumpToNextWindow(); }}>{t('clock.next')}</button>
            {sim && <button className="btn btn-ghost btn-sm" style={{ gridColumn: '1 / -1' }} onClick={() => realTime()}>{t('clock.real')}</button>}
          </div>
        </div>
      )}
    </div>
  );
}

function RoleMenu({ onClose }: { onClose: () => void }) {
  const { t, loc } = useT();
  const nav = useNavigate();
  const session = useApp((s) => s.session);
  const merchants = useApp((s) => s.data.merchants);
  const signIn = useApp((s) => s.signIn);
  const go = (to: string) => { onClose(); nav(to); };
  return (
    <Dialog title={t('chrome.switchRole')} onClose={onClose} sheet>
      <ul className="menu-list">
        <li>
          <button className={session.role === 'buyer' && session.buyerId === 'b_sara' ? 'current' : ''} onClick={() => { signIn({ role: 'buyer', buyerId: 'b_sara' }); go('/'); }}>
            <Icon name="compass" /> {t('role.buyer')}: {t('role.buyerName')}
          </button>
        </li>
        {merchants.slice(0, 8).map((m) => (
          <li key={m.id}>
            <button className={session.merchantId === m.id ? 'current' : ''} onClick={() => { signIn({ role: 'merchant', merchantId: m.id }); go('/merchant'); }}>
              <MerchantLogo m={m} /> <span className="grow">{t('role.merchant')}: {loc(m, 'name')}</span>
            </button>
          </li>
        ))}
        <li>
          <button className={session.role === 'admin' ? 'current' : ''} onClick={() => { signIn({ role: 'admin' }); go('/admin'); }}>
            <Icon name="chart" /> {t('role.admin')}
          </button>
        </li>
        <li><hr className="divider" /></li>
        <li>
          <button onClick={() => { useApp.getState().signOut(); go('/welcome'); }}>
            <Icon name="arrowBack" /> {t('chrome.signOut')}
          </button>
        </li>
      </ul>
    </Dialog>
  );
}

export function Header({ role }: { role: Role }) {
  const { t, lang } = useT();
  const setLang = useApp((s) => s.setLang);
  const unread = useUnread();
  const [menu, setMenu] = useState(false);
  const home = role === 'buyer' ? '/' : role === 'merchant' ? '/merchant' : '/admin';
  return (
    <header className="header">
      <div className="container">
        <Link to={home} className="logo" aria-label="SaveBite">
          <LogoMark className="logo-mark" />
          <span>SaveBite</span>
          {role !== 'buyer' && <small>{t(role === 'merchant' ? 'role.merchant' : 'role.admin')}</small>}
        </Link>
        <nav className="topnav" aria-label="Main">
          {NAV[role].map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>{t(n.key)}</NavLink>
          ))}
        </nav>
        <div className="header-tools">
          <DemoClock />
          <button className="lang-btn" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} lang={lang === 'en' ? 'ar' : 'en'} aria-label={t('chrome.language')}>
            <span className="lang-long">{t('chrome.language')}</span>
            <span className="lang-short" aria-hidden="true">{lang === 'en' ? 'ع' : 'EN'}</span>
          </button>
          <Link to="/notifications" className="icon-btn" aria-label={`${t('chrome.notifications')}${unread ? ` (${unread})` : ''}`}>
            <Icon name="bell" />
            {unread > 0 && <span className="dot">{unread > 9 ? '9+' : unread}</span>}
          </Link>
          <button className="icon-btn" onClick={() => setMenu(true)} aria-label={t('chrome.switchRole')}>
            <Icon name="menu" />
          </button>
        </div>
      </div>
      {menu && <RoleMenu onClose={() => setMenu(false)} />}
    </header>
  );
}

function TabBar() {
  const { t } = useT();
  return (
    <nav className="tabbar" aria-label="Main">
      {NAV.buyer.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end}>
          <Icon name={n.icon} size={22} />
          {t(n.key)}
        </NavLink>
      ))}
    </nav>
  );
}

function MerchantTabs() {
  const { t } = useT();
  return (
    <nav className="chips container" aria-label="Sections" style={{ paddingTop: 14, display: 'flex' }}>
      {NAV.merchant.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} className="chip sm" style={({ isActive }) => (isActive ? { background: 'var(--basil)', color: 'var(--white)', borderColor: 'var(--basil)' } : {})}>
          {t(n.key)}
        </NavLink>
      ))}
    </nav>
  );
}

function AdminTabs() {
  const { t } = useT();
  return (
    <nav className="chips container" aria-label="Sections" style={{ paddingTop: 14, display: 'flex' }}>
      {NAV.admin.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} className="chip sm" style={({ isActive }) => (isActive ? { background: 'var(--basil)', color: 'var(--white)', borderColor: 'var(--basil)' } : {})}>
          {t(n.key)}
        </NavLink>
      ))}
    </nav>
  );
}

export function Shell({ role, children }: { role: Role; children: ReactNode }) {
  const { t } = useT();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className={`app${role === 'buyer' ? ' has-tabbar' : ''}`}>
      <a href="#main" className="skip" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>{t('chrome.skip')}</a>
      <Header role={role} />
      {role === 'merchant' && <div className="mobile-only"><MerchantTabs /></div>}
      {role === 'admin' && <div className="mobile-only"><AdminTabs /></div>}
      {!storageStatus.ok && (
        <div className="container" style={{ paddingTop: 12 }}>
          <div className="banner error"><Icon name="alert" /> {t('chrome.storageWarning')}</div>
        </div>
      )}
      <main id="main" tabIndex={-1} style={{ outline: 'none' }}>
        <div className="container">{children}</div>
      </main>
      <footer className="footer">
        <div className="container row between wrap">
          <span className="demo-tag"><Icon name="alert" size={14} /> {t('chrome.demoTag')}</span>
          <span>SaveBite, BUS 200 Group 7, 2026</span>
        </div>
      </footer>
      {role === 'buyer' && <TabBar />}
      <Toasts />
    </div>
  );
}
