import { useState } from 'react';
import { ArrowRight, Check, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';

export const BUSINESS_TYPES = { restaurant: 'Ресторан', cafe: 'Кафе', shop: 'Магазин', distributor: 'Дистрибьютор', other: 'Другое' };
export const PRODUCT_NAMES = { ramen: 'Рамен', udon: 'Удон', soba: 'Соба', egg: 'Яичная лапша' };

export const LeadModal = ({ selection, onClose }) => <Dialog open={selection !== null} onOpenChange={(open) => !open && onClose()}><DialogContent className="lead-dialog" data-testid="lead-dialog"><LeadForm key={selection?.key} product={selection?.product} onClose={onClose}/></DialogContent></Dialog>;

const LeadForm = ({ product, onClose }) => {
  const [form, setForm] = useState({ name: '', company: '', phone: '', email: '', business_type: '', comment: '', consent: false, website: '' });
  const [requestId] = useState(() => crypto.randomUUID());
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (form.name.trim().length < 2 || form.company.trim().length < 2) { setError('Укажите имя и компанию — минимум 2 символа.'); return; }
    if (!/^[+\d()\s-]+$/.test(form.phone) || form.phone.replace(/\D/g, '').length < 7 || form.phone.replace(/\D/g, '').length > 15) { setError('Проверьте номер телефона: от 7 до 15 цифр.'); return; }
    setState('sending');
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/leads`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, request_id: requestId, product: product || null }) });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Проверьте заполнение полей и попробуйте ещё раз.');
      setState('success'); toast.success('Заявка принята');
    } catch (err) { setState('idle'); setError(err instanceof TypeError ? 'Не удалось связаться с сервером. Проверьте соединение и повторите отправку.' : err.message); }
  };
  if (state === 'success') return <div className="lead-success" data-testid="lead-success"><div className="success-mark"><Check size={34}/></div><span className="eyebrow">НАЧАЛО ВКУСНОГО СОТРУДНИЧЕСТВА</span><DialogTitle>Спасибо за заявку!</DialogTitle><DialogDescription>Мы получили ваше обращение. Свяжемся с вами по указанным контактам и обсудим детали.</DialogDescription><button className="outline-button" onClick={onClose} data-testid="lead-success-close">Отлично <ArrowRight size={17}/></button></div>;
  return <><span className="eyebrow">ДАВАЙТЕ ЗНАКОМИТЬСЯ</span><DialogTitle>Начнём сотрудничество</DialogTitle><DialogDescription>Расскажите немного о вашем бизнесе — обсудим ассортимент и условия поставки.</DialogDescription>{product && <div className="selected-product" data-testid="lead-selected-product">Вас интересует: <strong>{PRODUCT_NAMES[product]}</strong></div>}<form onSubmit={submit} className="lead-form" data-testid="lead-form"><div className="form-grid">{[['name','Ваше имя','Александр','text',100],['company','Компания','Название компании','text',160],['phone','Телефон','+7 (___) ___-__-__','tel',30],['email','Email','you@company.ru','email',254]].map(([name,label,placeholder,type,max]) => <label key={name}>{label} <span>*</span><input name={name} type={type} autoComplete={{name:'name',company:'organization',phone:'tel',email:'email'}[name]} value={form[name]} onChange={update} placeholder={placeholder} required maxLength={max} data-testid={`lead-${name}-input`}/></label>)}</div><label>Тип бизнеса <span>*</span><select name="business_type" required value={form.business_type} onChange={update} data-testid="lead-business-type-select"><option value="" disabled>Выберите тип бизнеса</option>{Object.entries(BUSINESS_TYPES).map(([key,value]) => <option value={key} key={key}>{value}</option>)}</select></label><label>Комментарий <span className="optional">необязательно</span><textarea name="comment" value={form.comment} onChange={update} placeholder="Какая лапша вас интересует? Есть ли вопросы?" maxLength={2000} rows="3" data-testid="lead-comment-input"/></label><label className="honeypot" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" name="website" value={form.website} onChange={update} data-testid="lead-website-input"/></label><label className="consent"><input type="checkbox" name="consent" checked={form.consent} onChange={update} required data-testid="lead-consent-checkbox"/><span>Согласен на обработку контактных данных для ответа на заявку. <Link to="/privacy" target="_blank" rel="noopener noreferrer" data-testid="lead-privacy-link">Подробнее</Link></span></label>{error && <p className="form-error" role="alert" data-testid="lead-error">{error}</p>}<button type="submit" className="solid-button" disabled={state === 'sending'} data-testid="lead-submit-button">{state === 'sending' ? <>Отправляем <LoaderCircle size={17} className="spin"/></> : <>Отправить заявку <ArrowRight size={18}/></>}</button></form></>;
};
