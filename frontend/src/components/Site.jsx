import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X, Soup } from 'lucide-react';

export const Brand = ({ footer = false }) => <Link className="brand" to="/" aria-label="Ramen Dealers South — главная" data-testid={footer ? 'footer-logo' : 'header-logo'}><span className="brand-mark"><Soup strokeWidth={1.15}/><span>RAMEN</span></span><span className="brand-type">RAMEN DEALERS<small>S O U T H</small></span></Link>;

const links = [['Продукция', '/catalog', 'catalog'], ['О производстве', '/#production', 'production'], ['О компании', '/#about', 'about'], ['Сотрудничество', '/#partnership', 'partnership'], ['Контакты', '/#contacts', 'contacts']];

export const Header = ({ onLead }) => {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  useEffect(() => { setOpen(false); if (hash) { const t = setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 120); return () => clearTimeout(t); } window.scrollTo(0, 0); }, [pathname, hash]);
  useEffect(() => { const escape = (e) => { if (e.key === 'Escape') setOpen(false); }; window.addEventListener('keydown', escape); return () => window.removeEventListener('keydown', escape); }, []);
  return <header className="site-header"><div className="container header-inner"><Brand/><nav className="desktop-nav" aria-label="Основная навигация">{links.map(([title, href, key]) => <Link className={pathname === href ? 'active' : ''} to={href} key={key} data-testid={`nav-${key}`}>{title}</Link>)}</nav><button className="brush-button header-cta" onClick={() => onLead()} data-testid="header-lead-button">Оставить заявку <ArrowUpRight size={17}/></button><button className="mobile-toggle" aria-label={open ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)} data-testid="mobile-menu-toggle">{open ? <X/> : <Menu/>}</button></div>{open && <nav className="mobile-nav" id="mobile-nav" aria-label="Мобильная навигация" data-testid="mobile-navigation">{links.map(([title, href, key]) => <Link to={href} key={key} onClick={() => setOpen(false)} data-testid={`mobile-nav-${key}`}>{title}<ArrowUpRight size={18}/></Link>)}<button className="brush-button" onClick={() => { setOpen(false); onLead(); }} data-testid="mobile-lead-button">Оставить заявку <ArrowUpRight size={18}/></button></nav>}</header>;
};

export const Footer = ({ onLead }) => <footer className="site-footer" id="contacts"><div className="container"><div className="footer-main"><Brand footer/><div className="footer-message"><span className="eyebrow">ДАВАЙТЕ СОЗДАВАТЬ ВКУСНОЕ</span><p>Ваш следующий шаг —<br/>наша общая история.</p></div><button className="outline-button" onClick={() => onLead()} data-testid="footer-contact-button">Связаться с нами <ArrowUpRight size={17}/></button></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Ramen Dealers South</span><Link to="/privacy" data-testid="privacy-link">Обработка персональных данных</Link><Link to="/admin" data-testid="admin-link">Для администратора <ArrowUpRight size={12}/></Link></div></div></footer>;

export const SectionLabel = ({ number, children }) => <div className="section-label"><span>{children}</span><span className="section-number">/ {number}</span></div>;

export const Sakura = () => <svg className="sakura" viewBox="0 0 520 300" fill="none" aria-hidden="true"><path d="M520 24C407 46 424 98 341 115C280 128 249 180 184 187C120 194 97 234 35 243M427 75L370 30L324 22M341 115L326 64M280 145L216 100L165 92M184 187L156 151M445 66L451 134L493 162M235 165L242 229L205 263" stroke="#59514b" strokeWidth="5"/>{[[370,30],[326,64],[324,22],[216,100],[165,92],[156,151],[451,134],[493,162],[242,229],[205,263],[84,227],[290,140],[388,95]].map(([x,y],i) => <g key={i} transform={`translate(${x} ${y}) rotate(${i*27})`}>{[0,72,144,216,288].map(a => <ellipse key={a} cx="0" cy="-7" rx="5" ry="8" fill={i%3 ? '#a63b35' : '#c86761'} transform={`rotate(${a})`}/>)}<circle r="2.5" fill="#dbb68d"/></g>)}</svg>;
