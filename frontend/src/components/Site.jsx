import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X, Lock } from 'lucide-react';

export const LOGO_URL = 'https://customer-assets-gfyr7b9c.emergentagent.net/job_design-to-site-41--5zpnnxwa/artifacts/2fc294a95180bb21_ramen_dealers_logo_white.webp';

export const Brand = () => <Link className="rd-brand" to="/" aria-label="Ramen Dealers South — главная" data-testid="header-logo"><img src={LOGO_URL} alt="Ramen Dealers"/><span className="rd-brand-name">RAMEN DEALERS<small>SOUTH</small></span></Link>;

const LINKS = [['Продукция', '/catalog', 'catalog'], ['О производстве', '/#production', 'production'], ['О компании', '/#about', 'about'], ['Сотрудничество', '/#partnership', 'partnership']];

const NavItems = ({ onLead, prefix, pathname, onPick }) => <>
  {LINKS.map(([title, href, key]) => <Link className={pathname === href ? 'active' : ''} to={href} key={key} onClick={onPick} data-testid={`${prefix}-${key}`}>{title}</Link>)}
  <button onClick={() => { onPick?.(); onLead(); }} data-testid={`${prefix}-contacts`}>Контакты</button>
</>;

export const Header = ({ onLead }) => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname, hash } = useLocation();
  useEffect(() => { setOpen(false); if (hash) { const t = setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 120); return () => clearTimeout(t); } window.scrollTo(0, 0); }, [pathname, hash]);
  useEffect(() => { const f = () => setScrolled(window.scrollY > 40); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => { const esc = (e) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, []);
  return <header className={`rd-header ${pathname === '/' ? 'rd-home-header' : ''} ${scrolled || open || pathname !== '/' ? 'is-solid' : 'is-top'}`} data-testid="site-header">
    <div className="rd-header-inner">
      <Brand/><span className="rd-header-divider" aria-hidden="true"/>
      <nav className="rd-nav" aria-label="Основная навигация"><NavItems onLead={onLead} prefix="nav" pathname={pathname}/></nav>
      <button className="rd-pill rd-header-cta" onClick={() => onLead()} data-testid="header-lead-button">Оставить заявку <ArrowRight/></button>
      <button className="rd-burger" aria-label={open ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={open} onClick={() => setOpen(!open)} data-testid="mobile-menu-toggle">{open ? <X/> : <Menu/>}</button>
    </div>
    {open && <nav className="rd-mobile-nav" aria-label="Мобильная навигация" data-testid="mobile-navigation"><NavItems onLead={onLead} prefix="mobile-nav" pathname={pathname} onPick={() => setOpen(false)}/><button className="rd-pill" onClick={() => { setOpen(false); onLead(); }} data-testid="mobile-lead-button">Оставить заявку <ArrowRight/></button></nav>}
  </header>;
};

const Telegram = () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.4 3.6 2.9 10.7c-1.1.4-1 1.9.1 2.2l4.5 1.4 1.7 5.4c.3.9 1.4 1.1 2 .4l2.5-2.4 4.7 3.4c.8.6 1.9.1 2.1-.8l3-14.6c.2-1.1-.9-2-2.1-1.5ZM9.6 14.2l8.6-7.4-7 8.6-.3 3-1.3-4.2Z"/></svg>;
const Max = () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.8C6.4 1.8 2 6.2 2 11.6c0 2.5.9 4.7 2.4 6.4l-.9 3.6c-.1.5.4.9.8.7l3.6-1.6c1.3.5 2.6.8 4.1.8 5.6 0 10-4.4 10-9.9S17.6 1.8 12 1.8Zm4.6 13.4h-1.8v-4.4l-2.1 3.2h-1.4l-2.1-3.2v4.4H7.4V7.8h1.7l2.9 4.4 2.9-4.4h1.7v7.4Z"/></svg>;
const WhatsApp = () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.4A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.7-.3Z"/></svg>;
const SOCIALS = [['Telegram', 'https://t.me/', Telegram, 'telegram'], ['Max', 'https://max.ru/', Max, 'max'], ['WhatsApp', 'https://wa.me/', WhatsApp, 'whatsapp']];

export const Footer = ({ onLead }) => <footer className="rd-footer" id="contacts" data-testid="site-footer">
  <div className="rd-footer-inner">
    <Link to="/" className="rd-footer-brand" data-testid="footer-logo"><img src={LOGO_URL} alt=""/><span>RAMEN<br/>DEALERS<small>SOUTH</small></span></Link>
    <span className="rd-vr" aria-hidden="true"/>
    <nav className="rd-footer-nav" aria-label="Навигация в подвале"><NavItems onLead={onLead} prefix="footer-nav" pathname=""/></nav>
    <span className="rd-vr" aria-hidden="true"/>
    <div className="rd-socials">{SOCIALS.map(([name, href, Icon, id]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} data-testid={`social-${id}`}><Icon/></a>)}</div>
    <div className="rd-footer-copy"><span>© {new Date().getFullYear()} Ramen Dealers. Все права защищены</span><span><Link to="/privacy" data-testid="privacy-link">Политика конфиденциальности</Link>{!process.env.PUBLIC_URL && <Link to="/admin" aria-label="Вход для администратора" data-testid="admin-link"><Lock size={11}/></Link>}</span></div>
  </div>
</footer>;

