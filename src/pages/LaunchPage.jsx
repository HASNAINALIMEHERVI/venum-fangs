import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { Bell, Check, ChevronLeft, Clock3, PackageCheck, ShoppingBag } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { formatCurrency } from '../utils/formatCurrency';
import { formatLaunchDate, getLaunchStatus, getProductSizes, getVariantImages, getVariantStock, statusCopy, targetForStatus } from '../utils/launchStatus';
import { trackLaunchEvent } from '../utils/launchAnalytics';
import ProductCard from '../components/ProductCard';
import './LaunchPage.css';
import './LaunchRefinements.css';

const subscribeClock = callback => {
  const timer = window.setInterval(callback, 1000);
  return () => window.clearInterval(timer);
};
const readClock = () => Math.floor(Date.now() / 1000);
const readServerClock = () => 0;

// Neutral campaign image used when a launch has no usable banner of its own.
const NEUTRAL_CAMPAIGN_BANNER = '/images/campaign/graffiti-wall-hero.jpg';
// Product shots from the brimdana drop folder are not banners; ignore them here.
const campaignBanner = url => (url && !url.includes('brimdana-drop-v2') ? url : null);

const COLOR_SWATCHES = {
  black: '#111', white: '#f5f5f5', camel: '#906b35', grey: '#777', gray: '#777',
  charcoal: '#2b2b2b', smoke: '#9a9a9a', green: '#2f5d3a', forest: '#24402e',
  blue: '#274472', navy: '#1f2a44', red: '#8c2f2f', brown: '#6b4a2f',
  beige: '#d8c9a3', cream: '#efe6d0', purple: '#5b3a7a', pink: '#d8a0b0',
  yellow: '#d8b93a', orange: '#c96a2e'
};
const colorSwatch = color => COLOR_SWATCHES[color?.toLowerCase().trim()] || '#8a8a8a';

const Countdown = ({ target, now }) => {
  const distance = Math.max(0, new Date(target).getTime() - now);
  if (!target || Number.isNaN(distance)) return null;
  const parts = [
    ['DAYS', Math.floor(distance / 86400000)],
    ['HRS', Math.floor(distance / 3600000) % 24],
    ['MIN', Math.floor(distance / 60000) % 60],
    ['SEC', Math.floor(distance / 1000) % 60]
  ];
  return <div className="launch-countdown" aria-label="Countdown">{parts.map(([label, value]) => <div key={label}><strong>{String(value).padStart(2, '0')}</strong><span>{label}</span></div>)}</div>;
};

const LaunchPage = ({ launches = [], products = [], onAddToCart }) => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const isProductPage = Boolean(searchParams.get('design'));
  const clock = useSyncExternalStore(subscribeClock, readClock, readServerClock) * 1000;
  const launch = launches.find(item => item.slug === slug);
  const launchProducts = useMemo(() => (launch?.productIds || []).map(id => products.find(p => p.id === id)).filter(Boolean), [launch, products]);
  const [selectedId, setSelectedId] = useState(searchParams.get('design') || '');
  const [selectedColor, setSelectedColor] = useState(searchParams.get('color') || '');
  const [selectedView, setSelectedView] = useState(0);
  const [selectedSize, setSelectedSize] = useState('ONE SIZE');
  const [email, setEmail] = useState('');
  const [waitlistState, setWaitlistState] = useState('idle');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    setSelectedId(searchParams.get('design') || '');
    setSelectedColor(searchParams.get('color') || '');
    setSelectedView(0);
  }, [searchParams]);
  const product = launchProducts.find(item => item.id === selectedId) || launchProducts[0];
  const status = getLaunchStatus(launch, clock);
  const purchasable = status === 'PREORDER_LIVE' || status === 'LIVE';
  // Colours come from the launch's products (product.colors, else variant colours).
  // A product with no colours has none: no colour selector is shown and 'Default' is used.
  const productColors = useMemo(() => {
    if (product?.colors?.length) return product.colors;
    return [...new Set((product?.variants || []).map(variant => variant.color).filter(Boolean))];
  }, [product]);
  const availableColors = useMemo(() => {
    const colors = [];
    launchProducts.forEach(item => {
      const itemColors = item.colors?.length ? item.colors : (item.variants || []).map(variant => variant.color);
      (itemColors || []).forEach(color => { if (color && !colors.includes(color)) colors.push(color); });
    });
    return colors;
  }, [launchProducts]);
  const effectiveColor = productColors.includes(selectedColor) ? selectedColor : (productColors[0] || 'Default');
  const images = getVariantImages(product, effectiveColor);
  const sizes = getProductSizes(product, effectiveColor);
  const effectiveSize = sizes.includes(selectedSize) ? selectedSize : (sizes[0] || 'ONE SIZE');
  const stock = getVariantStock(product, effectiveColor, effectiveSize);
  const soldOut = stock !== null && stock <= 0;
  const collectionCopy = launch?.collectionSubtitle || launch?.description || launch?.heroSubtitle || '';

  useEffect(() => {
    if (!launch) return;
    document.title = `${launch.name} — BLACK LOOM`;
    const description = launch.metaDescription || launch.description || 'A limited BLACK LOOM product drop.';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', description);
    trackLaunchEvent('view_launch', { launch_id: launch.id, launch_name: launch.name, launch_status: status });
  }, [launch, status]);

  if (!launch) return <div className="launch-empty"><span>DROP NOT FOUND</span><h1>This launch is not available.</h1><Link to="/">Return home</Link></div>;
  if (!launch.published) return <div className="launch-empty"><span>PRIVATE PREVIEW</span><h1>{launch.name}</h1><p>This drop is still in draft.</p><Link to="/admin">Return to admin</Link></div>;

  const joinWaitlist = async event => {
    event.preventDefault();
    if (!email.includes('@')) return;
    setWaitlistState('saving');
    const normalized = email.trim().toLowerCase();
    const id = `${launch.id}_${normalized.replace(/[^a-z0-9]/g, '_')}`;
    try {
      await setDoc(doc(db, 'launch_waitlist', id), { email: normalized, launchId: launch.id, launchName: launch.name, createdAt: serverTimestamp() }, { merge: true });
      setWaitlistState('done');
      trackLaunchEvent('join_waitlist', { launch_id: launch.id });
    } catch (error) {
      console.error(error);
      setWaitlistState('error');
    }
  };

  const add = () => {
    if (!purchasable || soldOut || !product) return;
    const item = {
      ...product,
      launchId: launch.id,
      launchName: launch.name,
      orderType: status === 'PREORDER_LIVE' ? 'PREORDER' : 'STANDARD',
      expectedDispatchAt: launch.expectedDispatchAt || null,
      launchStatusAtAdd: status
    };
    onAddToCart(item, effectiveSize, effectiveColor);
    trackLaunchEvent(status === 'PREORDER_LIVE' ? 'click_preorder' : 'add_launch_item', { launch_id: launch.id, product_id: product.id, color: effectiveColor });
    setNotice(status === 'PREORDER_LIVE' ? 'Pre-order added to bag.' : 'Added to bag.');
    window.setTimeout(() => setNotice(''), 2500);
  };

  return <div className={`launch-page${isProductPage ? ' launch-product-page' : ''}`}>
    {isProductPage && <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to={`/drop/${slug}`}>{launch.heroTitle || launch.name}</Link><span>/</span><span>{product?.title}</span></nav>}
    {!isProductPage && <section className="launch-hero">
      <div className="launch-hero-copy">
        <span className="launch-eyebrow">LIMITED PRODUCT DROP · {statusCopy[status]}</span>
        <h1>{launch.heroTitle || launch.name}</h1>
        <p>{launch.heroSubtitle || launch.description}</p>
        {launch.showCountdown !== false && <Countdown target={targetForStatus(launch)} now={clock} />}
        {(status === 'LIVE' ? launch.endsAt : launch.liveAt) && <div className="launch-status-line"><Clock3 size={16} /><span>{status === 'LIVE' ? 'Drop closes' : 'General release'} · {formatLaunchDate(status === 'LIVE' ? launch.endsAt : launch.liveAt, launch.timezone)} · PKT</span></div>}
        <a className="launch-explore" href="#collection-pieces">Explore the collection ↓</a>
      </div>
      <div className="launch-hero-image">
        <picture><source media="(max-width: 700px)" srcSet={campaignBanner(launch.mobileBanner) || campaignBanner(launch.desktopBanner) || NEUTRAL_CAMPAIGN_BANNER} /><img src={campaignBanner(launch.desktopBanner) || NEUTRAL_CAMPAIGN_BANNER} alt={`${launch.name} — Black Loom campaign`} fetchPriority="high" /></picture>
      </div>
    </section>}

    {!isProductPage && <section id="collection-pieces" className="launch-collection-products">
      <div className="launch-collection-intro"><span className="eyebrow">{statusCopy[status]} · {launchProducts.length} designs</span><h2>{launch.collectionTitle || `${launch.name} collection`}</h2>{collectionCopy && <p>{collectionCopy}</p>}</div>
      <div className="collection-display"><span className="eyebrow">All designs</span>{availableColors.length > 0 && <span className="eyebrow">{availableColors.join(' / ')}</span>}</div>
      <div className="editorial-product-grid">{launchProducts.map((item, index) => <ProductCard key={item.id} product={{ ...item, launchSlug: launch.slug }} isAboveTheFold={index < 4} />)}</div>
    </section>}
    {isProductPage && <section className="launch-shop" id="shop-drop">
      <div className="launch-gallery">
        <img className="launch-gallery-main" src={images[selectedView] || images[0]} alt={`${product?.title} in ${effectiveColor}, view ${selectedView + 1}`} />
        <div className="launch-thumbnails">{images.map((src, index) => <button key={src} aria-label={`View ${index + 1} of ${product?.title} in ${effectiveColor}`} aria-pressed={selectedView === index} onClick={() => setSelectedView(index)}><img src={src} alt={`${product?.title} in ${effectiveColor}, view ${index + 1}`} loading="lazy" /></button>)}</div>
      </div>
      <div className="launch-details">
      <div className="launch-product-copy"><p className="launch-kicker">{launch.heroTitle || launch.name}</p><h1>{product?.title || launch.name}</h1>{product && <strong>{formatCurrency(product.salePrice || product.price)}</strong>}<p>{product?.description || launch.description || 'A limited BLACK LOOM drop piece.'}</p></div>
      <div className="launch-selector">
        <span className="launch-step">Design</span>
        <div className="design-list">{launchProducts.map((item) => <button className={product?.id === item.id ? 'active' : ''} key={item.id} onClick={() => { setSelectedId(item.id); setSelectedView(0); }}><img src={getVariantImages(item, effectiveColor)[0]} alt={item.title} /><span>{item.title}</span></button>)}</div>
      </div>
      <div className="launch-config">
        {productColors.length > 0 && <><span className="launch-step">Colour</span>
        <div className="brim-options">{productColors.map(color => <button key={color} className={effectiveColor === color ? 'active' : ''} onClick={() => { setSelectedColor(color); setSelectedView(0); trackLaunchEvent('select_brim_color', { launch_id: launch.id, product_id: product?.id, color }); }}><i style={{ background: colorSwatch(color) }} />{color}{effectiveColor === color && <Check size={14} />}</button>)}</div></>}
        {sizes.length > 1 && <div className="size-options">{sizes.map(size => <button key={size} className={selectedSize === size ? 'active' : ''} onClick={() => setSelectedSize(size)}>{size}</button>)}</div>}
        <p className="product-fit">{sizes.length > 1 ? `Available in ${sizes.join(' · ')}` : sizes[0] === 'ONE SIZE' ? 'One size' : `Size ${sizes[0]}`}</p>
        {launch.expectedDispatchAt && <div className="dispatch-note"><PackageCheck size={19} /><div><strong>{status === 'PREORDER_LIVE' ? 'This is a pre-order' : 'Dispatch estimate'}</strong><span>Expected dispatch: {formatLaunchDate(launch.expectedDispatchAt, launch.timezone)}</span></div></div>}
        <button className="launch-cta" disabled={!purchasable || !product || soldOut} onClick={add}><ShoppingBag size={18} />{soldOut ? 'SOLD OUT' : status === 'PREORDER_LIVE' ? 'PRE-BOOK NOW' : status === 'LIVE' ? 'ADD TO BAG' : 'NOT YET AVAILABLE'}</button>
        {status === 'PREORDER_LIVE' && <p className="booking-help">Prebooking is open. Add your selection to the bag and complete checkout to place your pre-order. General release: {formatLaunchDate(launch.liveAt, launch.timezone)} PKT.</p>}
        <details className="product-info"><summary>Product details</summary><p>{product?.description || launch.description || 'A limited BLACK LOOM drop piece.'}</p></details>
        {notice && <p className="launch-notice">{notice}</p>}
      </div>
      </div>
    </section>}

    {!purchasable && <section className="launch-waitlist"><Bell size={26} /><span>EARLY ACCESS</span><h2>Know the moment it opens.</h2><p>Join the list for this drop only. No duplicate sign-ups.</p>{waitlistState === 'done' ? <strong>You're on the list.</strong> : <form onSubmit={joinWaitlist}><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email address" required /><button disabled={waitlistState === 'saving'}>{waitlistState === 'saving' ? 'JOINING…' : 'NOTIFY ME'}</button></form>}{waitlistState === 'error' && <small>Could not save right now. Please try again.</small>}</section>}
    <Link className="launch-back" to="/"><ChevronLeft size={16} /> Back to BLACK LOOM</Link>
  </div>;
};

export default LaunchPage;

