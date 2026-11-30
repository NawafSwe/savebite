import { useEffect, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, Link } from 'react-router-dom';
import { useApp } from './store/store';
import { useT } from './i18n';
import type { Role } from './domain/types';
import { Shell } from './components/Layout';
import { Welcome } from './pages/Welcome';
import { Discover } from './pages/buyer/Discover';
import { Offer } from './pages/buyer/Offer';
import { Orders, OrderDetail } from './pages/buyer/Orders';
import { Outlet } from './pages/buyer/Outlet';
import { Saved, Impact } from './pages/buyer/Impact';
import { Notifications } from './pages/Notifications';
import { MerchantToday } from './pages/merchant/Today';
import { MerchantListings, ListingFormPage } from './pages/merchant/Listings';
import { MerchantOrders } from './pages/merchant/Orders';
import { MerchantInsights } from './pages/merchant/Insights';
import { MerchantProfile, RegisterOutlet } from './pages/merchant/Profile';
import { AdminOverview } from './pages/admin/Overview';
import { AdminMerchants } from './pages/admin/Merchants';
import { AdminSettings } from './pages/admin/Settings';

function Guard({ role, children }: { role: Role; children: ReactNode }) {
  const session = useApp((s) => s.session);
  const data = useApp((s) => s.data);
  const valid =
    session.role === role &&
    (role !== 'buyer' || data.buyers.some((b) => b.id === session.buyerId)) &&
    (role !== 'merchant' || data.merchants.some((m) => m.id === session.merchantId));
  if (!valid) return <Navigate to="/welcome" replace />;
  return <Shell role={role}>{children}</Shell>;
}

function AnyRole({ children }: { children: ReactNode }) {
  const role = useApp((s) => s.session.role);
  if (!role) return <Navigate to="/welcome" replace />;
  return <Shell role={role}>{children}</Shell>;
}

function NotFound() {
  const { t } = useT();
  return (
    <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
      <h1>{t('g.notFound')}</h1>
      <p style={{ marginTop: 16 }}><Link to="/welcome">{t('g.goHome')}</Link></p>
    </div>
  );
}

export function App() {
  const lang = useApp((s) => s.lang);
  const tick = useApp((s) => s.tick);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [tick]);

  return (
    <HashRouter>
      <Routes>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/merchant/register" element={<AnyRoleOrNone><RegisterOutlet /></AnyRoleOrNone>} />

        <Route path="/" element={<Guard role="buyer"><Discover /></Guard>} />
        <Route path="/offer/:id" element={<AnyRole><Offer /></AnyRole>} />
        <Route path="/outlet/:id" element={<AnyRole><Outlet /></AnyRole>} />
        <Route path="/orders" element={<Guard role="buyer"><Orders /></Guard>} />
        <Route path="/orders/:id" element={<Guard role="buyer"><OrderDetail /></Guard>} />
        <Route path="/impact" element={<Guard role="buyer"><Impact /></Guard>} />
        <Route path="/saved" element={<Guard role="buyer"><Saved /></Guard>} />
        <Route path="/notifications" element={<AnyRole><Notifications /></AnyRole>} />

        <Route path="/merchant" element={<Guard role="merchant"><MerchantToday /></Guard>} />
        <Route path="/merchant/listings" element={<Guard role="merchant"><MerchantListings /></Guard>} />
        <Route path="/merchant/listings/new" element={<Guard role="merchant"><ListingFormPage /></Guard>} />
        <Route path="/merchant/listings/:id/edit" element={<Guard role="merchant"><ListingFormPage /></Guard>} />
        <Route path="/merchant/orders" element={<Guard role="merchant"><MerchantOrders /></Guard>} />
        <Route path="/merchant/insights" element={<Guard role="merchant"><MerchantInsights /></Guard>} />
        <Route path="/merchant/profile" element={<Guard role="merchant"><MerchantProfile /></Guard>} />

        <Route path="/admin" element={<Guard role="admin"><AdminOverview /></Guard>} />
        <Route path="/admin/merchants" element={<Guard role="admin"><AdminMerchants /></Guard>} />
        <Route path="/admin/settings" element={<Guard role="admin"><AdminSettings /></Guard>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </HashRouter>
  );
}

/** Register page works signed-out (from Welcome) or from any role; shows the merchant chrome. */
function AnyRoleOrNone({ children }: { children: ReactNode }) {
  return <Shell role="merchant">{children}</Shell>;
}
