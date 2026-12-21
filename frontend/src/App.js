import { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, Outlet } from 'react-router-dom';
import { SignIn, SignUp } from '@clerk/react';
import { Toaster } from './components/ui/sonner';
import ClerkAuthProvider from './components/auth/ClerkAuthProvider';
import { Header, Footer } from './components/Site';
import { LeadModal } from './components/LeadModal';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Admin from './pages/Admin';
import Privacy from './pages/Privacy';
import './App.css';
import './Landing.css';

const AuthPage = ({ signup = false }) => <main className="auth-page"><div className="auth-story"><span className="eyebrow">RAMEN DEALERS SOUTH</span><p>Хороший вкус.<br/>Надёжное<br/><em>партнёрство.</em></p><span className="auth-japanese" aria-hidden="true">信頼</span></div><div className="auth-form-column"><span className="eyebrow">ВХОД ДЛЯ АДМИНИСТРАТОРА</span><div data-testid={signup ? 'sign-up-widget' : 'sign-in-widget'}>{signup ? <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" forceRedirectUrl="/admin"/> : <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp forceRedirectUrl="/admin"/>}</div><p>Для доступа используйте адрес администратора,<br/>указанный при настройке сайта.</p></div></main>;

function Site() {
  const [selection, setSelection] = useState(null);
  const { pathname } = useLocation();
  const onLead = (product) => setSelection({ product, key: crypto.randomUUID() });
  return <><a className="skip-link" href="#main-content" data-testid="skip-content-link">К содержимому</a><Header onLead={onLead}/><div id="main-content" className={pathname === '/' ? '' : 'rd-page-offset'}><Routes><Route path="/" element={<Home onLead={onLead}/>}/><Route path="/catalog" element={<Catalog onLead={onLead}/>}/><Route element={<ClerkAuthProvider><Outlet/></ClerkAuthProvider>}><Route path="/admin" element={<Admin/>}/><Route path="/sign-in/*" element={<AuthPage/>}/><Route path="/sign-up/*" element={<AuthPage signup/>}/></Route><Route path="/privacy" element={<Privacy/>}/><Route path="*" element={<main className="empty-state not-found"><span className="eyebrow">404</span><h1 data-testid="not-found-title">Такой страницы нет</h1><Link to="/" className="outline-button" data-testid="not-found-home-link">На главную</Link></main>}/></Routes></div><Footer onLead={onLead}/><LeadModal selection={selection} onClose={() => setSelection(null)}/><Toaster theme="dark" position="bottom-right"/></>;
}

export default function App() {
  return <BrowserRouter basename={process.env.PUBLIC_URL || undefined}><Site/></BrowserRouter>;
}
