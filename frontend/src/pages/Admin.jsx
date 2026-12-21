import { useCallback, useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth, useClerk, UserButton } from '@clerk/react';
import { ArrowLeft, ArrowRight, Inbox, LoaderCircle, LogOut, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { BUSINESS_TYPES, PRODUCT_NAMES } from '../components/LeadModal';

const STATUSES = { new: 'Новая', in_progress: 'В работе', closed: 'Закрыта' };
const emailStates = { pending: 'Письмо ожидает отправки', accepted: 'Письмо принято к отправке', failed: 'Письмо не отправлено' };

const LeadRow = ({ lead, update, busy }) => <article className="admin-lead" data-testid={`admin-lead-${lead.id}`}><div className="lead-row-main"><div><span className="lead-date">{new Date(lead.created_at).toLocaleString('ru-RU')}</span><h3>{lead.company}</h3><p>{lead.name} · {BUSINESS_TYPES[lead.business_type]}</p></div><div className="lead-contact"><a href={`tel:${lead.phone}`} data-testid={`lead-phone-${lead.id}`}>{lead.phone}</a><a href={`mailto:${lead.email}`} data-testid={`lead-email-${lead.id}`}>{lead.email}</a></div><div className="lead-status"><label className="sr-only" htmlFor={`status-${lead.id}`}>Статус заявки {lead.company}</label><select id={`status-${lead.id}`} value={lead.status} disabled={busy} onChange={(e) => update(lead.id, e.target.value)} data-testid={`lead-status-${lead.id}`} className={`status-${lead.status}`}>{Object.entries(STATUSES).map(([key,label]) => <option value={key} key={key}>{label}</option>)}</select><span className={lead.notification_status === 'failed' ? 'notification-failed' : ''} data-testid={`lead-notification-${lead.id}`}>{emailStates[lead.notification_status]}</span></div></div>{(lead.product || lead.comment) && <details className="lead-detail" data-testid={`lead-details-${lead.id}`}><summary data-testid={`lead-details-toggle-${lead.id}`}>Подробности заявки{lead.product && ` · ${PRODUCT_NAMES[lead.product]}`}</summary><p>{lead.comment || 'Комментарий не указан.'}</p></details>}</article>;

const Leads = ({ api }) => {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => { setError(''); try { const result = await api(`/leads?${new URLSearchParams({ ...(status ? { status } : {}), search, page, limit: 20 })}`); if (!cancelled) setData(result); } catch (e) { if (!cancelled) setError(e.message); } }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [api, status, search, page, refresh]);
  const update = async (id, next) => { setBusy(id); try { await api(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) }); toast.success('Статус обновлён'); setRefresh(n => n + 1); } catch (e) { toast.error(e.message); } finally { setBusy(null); } };
  return <><div className="admin-stats" data-testid="admin-lead-counts">{Object.entries(STATUSES).map(([key,label]) => <button key={key} onClick={() => { setStatus(key); setPage(1); }} className={status === key ? 'selected' : ''} data-testid={`admin-count-${key}`}><span>{label}</span><strong>{data?.counts[key] ?? '—'}</strong></button>)}</div><div className="admin-toolbar"><div className="search-field"><Search size={17}/><input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Компания, имя, email или телефон" aria-label="Поиск заявок" data-testid="admin-search-input"/></div><select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} aria-label="Фильтр статуса" data-testid="admin-status-filter"><option value="">Все статусы</option>{Object.entries(STATUSES).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select><button className="icon-button" onClick={() => setRefresh(n => n+1)} aria-label="Обновить заявки" data-testid="admin-refresh-button"><RefreshCw size={18}/></button></div>{error ? <div className="form-error" role="alert" data-testid="admin-leads-error">{error}</div> : !data ? <div className="empty-state" data-testid="admin-leads-loading"><LoaderCircle className="spin"/> Загружаем заявки…</div> : data.items.length ? <div className="admin-leads-list">{data.items.map(lead => <LeadRow key={lead.id} lead={lead} update={update} busy={busy === lead.id}/>)}</div> : <div className="empty-state" data-testid="admin-leads-empty"><Inbox size={35}/><h3>{search || status ? 'Ничего не найдено' : 'Здесь появятся новые заявки'}</h3><p>{search || status ? 'Попробуйте изменить фильтры.' : 'Заявки с сайта сохраняются здесь автоматически.'}</p></div>}{data && <div className="pagination"><span data-testid="admin-total-count">Найдено: {data.total}</span><div><button className="icon-button" disabled={page === 1} onClick={() => setPage(p => p-1)} aria-label="Предыдущая страница" data-testid="admin-previous-page"><ArrowLeft size={17}/></button><span data-testid="admin-page-number">{page}</span><button className="icon-button" disabled={page*20 >= data.total} onClick={() => setPage(p => p+1)} aria-label="Следующая страница" data-testid="admin-next-page"><ArrowRight size={17}/></button></div></div>}</>;
};

const Users = ({ api, onRoleChange }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const load = useCallback(() => { setError(''); api('/users').then(setData).catch(e => setError(e.message)); }, [api]);
  useEffect(load, [load]);
  const change = async (id, role) => { setBusy(id); try { await api(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }); toast.success('Роль обновлена'); load(); onRoleChange(); } catch(e) { toast.error(e.message); } finally { setBusy(null); } };
  if(error) return <p className="form-error" data-testid="admin-users-error">{error}</p>;
  if(!data) return <p className="empty-state" data-testid="admin-users-loading">Загружаем пользователей…</p>;
  return <div className="users-list" data-testid="admin-users-list"><p className="muted">Доступ к заявкам есть только у администраторов.</p>{data.users.map(person => <div className="user-row" key={person.user_id} data-testid={`user-row-${person.user_id}`}><div><strong>{person.name || person.email || 'Пользователь'}</strong><span>{person.email}</span></div><select aria-label={`Роль ${person.email}`} value={person.role} disabled={busy === person.user_id} onChange={e => change(person.user_id,e.target.value)} data-testid={`user-role-${person.user_id}`}>{data.roles.map(role => <option key={role} value={role}>{role === 'admin' ? 'Администратор' : 'Пользователь'}</option>)}</select></div>)}</div>;
};

export default function Admin() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();
  const [member, setMember] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('leads');
  const api = useCallback(async (path, options = {}) => { const r = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api${path}`, { ...options, headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' } }); const data = await r.json(); if(!r.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Не удалось выполнить запрос'); return data; }, [getToken]);
  const loadMember = useCallback(() => { setError(''); if(isSignedIn) api('/me').then(setMember).catch(e => setError(e.message)); }, [api,isSignedIn]);
  useEffect(loadMember, [loadMember]);
  if(!isLoaded) return <div className="empty-state" data-testid="admin-auth-loading">Проверяем вход…</div>;
  if(!isSignedIn) return <Navigate to="/sign-in" replace/>;
  if(error) return <div className="empty-state" data-testid="admin-error"><p>{error}</p><button className="outline-button" onClick={loadMember} data-testid="admin-access-retry">Повторить</button></div>;
  if(!member) return <div className="empty-state" data-testid="admin-access-loading">Проверяем доступ…</div>;
  if(member.role !== 'admin') return <main className="access-denied container" data-testid="admin-access-denied"><ShieldCheck size={40}/><h1>Доступ ограничен</h1><p>Заявки доступны только администратору. Войдите с адресом, указанным владельцем сайта.</p><button className="outline-button" onClick={() => signOut({ redirectUrl: '/sign-in' })} data-testid="admin-switch-account">Войти с другим аккаунтом <ArrowRight size={17}/></button><Link to="/" data-testid="denied-home-link">На главную</Link></main>;
  return <main className="admin-page container" data-testid="admin-dashboard"><div className="admin-heading"><div><span className="eyebrow">РАБОЧЕЕ ПРОСТРАНСТВО</span><h1>Панель администратора</h1></div><div className="admin-account"><span data-testid="admin-current-email">{member.email}</span><div data-testid="admin-user-menu"><UserButton/></div><button className="icon-button" onClick={() => signOut({ redirectUrl: '/' })} aria-label="Выйти" data-testid="admin-sign-out"><LogOut size={19}/></button></div></div><div className="admin-tabs">{[['leads','Заявки'],['users','Пользователи']].map(([key,label]) => <button className={tab === key ? 'selected' : ''} key={key} onClick={() => setTab(key)} data-testid={`admin-tab-${key}`}>{label}</button>)}</div>{tab === 'leads' ? <Leads api={api}/> : <Users api={api} onRoleChange={loadMember}/>}</main>;
}
