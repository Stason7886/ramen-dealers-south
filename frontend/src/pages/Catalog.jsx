import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { SectionLabel } from '../components/Site';

export const useProducts = () => {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = () => { setError(false); setLoading(true); fetch(`${process.env.REACT_APP_BACKEND_URL}/api/products`).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(data => setProducts(data.products)).catch(() => setError(true)).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);
  return { products, error, loading, load };
};

export const ProductCard = ({ product, onLead, detailed = false }) => <article className={`product-card ${detailed ? 'detailed' : ''}`} data-testid={`product-card-${product.id}`}><button className="product-visual" onClick={() => onLead(product.id)} aria-label={`Узнать условия: ${product.name}`} data-testid={`product-image-${product.id}`}><img src={product.image} alt={`${product.name} — пример подачи`} loading="lazy"/><span className="product-kanji" aria-hidden="true">{product.japanese}</span><span className="product-arrow"><ArrowUpRight size={22}/></span></button><div className="product-details"><div className="product-heading"><h3>{product.name}</h3><span>{product.japanese}</span></div>{detailed ? <><span className="product-category">{product.category}</span><p>{product.description}</p><div className="product-use">{product.use}</div><button className="text-button" onClick={() => onLead(product.id)} data-testid={`product-request-${product.id}`}>Запросить условия <ArrowUpRight size={17}/></button></> : <p>{product.category}</p>}</div></article>;

export const ProductGrid = ({ onLead, detailed = false, filter = 'all' }) => {
  const { products, error, loading, load } = useProducts();
  if (error) return <div className="empty-state" role="alert" data-testid="products-error">Не удалось загрузить каталог.<button className="text-button" onClick={load} data-testid="products-retry-button">Попробовать снова <ArrowRight size={16}/></button></div>;
  if (loading) return <div className="catalog-loading" data-testid="products-loading">Загружаем ассортимент…</div>;
  return <div className={`product-grid ${detailed ? 'catalog-grid' : ''}`} data-testid="product-grid">{products.filter(p => filter === 'all' || p.category === filter).map(product => <ProductCard key={product.id} product={product} onLead={onLead} detailed={detailed}/>)}</div>;
};

export const CatalogPreview = ({ onLead }) => <section className="catalog-preview section-space" id="products"><div className="container"><SectionLabel number="02">КАТАЛОГ ПРОДУКЦИИ</SectionLabel><div className="section-heading-row"><div><h2 className="section-title">Разнообразие японской лапши</h2><p className="section-description">Разные характеры. Одна страсть к настоящему вкусу.</p></div><Link to="/catalog" className="outline-button" data-testid="full-catalog-button">Весь каталог <ArrowUpRight size={17}/></Link></div><ProductGrid onLead={onLead}/><p className="imagery-note">Фотографии — примеры подачи. Мы производим лапшу, а вы создаёте свои блюда.</p></div></section>;

export default function Catalog({ onLead }) {
  const [filter, setFilter] = useState('all');
  const filters = [['all', 'Вся лапша'], ['Пшеничная лапша', 'Пшеничная'], ['Гречневая лапша', 'Гречневая'], ['Яичная лапша', 'Яичная']];
  return <main className="catalog-page container"><div className="breadcrumbs"><Link to="/" data-testid="catalog-home-link">Главная</Link><span>/</span><span>Каталог</span></div><span className="eyebrow">ОСНОВА ВАШЕГО МЕНЮ</span><div className="catalog-page-heading"><h1 data-testid="catalog-title">Лапша с характером.</h1><span aria-hidden="true">麺</span></div><p className="catalog-intro">От классического рамена до нежного удона.<br/>Выберите основу для вашей следующей гастрономической истории.</p><div className="catalog-filters" aria-label="Категории лапши">{filters.map(([key,label], i) => <button className={filter === key ? 'selected' : ''} key={key} aria-pressed={filter === key} onClick={() => setFilter(key)} data-testid={`catalog-filter-${i}`}>{label}</button>)}</div><ProductGrid onLead={onLead} detailed filter={filter}/><div className="catalog-note" data-testid="catalog-sample-note"><span>Примеры ассортимента и подачи.</span><p>Состав, фасовку, стоимость и условия поставки уточняйте в заявке. Фотографии блюд носят иллюстративный характер.</p></div><div className="catalog-help"><div><span className="eyebrow">НЕ ЗНАЕТЕ, ЧТО ВЫБРАТЬ?</span><h2 className="section-title">Подберём лапшу под ваше меню.</h2></div><button className="outline-button" onClick={() => onLead()} data-testid="catalog-help-button">Обсудить с нами <ArrowUpRight size={17}/></button></div></main>;
}
