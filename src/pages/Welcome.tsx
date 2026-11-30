import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../store/store';
import { useT } from '../i18n';
import { Icon, LogoMark } from '../components/Icon';
import { Dialog, MerchantLogo, Toasts } from '../components/bits';
import { SARA_ID } from '../domain/seed';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Welcome() {
  const { t, lang, loc } = useT();
  const nav = useNavigate();
  const merchants = useApp((s) => s.data.merchants);
  const { signIn, setLang, createBuyer } = useApp.getState();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [tried, setTried] = useState(false);
  const nameErr = tried && !name.trim();
  const emailErr = tried && !!email.trim() && !EMAIL.test(email.trim());

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!name.trim() || (email.trim() && !EMAIL.test(email.trim()))) return;
    createBuyer(name, email);
    nav('/');
  };

  return (
    <div className="welcome">
      <div className="welcome-top">
        <svg className="welcome-art" viewBox="0 0 520 420" aria-hidden="true">
          <circle cx="330" cy="250" r="190" fill="#0A4427" />
          <circle cx="330" cy="250" r="140" fill="#9BCB3C" />
          <text x="330" y="300" textAnchor="middle" fontSize="150">🥐</text>
          <text x="180" y="150" textAnchor="middle" fontSize="70">☕</text>
          <text x="470" y="120" textAnchor="middle" fontSize="60">🥗</text>
          <text x="455" y="390" textAnchor="middle" fontSize="64">🍞</text>
        </svg>
        <div className="container">
          <div className="row between">
            <div className="logo">
              <LogoMark className="logo-mark" />
              <span>SaveBite</span>
            </div>
            <button className="lang-btn" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} lang={lang === 'en' ? 'ar' : 'en'}>
              {t('chrome.language')}
            </button>
          </div>
          <h1>{t('welcome.title')}</h1>
          <p className="lead">{t('welcome.lead')}</p>
        </div>
      </div>

      <div className="container" style={{ flex: 1 }}>
        <div className="roles">
          <section className="role-card primary">
            <span className="ico"><Icon name="compass" size={26} /></span>
            <h2>{t('welcome.buyer.title')}</h2>
            <p className="muted">{t('welcome.buyer.body')}</p>
            <div className="actions">
              <button className="btn btn-primary btn-block" onClick={() => { signIn({ role: 'buyer', buyerId: SARA_ID }); nav('/'); }}>
                {t('welcome.buyer.continue')}
              </button>
              <button className="btn btn-secondary btn-block" onClick={() => setCreating(true)}>{t('welcome.buyer.create')}</button>
            </div>
          </section>

          <section className="role-card">
            <span className="ico"><Icon name="store" size={26} /></span>
            <h2>{t('welcome.merchant.title')}</h2>
            <p className="muted">{t('welcome.merchant.body')}</p>
            <div className="actions">
              <span className="small muted">{t('welcome.merchant.signInAs')}</span>
              <div className="merchant-pick">
                {merchants.slice(0, 3).map((m) => (
                  <button key={m.id} onClick={() => { signIn({ role: 'merchant', merchantId: m.id }); nav('/merchant'); }}>
                    <MerchantLogo m={m} /> {loc(m, 'name')}
                  </button>
                ))}
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => nav('/merchant/register')}>
                <Icon name="plus" size={18} /> {t('welcome.merchant.register')}
              </button>
            </div>
          </section>

          <section className="role-card">
            <span className="ico"><Icon name="chart" size={26} /></span>
            <h2>{t('welcome.admin.title')}</h2>
            <p className="muted">{t('welcome.admin.body')}</p>
            <div className="actions">
              <button className="btn btn-secondary btn-block" onClick={() => { signIn({ role: 'admin' }); nav('/admin'); }}>
                {t('welcome.admin.open')}
              </button>
            </div>
          </section>
        </div>

        <div className="evidence">
          <div><b>61.9%</b><span className="muted">{t('welcome.stat1')}</span></div>
          <div><b>71.4%</b><span className="muted">{t('welcome.stat2')}</span></div>
          <div><b>184 kg</b><span className="muted">{t('welcome.stat3')}</span></div>
        </div>
        <p className="tiny muted" style={{ marginBottom: 32 }}>{t('welcome.survey')} {t('chrome.demoTag')}.</p>
      </div>

      {creating && (
        <Dialog title={t('welcome.profile.title')} onClose={() => setCreating(false)} sheet>
          <form className="stack" onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="bn">{t('welcome.profile.name')}</label>
              <input id="bn" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" aria-invalid={nameErr} aria-describedby={nameErr ? 'bn-e' : undefined} />
              {nameErr && <span id="bn-e" className="err">{t('welcome.profile.nameError')}</span>}
            </div>
            <div className="field">
              <label htmlFor="be">{t('welcome.profile.email')}</label>
              <input id="be" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={emailErr} aria-describedby={emailErr ? 'be-e' : 'be-h'} />
              {emailErr ? <span id="be-e" className="err">{t('welcome.profile.emailError')}</span> : <span id="be-h" className="help">{t('welcome.profile.note')}</span>}
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setCreating(false)}>{t('welcome.profile.cancel')}</button>
              <button type="submit" className="btn btn-primary">{t('welcome.profile.submit')}</button>
            </div>
          </form>
        </Dialog>
      )}
      <Toasts />
    </div>
  );
}
