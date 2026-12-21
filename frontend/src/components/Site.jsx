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
const VK = () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.8 18.5C6.4 18.5 2.7 14.1 2.5 6.8h3.2c.1 5.4 2.5 7.6 4.4 8.1V6.8h3v4.6c1.9-.2 3.8-2.3 4.5-4.6h3c-.5 2.9-2.6 5-4.1 5.8 1.5.7 3.9 2.5 4.8 5.9h-3.3c-.7-2.2-2.5-3.9-4.9-4.2v4.2h-.3Z"/></svg>;
const YouTube = () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12c0 1.6.1 3.2.5 4.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.4-1.6.5-3.2.5-4.8s-.1-3.2-.5-4.8ZM9.8 15.3V8.7l5.8 3.3-5.8 3.3Z"/></svg>;
const SOCIALS = [['Telegram', 'https://t.me/', Telegram], ['ВКонтакте', 'https://vk.com/', VK], ['YouTube', 'https://youtube.com/', YouTube]];

export const Footer = ({ onLead }) => <footer className="rd-footer" id="contacts" data-testid="site-footer">
  <div className="rd-footer-inner">
    <Link to="/" className="rd-footer-brand" data-testid="footer-logo"><img src={LOGO_URL} alt=""/><span>RAMEN<br/>DEALERS<small>SOUTH</small></span></Link>
    <span className="rd-vr" aria-hidden="true"/>
    <nav className="rd-footer-nav" aria-label="Навигация в подвале"><NavItems onLead={onLead} prefix="footer-nav" pathname=""/></nav>
    <span className="rd-vr" aria-hidden="true"/>
    <div className="rd-socials">{SOCIALS.map(([name, href, Icon]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} data-testid={`social-${href.split('/')[2].split('.')[0]}`}><Icon/></a>)}</div>
    <div className="rd-footer-copy"><span>© {new Date().getFullYear()} Ramen Dealers. Все права защищены</span><span><Link to="/privacy" data-testid="privacy-link">Политика конфиденциальности</Link><Link to="/admin" aria-label="Вход для администратора" data-testid="admin-link"><Lock size={11}/></Link></span></div>
  </div>
</footer>;

