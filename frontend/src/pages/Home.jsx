import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gem, Leaf, Cog, Handshake } from 'lucide-react';
import { useProducts, usePress, PriceOverlay, PriceHint } from './Catalog';
import { LOGO_URL } from '../components/Site';

const Hero = () => <section className="rd-hero" data-testid="hero-section">
  <div className="rd-hero-art" role="img" aria-label="Рамен с палочками на фоне красного солнца и пагоды"/>
  <div className="rd-steam rd-steam-1" aria-hidden="true"/><div className="rd-steam rd-steam-2" aria-hidden="true"/>
  <div className="rd-hero-content">
    <div className="rd-hero-brand"><img className="rd-hero-logo" src={LOGO_URL} alt="Логотип Ramen Dealers" data-testid="hero-logo"/><h1 data-testid="hero-title"><img src={`${process.env.PUBLIC_URL}/images/rd_title.webp`} alt="Ramen Dealers South" fetchPriority="high"/></h1></div>
    <p className="rd-hero-sub">Традиционные рецепты.<br/>Современные технологии.</p>
    <a href="#production" className="rd-brush" data-testid="hero-learn-more-button">Узнать больше <ArrowRight/></a>
  </div>
</section>;

const FEATURES = [[Gem, 'Высокое', 'качество'], [Leaf, 'Натуральный', 'состав'], [Cog, 'Собственное', 'производство']];

const Production = () => {
  const [more, setMore] = useState(false);
  return <section className={`rd-band rd-production ${more ? 'is-open' : ''}`} id="production" data-testid="production-section">
    <div className="rd-production-img" role="img" aria-label="Линия производства японской лапши"/>
    <div className="rd-production-text">
      <span className="rd-label">Производство</span>
      <div className="rd-heading-row"><h2>Японские технологии<br/>и контроль качества</h2><button className="rd-circle" onClick={() => setMore(!more)} aria-expanded={more} aria-label="Подробнее о производстве" data-testid="production-more-mobile-button"><ArrowRight/></button></div>
      <p className="rd-copy">Современное оборудование и традиционные рецептуры — идеальное сочетание для создания настоящей японской лапши.</p>
      {more && <p className="rd-copy rd-more" data-testid="production-more-text">От замеса теста до готовой лапши мы контролируем текстуру, толщину и стабильность каждой партии. Расскажите о ваших блюдах — подберём ассортимент и формат поставки.</p>}
      <button className="rd-pill rd-pill-sm" onClick={() => setMore(!more)} aria-expanded={more} data-testid="production-learn-more-button">{more ? 'Свернуть' : 'Узнать больше'} <ArrowRight/></button>
    </div>
    <ul className="rd-features">{FEATURES.map(([Icon, a, b]) => <li key={a} data-testid={`feature-${b}`}><span className="rd-feature-icon"><Icon strokeWidth={1.8}/></span><span>{a}<br/>{b}</span></li>)}</ul>
  </section>;
};

const Bowl = ({ product, onLead }) => {
  const { pressed, handlers } = usePress();
  return <div className="rd-bowl"><div className={`rd-bowl-visual rd-press ${pressed ? 'is-pressed' : ''}`} tabIndex={0} {...handlers} aria-label={`${product.name}: цена ${product.price} ₽ за ${product.unit}`} data-testid={`product-card-${product.id}`}><img src={product.image} alt={product.name} loading="lazy" draggable="false"/><span className="rd-bowl-badge rd-hint-dot" aria-hidden="true">₽</span><PriceOverlay product={product} onLead={onLead}/></div><span className="rd-bowl-name">{product.name}</span><button className="rd-touch-order" onClick={() => onLead(product.id)} data-testid={`product-touch-order-${product.id}`}>Заказать</button></div>;
};

const Bowls = ({ onLead }) => {
  const { products, error, loading, load } = useProducts();
  if (error) return <div className="rd-bowls-error" role="alert" data-testid="products-error">Не удалось загрузить каталог. <button className="rd-pill rd-pill-sm" onClick={load} data-testid="products-retry-button">Повторить <ArrowRight/></button></div>;
  return <div className="rd-bowls" data-testid="product-grid">{loading ? [0, 1, 2, 3].map(i => <div className="rd-bowl is-loading" key={i}/>) : products.map(p => <Bowl key={p.id} product={p} onLead={onLead}/>)}</div>;
};

const CatalogBand = ({ onLead }) => <section className="rd-band rd-catalog" id="products" data-testid="catalog-section">
  <div className="rd-catalog-text">
    <span className="rd-label">Каталог продукции</span>
    <h2>Разнообразие<br/>японской лапши</h2>
    <p className="rd-copy">Рамен, удон, соба и другие виды лапши<br/>для ресторанов, кафе и домашней кухни.</p>
    <PriceHint testid="home-price-hint"/>
    <Link to="/catalog" className="rd-pill rd-pill-sm" data-testid="full-catalog-button">Весь каталог <ArrowRight/></Link>
  </div>
  <Bowls onLead={onLead}/>
  <div className="rd-catalog-sakura" aria-hidden="true"/>
</section>;

const About = () => {
  const [more, setMore] = useState(false);
  return <section className="rd-band rd-about" id="about" data-testid="about-section">
    <div className="rd-about-img" role="img" aria-label="Японский замок у подножия гор и цветущая сакура"/>
    <div className="rd-about-text">
      <span className="rd-label">О компании</span>
      <h2>Традиции Японии.<br/>Качество сегодня.</h2>
      <p className="rd-copy">RAMEN DEALERS — это производство японской лапши, основанное на вековых традициях и современных технологиях.</p>
      {more && <p className="rd-copy rd-more" data-testid="about-more-text">Мы объединяем любовь к японской кухне и внимательный подход к производству — для ресторанов, кафе, магазинов и всех, кто ценит настоящий вкус.</p>}
      <button className="rd-pill rd-pill-sm" onClick={() => setMore(!more)} aria-expanded={more} data-testid="about-learn-more-button">{more ? 'Свернуть' : 'Узнать о нас'} <ArrowRight/></button>
    </div>
    <div className="rd-about-kanji" aria-hidden="true"><span>品質</span><i className="rd-hanko">麺</i></div>
  </section>;
};

const Partnership = ({ onLead }) => <section className="rd-band rd-partner" id="partnership" data-testid="partnership-section">
  <div className="rd-partner-text">
    <span className="rd-label">Сотрудничество</span>
    <h2>Выгодные условия<br/>для вашего бизнеса</h2>
    <p className="rd-copy">Поставки для ресторанов, кафе, магазинов<br/>и дистрибьюторов по всей России.</p>
  </div>
  <button className="rd-pill rd-partner-cta" onClick={() => onLead()} data-testid="partnership-lead-button">Стать партнёром <ArrowRight/></button>
  <div className="rd-partner-img" role="img" aria-label="Руки повара посыпают мукой свежую лапшу"/>
  <div className="rd-partner-mobile">
    <div className="rd-partner-brush"><Handshake strokeWidth={1.5}/><div><strong>Сотрудничество</strong><span>Выгодные условия<br/>для вашего бизнеса</span></div></div>
    <button className="rd-pill" onClick={() => onLead()} data-testid="partnership-mobile-lead-button">Стать партнёром <ArrowRight/></button>
  </div>
</section>;

export default function Home({ onLead }) {
  useEffect(() => {
    const nodes = document.querySelectorAll('.rd-band');
    const observer = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); observer.unobserve(e.target); } }), { threshold: 0.12 });
    nodes.forEach(n => { n.classList.add('rd-reveal'); observer.observe(n); });
    return () => observer.disconnect();
  }, []);
  return <main className="rd-home"><Hero/><Production/><CatalogBand onLead={onLead}/><About/><Partnership onLead={onLead}/></main>;
}
