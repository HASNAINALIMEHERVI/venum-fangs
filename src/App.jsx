import React, { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { formatCurrency } from './utils/formatCurrency';
import { PRESET_THEMES, resolveStorefrontTheme } from './utils/themePresets';
import AnnouncementBar from './components/AnnouncementBar';
import SpiderOverlay from './components/SpiderOverlay';
import Header from './components/Header';
import LegacyHeader from './components/LegacyHeader';
import LegacyFooter from './components/LegacyFooter';
import LegacyAnnouncementBar from './components/LegacyAnnouncementBar';
import LegacyHome from './pages/LegacyHome';
import LegacyLaunchPage from './pages/LegacyLaunchPage';
import LegacyProductDetail from './pages/LegacyProductDetail';
import { StorefrontThemeContext } from './utils/storefrontTheme';
import StorefrontShell, { StorefrontChrome } from './components/StorefrontShell';
import './storefront.css';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import Home from './pages/Home';
import ProductDetail from './pages/ProductDetail';
import LaunchPage from './pages/LaunchPage';
import { nameBrimdana } from './data/brimdanaNames';
const Admin = lazy(() => import('./pages/Admin'));
const Checkout = lazy(() => import('./pages/Checkout'));
import TrackOrder from './pages/TrackOrder';
const Account = lazy(() => import('./pages/Account'));
import PrivacyPolicy from './pages/PrivacyPolicy';
import NotFound from './pages/NotFound';
import LoginGate from './components/LoginGate';
import ShippingModal from './components/ShippingModal';
import ReturnPolicyModal from './components/ReturnPolicyModal';
import AboutUsModal from './components/AboutUsModal';
import HowToBuyModal from './components/HowToBuyModal';
import PaymentModal from './components/PaymentModal';
import ContactUsModal from './components/ContactUsModal';
import ShoppingGuideModal from './components/ShoppingGuideModal';
import ScrollToTop from './components/ScrollToTop';
import { trackAddToCart, trackAddToCartItems, trackPageView } from './utils/metaPixel';

// Firebase imports
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, collection, getDocs, deleteDoc, addDoc, query, where, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";
import { getVariantImages, getVariantStock, canPurchaseQuantity, getProductSizes } from './utils/launchStatus';
import { DEMO_LAUNCH, DEMO_HOODIE_LAUNCH, DEMO_PRODUCTS } from './data/demoLaunch';
import { LIVE_DEAL_SHIRT_IDS } from './utils/dealProducts';
import { getComboProducts, comboOptions, makeComboDeal, replaceComboUnit } from './utils/comboDeals';

// Component to dynamically update canonical tags for SEO
const CanonicalUpdater = () => {
  const location = useLocation();

  useEffect(() => {
    const canonicalLink = document.querySelector('link[rel="canonical"]');
    const fullUrl = `https://www.wearblackloom.com${location.pathname === '/' ? '' : location.pathname}`;
    
    if (canonicalLink) {
      canonicalLink.setAttribute('href', fullUrl);
    } else {
      const link = document.createElement('link');
      link.rel = 'canonical';
      link.href = fullUrl;
      document.head.appendChild(link);
    }

    // Fire Meta Pixel PageView on route change
    trackPageView();
  }, [location.pathname]);

  return null;
};

// Default seeded products (Black Loom premium streetwear)
const DEFAULT_PRODUCTS = [
  {
    id: "loom-oversized-tee",
    title: "LOOM OVERSIZED TEE",
    category: "T-Shirts",
    subCategory: "Graphic Tees",
    price: 3980,
    salePrice: 2790,
    description: "A PREMIUM STREETWEAR PIECE DECORATED WITH OUR SIGNATURE BLACK LOOM COILED GEOMETRIC ARTWORK. BULKY DROP-SHOULDER CUT ENHANCES THE SILHOUETTE, OFFERING EXTRA ROOM FOR COMFORT AND DRAPE.",
    sizes: ["S", "M", "L", "XL"],
    images: ["/images/loom_tee_front.png", "/images/loom_tee_back.png"],
    drop: "drop1",
    showInNewIn: true
  },
  {
    id: "loom-fleece-hoodie",
    title: "LOOM FLEECE HOODIE",
    category: "Hoodies",
    price: 5490,
    salePrice: 4290,
    description: "BUILT FROM 350 GSM HEAVYWEIGHT BRUSHED FLEECE. THE BACK FEATURES THE INDUSTRIAL BLACK LOOM METALLIC EMBLEM EMBROIDERED METICULOUSLY FOR A SHARP VISUAL ATTITUDE.",
    sizes: ["S", "M", "L", "XL"],
    images: ["/images/loom_hoodie_front.png", "/images/loom_hoodie_back.png"],
    drop: "drop1",
    showInNewIn: true
  },
  {
    id: "loom-woven-crewneck",
    title: "LOOM WOVEN CREWNECK",
    category: "Sweatshirts",
    price: 4980,
    salePrice: null,
    description: "DEEP BLACK ACID WASH SWEATSHIRT FEATURING A TOXIC PURPLE LOOM TEXTURE PATTERN ALONG BOTH SLEEVES AND A COMPACT BRASS-EMBOSSED BLACK LOOM SCRIPT ON THE FRONT CREWNECK COLLAR.",
    sizes: ["M", "L", "XL"],
    images: ["/images/loom_crewneck.png"],
    drop: "drop1",
    showInNewIn: false
  },
  {
    id: "loom-signature-tee",
    title: "LOOM SIGNATURE TEE",
    category: "T-Shirts",
    subCategory: "Graphic Tees",
    price: 3980,
    salePrice: 2990,
    description: "LIMITED DROP PIECE IN CORROSIVE GREY. DESIGN REPRESENTS THE HYPNOTIC TEXTURE LOGO GRAPHIC METICULOUSLY PUFF SCREEN-PRINTED ON A HEAVYWEIGHT DROP SHOULDER COTTON BLEND.",
    sizes: ["S", "M", "L", "XL"],
    images: ["/images/loom_tee_front.png", "/images/loom_tee_back.png"],
    drop: "drop1",
    showInNewIn: true
  },
  {
    id: "black-loom-heavy-tee",
    title: "BLACK LOOM HEAVY TEE",
    category: "T-Shirts",
    subCategory: "Plain Tees",
    price: 3980,
    salePrice: null,
    description: "MATTE BLACK FINISH T-SHIRT DEVELOPED WITH A WIDER COLLAR LINING AND OVERSIZE FITTING. MINIMALIST EMBOSSED BLACK LOOM SCRIPT ON FRONT CHEST.",
    sizes: ["S", "M", "L", "XL"],
    images: ["/images/loom_tee_front.png", "/images/loom_tee_back.png"],
    drop: "drop1",
    showInNewIn: false
  },
  {
    id: "acid-loom-sweatshirt",
    title: "ACID LOOM SWEATSHIRT",
    category: "Sweatshirts",
    price: 4500,
    salePrice: 3200,
    description: "FEATURING TOXIC GREEN SPLATTERS SCATTERED OVER AN INTENSE BRUSHED CHARCOAL SWEATSHIRT BASE. COMFORTABLE DOUBLE NEEDLE SEAMS AND DURABLE COLLAR RIBS.",
    sizes: ["S", "M", "L", "XL"],
    images: ["/images/loom_crewneck.png"],
    drop: "drop1",
    showInNewIn: false
  },
  {
    id: "eclipse-split-tee",
    title: "ECLIPSE SPLIT HEAVY TEE",
    category: "T-Shirts",
    subCategory: "Graphic Tees",
    price: 3990,
    salePrice: null,
    description: "FEATURING A HIGH-CONTRAST DUAL SPLIT DESIGN. ONE HALF STARK BRIGHT WHITE, THE OTHER A DEEP MATTE BLACK, MERGING SEAMLESSLY AT THE CENTER.",
    sizes: ["S", "M", "L", "XL"],
    images: ["/images/eclipse_split_tee.png", "/images/eclipse_split_tee.png"],
    drop: "drop2",
    showInNewIn: true
  },
  {
    id: "monochrome-smoke-hoodie",
    title: "MONOCHROME SMOKE HOODIE",
    category: "Hoodies",
    price: 5990,
    salePrice: 4990,
    description: "CRAFTED FROM A PREMIUM 400 GSM BRUSHED COTTON FLEECE. EMBELLISHED WITH ELEGANT GREYISH WHITE SMOKE TEXTURES RISING FROM THE BOTTOM HEM.",
    sizes: ["S", "M", "L", "XL"],
    images: ["/images/smoke_hoodie.png"],
    drop: "drop2",
    showInNewIn: true
  },
  {
    id: "phantom-white-tee",
    title: "PHANTOM STARK WHITE TEE",
    category: "T-Shirts",
    subCategory: "Graphic Tees",
    price: 3800,
    salePrice: null,
    description: "AN ULTRA-CLEAN BRIGHT WHITE STREETWEAR PIECE WITH MINIMAL ASH-GREY BRAND SCRIPT PRINTED ACROSS THE FRONT COLLAR REGION.",
    sizes: ["S", "M", "L", "XL"],
    images: ["/images/phantom_white_tee.png", "/images/phantom_white_tee.png"],
    drop: "drop2",
    showInNewIn: false
  },
  {
    id: "coal-ash-sweatshirt",
    title: "COAL ASH SIGNATURE SWEATSHIRT",
    category: "Sweatshirts",
    price: 4800,
    salePrice: 3990,
    description: "FINISHED IN A DISTRESSED ACID-WASHED COAL GREY. DECORATED WITH A SLIGHT TEXTURED SMOKY DESIGN THROUGHOUT THE BACK PANELS.",
    sizes: ["S", "M", "L", "XL"],
    images: ["/images/coal_ash_sweatshirt.png"],
    drop: "drop2",
    showInNewIn: false
  }
];

// Mock default order list
const DEFAULT_ORDERS = [
  {
    id: "VF-9831",
    date: "2026-06-18T18:24:00.000Z",
    customer: {
      firstName: "Zayn",
      lastName: "Malik",
      email: "zayn@streetwear.pk",
      phone: "+92 321 4567890",
      address: "Phase 6, DHA",
      city: "Lahore",
      postalCode: "54000"
    },
    items: [
      { id: "loom-oversized-tee", title: "LOOM OVERSIZED TEE", selectedSize: "XL", qty: 1, price: 3980, salePrice: 2790, images: ["/images/viper_front.png"] }
    ],
    total: 2790,
    paymentMethod: "cod",
    status: "PENDING"
  }
];

function App() {
  const [products, setProducts] = useState(() => {
    try {
      const stored = localStorage.getItem('black_loom_products');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });
  const [productsLoading, setProductsLoading] = useState(() => {
    try {
      const stored = localStorage.getItem('black_loom_products');
      return !stored || JSON.parse(stored).length === 0;
    } catch (e) {
      return true;
    }
  });
  // C3: guest cart is restored from localStorage on load (previously
  // useState([]) lost the bag on every reload / new tab).
  const [cartItems, setCartItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem('black_loom_cart') || '[]'); }
    catch { return []; }
  });
  const [orders, setOrders] = useState([]);
  const [cartNotes, setCartNotes] = useState(() => {
    try { return localStorage.getItem('black_loom_cart_notes') || ''; }
    catch { return ''; }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [launches, setLaunches] = useState(() => {
    try { return JSON.parse(localStorage.getItem('black_loom_launches') || '[]'); }
    catch { return []; }
  });

  // Previewing a preset never changes the live theme setting.
  const [previewTheme] = useState(() => PRESET_THEMES[new URLSearchParams(window.location.search).get('previewTheme')] || null);

  const [activeTheme, setActiveTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('black_loom_active_theme');
      return resolveStorefrontTheme(saved ? JSON.parse(saved) : null);
    } catch (e) {
      return resolveStorefrontTheme(null);
    }
  });

  useEffect(() => {
    const fetchActiveTheme = async () => {
      try {
        const docRef = doc(db, 'settings', 'active_theme');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const themeData = resolveStorefrontTheme(docSnap.data());
          setActiveTheme(themeData);
          localStorage.setItem('black_loom_active_theme', JSON.stringify(themeData));
        }
      } catch (err) {
        console.error("Failed to load active theme from Firestore:", err);
      }
    };
    fetchActiveTheme();
  }, []);

  const handleSaveTheme = async (newThemeData) => {
    try {
      await setDoc(doc(db, 'settings', 'active_theme'), newThemeData);
      setActiveTheme(newThemeData);
      localStorage.setItem('black_loom_active_theme', JSON.stringify(newThemeData));
      return true;
    } catch (err) {
      console.error("Error saving theme:", err);
      throw err;
    }
  };

  const DEFAULT_CATEGORIES = [
    { id: 't-shirts', name: 'T-Shirts', slug: 't-shirts', order: 1, subcategories: [{ name: 'Graphic Tees', slug: 'graphic-tees' }, { name: 'Plain Tees', slug: 'plain-tees' }] },
    { id: 'hoodies', name: 'Hoodies', slug: 'hoodies', order: 2, subcategories: [] },
    { id: 'sweatshirts', name: 'Sweatshirts', slug: 'sweatshirts', order: 3, subcategories: [] },
  ];

  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem('black_loom_categories');
      return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
    } catch (e) {
      return DEFAULT_CATEGORIES;
    }
  });

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Sign out error:", err);
    }
    localStorage.removeItem('black_loom_user');
    // C3/H8: the guest cart and any locally held orders survive logout so a
    // shopper does not lose their bag by signing out.
    setCurrentUser(null);
  };

  const DEFAULT_PROMO_CODES = [
    { id: 'BLACK10', code: 'BLACK10', type: 'percent', value: 10, minOrder: 0, active: true },
    { id: 'LOOM500', code: 'LOOM500', type: 'fixed', value: 500, minOrder: 3000, active: true }
  ];

  const [promoCodes, setPromoCodes] = useState(() => {
    try {
      const saved = localStorage.getItem('black_loom_promocodes');
      return saved ? JSON.parse(saved) : DEFAULT_PROMO_CODES;
    } catch (e) {
      return DEFAULT_PROMO_CODES;
    }
  });

  const DEFAULT_DEALS = [
    {
      id: 'choose-any-2-shirts', title: 'CHOOSE ANY 2 SHIRTS',
      subtitle: 'Mix your favourite designs and choose each size.',
      quantity: 2, price: 3300, compareAtPrice: 3580, badge: 'BUNDLE PRICE',
      productIds: LIVE_DEAL_SHIRT_IDS, heroImage: '/images/deals-five-shirts.png', active: true, featured: false, order: 1
    },
    {
      id: 'choose-any-3-shirts', title: 'CHOOSE ANY 3 SHIRTS',
      subtitle: 'Build a complete rotation from any eligible shirts.',
      quantity: 3, price: 5000, compareAtPrice: 5370, badge: 'BEST VALUE',
      productIds: LIVE_DEAL_SHIRT_IDS, heroImage: '/images/deals-five-shirts.png', active: true, featured: true, order: 2
    },
    {
      id: 'choose-any-5-shirts', title: 'CHOOSE ANY 5 SHIRTS',
      subtitle: 'The full rotation—choose five shirts and set every size.',
      quantity: 5, price: 8000, compareAtPrice: 8950, badge: 'MAXIMUM SAVING',
      productIds: LIVE_DEAL_SHIRT_IDS, heroImage: '/images/deals-five-shirts.png', active: true, featured: false, order: 3
    }
  ];

  const [deals, setDeals] = useState(() => {
    try {
      const saved = localStorage.getItem('black_loom_deals');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  // Initialize products from Firestore with 5-minute TTL client-side caching
  useEffect(() => {
    const loadProducts = async () => {
      const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
      const lastFetch = localStorage.getItem('black_loom_products_timestamp');
      const hasCachedProducts = products.length > 0;
      const isFresh = lastFetch && (Date.now() - Number(lastFetch) < CACHE_TTL_MS);

      // If cache is fresh and we already have products loaded, skip hitting Firestore!
      if (hasCachedProducts && isFresh) {
        setProductsLoading(false);
        return;
      }

      try {
        const productsSnap = await getDocs(collection(db, "products"));
        if (!productsSnap.empty) {
          const firestoreProducts = [];
          productsSnap.forEach(docSnap => {
            firestoreProducts.push({ id: docSnap.id, ...docSnap.data() });
          });
          setProducts(firestoreProducts);
          localStorage.setItem('black_loom_products', JSON.stringify(firestoreProducts));
          localStorage.setItem('black_loom_products_timestamp', Date.now().toString());
        } else {
          setProducts([]);
          localStorage.setItem('black_loom_products', JSON.stringify([]));
          localStorage.setItem('black_loom_products_timestamp', Date.now().toString());
        }
      } catch (err) {
        console.error("Error loading products from Firestore:", err);
        const storedProds = localStorage.getItem('black_loom_products');
        if (storedProds) {
          setProducts(JSON.parse(storedProds));
        }
      } finally {
        setProductsLoading(false);
      }
    };

    // H8: the full order list is admin-only in Firestore rules. Non-admin
    // browsers must not fetch it (it throws) and must never cache every
    // order in localStorage. Admins get the list; everyone else gets their
    // own orders via Account / TrackOrder single-document reads.
    const loadOrders = async () => {
      try {
        const ordersSnap = await getDocs(collection(db, "orders"));
        const firestoreOrders = [];
        if (!ordersSnap.empty) {
          ordersSnap.forEach(docSnap => {
            firestoreOrders.push({ id: docSnap.id, ...docSnap.data() });
          });
          firestoreOrders.sort((a, b) => new Date(b.date) - new Date(a.date));
        }
        setOrders(firestoreOrders);
      } catch (err) {
        // Expected for non-admins (rules: list is admin-only). Do not fall
        // back to a cached copy of every order.
        console.error("Error loading orders from Firestore:", err);
        setOrders([]);
      }
    };


    const loadPromoCodes = async () => {
      try {
        const promoSnap = await getDocs(query(collection(db, "promocodes"), where('active', '==', true)));
        if (!promoSnap.empty) {
          const codes = [];
          promoSnap.forEach(docSnap => {
            codes.push({ id: docSnap.id, ...docSnap.data() });
          });
          setPromoCodes(codes);
          localStorage.setItem('black_loom_promocodes', JSON.stringify(codes));
        } else {
          for (const pc of DEFAULT_PROMO_CODES) {
            await setDoc(doc(db, "promocodes", pc.id), pc);
          }
          setPromoCodes(DEFAULT_PROMO_CODES);
          localStorage.setItem('black_loom_promocodes', JSON.stringify(DEFAULT_PROMO_CODES));
        }
      } catch (err) {
        console.error("Error loading promo codes from Firestore:", err);
      }
    };

    const loadDeals = async () => {
      try {
        const snapshot = await getDoc(doc(db, 'settings', 'active_theme'));
        const storedItems = snapshot.exists() ? snapshot.data().deals : [];
        if (storedItems?.length) {
          const storedVersion = Number(snapshot.data().dealsVersion || 1);
          const savedDeals = storedVersion < 2 && !storedItems.some(item => item.id === 'choose-any-5-shirts')
            ? [...storedItems, DEFAULT_DEALS.find(item => item.id === 'choose-any-5-shirts')]
            : storedItems;
          savedDeals.sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
          setDeals(savedDeals);
          localStorage.setItem('black_loom_deals', JSON.stringify(savedDeals));
          localStorage.setItem('black_loom_deals_version', '2');
        } else {
          setDeals(DEFAULT_DEALS);
          localStorage.setItem('black_loom_deals', JSON.stringify(DEFAULT_DEALS));
          localStorage.setItem('black_loom_deals_version', '2');
        }
      } catch (err) {
        console.error('Error loading deals from Firestore:', err);
        const cached = localStorage.getItem('black_loom_deals');
        const parsed = cached ? JSON.parse(cached) : [];
        const baseDeals = parsed.length ? parsed : DEFAULT_DEALS;
        const cachedVersion = Number(localStorage.getItem('black_loom_deals_version') || 1);
        const merged = cachedVersion < 2 && !baseDeals.some(item => item.id === 'choose-any-5-shirts')
          ? [...baseDeals, DEFAULT_DEALS.find(item => item.id === 'choose-any-5-shirts')]
          : baseDeals;
        setDeals(merged);
        localStorage.setItem('black_loom_deals', JSON.stringify(merged));
        localStorage.setItem('black_loom_deals_version', '2');
      }
    };

    const loadCategories = async () => {
      try {
        const catSnap = await getDocs(collection(db, "categories"));
        if (!catSnap.empty) {
          const cats = [];
          catSnap.forEach(docSnap => {
            cats.push({ id: docSnap.id, ...docSnap.data() });
          });
          cats.sort((a, b) => (a.order || 0) - (b.order || 0));
          setCategories(cats);
          localStorage.setItem('black_loom_categories', JSON.stringify(cats));
        } else {
          // Seed defaults to Firestore
          for (const cat of DEFAULT_CATEGORIES) {
            await setDoc(doc(db, "categories", cat.id), cat);
          }
          setCategories(DEFAULT_CATEGORIES);
          localStorage.setItem('black_loom_categories', JSON.stringify(DEFAULT_CATEGORIES));
        }
      } catch (err) {
        console.error("Error loading categories from Firestore:", err);
      }
    };

    const loadLaunches = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'launches'));
        const data = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
        data.sort((a, b) => new Date(b.announceAt || 0) - new Date(a.announceAt || 0));
        setLaunches(data);
        localStorage.setItem('black_loom_launches', JSON.stringify(data));
      } catch (err) {
        console.error('Error loading launches from Firestore:', err);
      }
    };

    loadProducts();
    loadOrders();
    loadPromoCodes();
    loadDeals();
    loadCategories();
    loadLaunches();
  }, []);

  const handleAddPromoCode = async (newCode) => {
    const id = newCode.code.toUpperCase().trim();
    const formattedCode = {
      id,
      code: id,
      type: newCode.type || 'percent',
      // H5: promo values are capped at creation — a percent code can never
      // exceed 100% (the server endpoint enforces this again).
      value: newCode.type === 'fixed' ? Number(newCode.value) || 0 : Math.min(Number(newCode.value) || 0, 100),
      minOrder: Number(newCode.minOrder) || 0,
      active: true
    };

    // Only show a code as active after it is available to other browsers.
    await setDoc(doc(db, 'promocodes', id), formattedCode);
    setPromoCodes(previous => {
      const updated = [formattedCode, ...previous.filter(c => c.id !== id)];
      localStorage.setItem('black_loom_promocodes', JSON.stringify(updated));
      return updated;
    });
  };

  const handleDeletePromoCode = async (codeId) => {
    const updated = promoCodes.filter(c => c.id !== codeId);
    setPromoCodes(updated);
    localStorage.setItem('black_loom_promocodes', JSON.stringify(updated));

    try {
      await deleteDoc(doc(db, "promocodes", codeId));
    } catch (err) {
      console.error("Error deleting promo code from Firestore:", err);
    }
  };

  const handleTogglePromoCode = async (codeId) => {
    const updated = promoCodes.map(c => c.id === codeId ? { ...c, active: !c.active } : c);
    setPromoCodes(updated);
    localStorage.setItem('black_loom_promocodes', JSON.stringify(updated));

    try {
      const target = updated.find(c => c.id === codeId);
      if (target) {
        await setDoc(doc(db, "promocodes", codeId), target);
      }
    } catch (err) {
      console.error("Error updating promo code status in Firestore:", err);
    }
  };

  const saveDealsLocally = updated => {
    const sorted = [...updated].sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
    setDeals(sorted);
    localStorage.setItem('black_loom_deals', JSON.stringify(sorted));
  };

  const handleSaveDeal = async (deal, existingId = null) => {
    const slug = deal.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const id = existingId || `${slug}-${Date.now().toString().slice(-5)}`;
    const payload = { ...deal, id, updatedAt: new Date().toISOString() };
    const updated = [payload, ...deals.filter(item => item.id !== id)];
    await setDoc(doc(db, 'settings', 'active_theme'), { deals: updated, dealsVersion: 2, dealsUpdatedAt: new Date().toISOString() }, { merge: true });
    saveDealsLocally(updated);
    return id;
  };

  const handleDeleteDeal = async id => {
    if (!window.confirm('Delete this deal? Existing orders will not be changed.')) return;
    const updated = deals.filter(item => item.id !== id);
    await setDoc(doc(db, 'settings', 'active_theme'), { deals: updated, dealsVersion: 2, dealsUpdatedAt: new Date().toISOString() }, { merge: true });
    saveDealsLocally(updated);
  };

  const handleToggleDeal = async id => {
    const target = deals.find(item => item.id === id);
    if (!target) return;
    const updatedDeal = { ...target, active: target.active === false, updatedAt: new Date().toISOString() };
    const updated = deals.map(item => item.id === id ? updatedDeal : item);
    await setDoc(doc(db, 'settings', 'active_theme'), { deals: updated, dealsVersion: 2, dealsUpdatedAt: new Date().toISOString() }, { merge: true });
    saveDealsLocally(updated);
  };

  // Category CRUD handlers
  const handleSaveCategory = async (cat) => {
    const id = cat.id || cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const catData = { ...cat, id, slug: cat.slug || id };
    const updated = categories.some(c => c.id === id)
      ? categories.map(c => c.id === id ? catData : c)
      : [...categories, catData];
    updated.sort((a, b) => (a.order || 0) - (b.order || 0));
    setCategories(updated);
    localStorage.setItem('black_loom_categories', JSON.stringify(updated));
    try {
      await setDoc(doc(db, "categories", id), catData);
    } catch (err) {
      console.error("Error saving category to Firestore:", err);
    }
  };

  const handleDeleteCategory = async (catId) => {
    const updated = categories.filter(c => c.id !== catId);
    setCategories(updated);
    localStorage.setItem('black_loom_categories', JSON.stringify(updated));
    try {
      await deleteDoc(doc(db, "categories", catId));
    } catch (err) {
      console.error("Error deleting category from Firestore:", err);
    }
  };

  // Listen to Firebase Auth state change and sync cloud cart
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userData = {
          uid: user.uid,
          name: user.displayName || user.email.split('@')[0],
          email: user.email,
          avatar: (user.displayName || user.email).charAt(0).toUpperCase()
        };
        setCurrentUser(userData);
        localStorage.setItem('black_loom_user', JSON.stringify(userData));

        // Load cart from Firestore
        try {
          const cartRef = doc(db, "carts", user.uid);
          const cartSnap = await getDoc(cartRef);
          if (cartSnap.exists()) {
            const cloudCart = cartSnap.data().items || [];
            setCartItems(cloudCart);
            localStorage.setItem('black_loom_cart', JSON.stringify(cloudCart));
          } else {
            // If user has local items in cart, push them to cloud
            const storedCart = localStorage.getItem('black_loom_cart');
            if (storedCart) {
              const parsed = JSON.parse(storedCart);
              // C3: restore the guest cart into state — previously this
              // branch pushed it to Firestore but never called setCartItems,
              // so the bag still showed empty after login/reload.
              setCartItems(parsed);
              if (parsed.length > 0) {
                await setDoc(cartRef, { items: parsed });
              }
            }
          }
        } catch (err) {
          console.error("Firestore cart sync failed:", err);
        }
      } else {
        setCurrentUser(null);
        localStorage.removeItem('black_loom_user');
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen to global open-login-gate triggers
  useEffect(() => {
    const handleOpenLogin = () => setShowLogin(true);
    window.addEventListener('open-login-gate', handleOpenLogin);
    return () => window.removeEventListener('open-login-gate', handleOpenLogin);
  }, []);

  // Update storage helpers
  const saveProductsToStorage = async (updatedList) => {
    setProducts(updatedList);
    localStorage.setItem('black_loom_products', JSON.stringify(updatedList));
  };

  const saveCartToStorage = async (updatedCart) => {
    setCartItems(updatedCart);
    localStorage.setItem('black_loom_cart', JSON.stringify(updatedCart));

    // Save to Firestore if user is logged in
    if (auth.currentUser) {
      try {
        const cartRef = doc(db, "carts", auth.currentUser.uid);
        await setDoc(cartRef, { items: updatedCart });
      } catch (err) {
        console.error("Error saving cart to cloud:", err);
      }
    }
  };

  const saveOrdersToStorage = (updatedOrders) => {
    // H8: orders are held in memory only — never cached wholesale in
    // localStorage, where any later user of the device could read them.
    setOrders(updatedOrders);
  };

  // Cart operations
  const handleAddToCart = (product, size, color = 'Default') => {
    // H10/M10: stock is checked here, centrally — unknown stock (null)
    // blocks the add instead of being treated as unlimited.
    const existingQty = cartItems.find(item => item.id === product.id && item.selectedSize === size && item.selectedColor === color)?.qty || 0;
    if (!canPurchaseQuantity(product, color, size, existingQty + 1)) {
      const stock = getVariantStock(product, color, size);
      alert(stock === null ? `Stock for ${product.title} in ${size} is not confirmed yet. Please try again later.` : `Only ${stock} ${product.title} remaining in ${size}.`);
      return false;
    }
    const existing = cartItems.find(item => item.id === product.id && item.selectedSize === size && item.selectedColor === color);
    let newCart;
    if (existing) {
      newCart = cartItems.map(item => 
        (item.id === product.id && item.selectedSize === size && item.selectedColor === color) 
          ? { ...item, qty: item.qty + 1 }
          : item
      );
    } else {
      newCart = [...cartItems, { ...product, images: getVariantImages(product, color), selectedSize: size, selectedColor: color, qty: 1 }];
    }
    saveCartToStorage(newCart);
    trackAddToCart(product, size, 1);
    setCartOpen(true);
  };

  const handleQuickAdd = (product) => {
    const defaultColor = product.colors && product.colors.length > 0 ? product.colors[0] : 'Default';
    // M10: never hardcode size 'M' — pick the first size that is actually
    // in stock for this product/colour.
    const sizes = getProductSizes(product, defaultColor);
    const size = sizes.find(s => canPurchaseQuantity(product, defaultColor, s, 1)) || null;
    if (!size) { alert(`${product.title} is currently out of stock.`); return false; }
    return handleAddToCart(product, size, defaultColor);
  };

  const handleAddDealToCart = async (deal, selections, upgradeIndex = null) => {
    if (!selections?.length || selections.length !== Number(deal.quantity)) return;
    if (deal.id === 'cap-shirt-combo') {
      const { shirts, caps } = getComboProducts(products, launches);
      const pools = [shirts, caps];
      selections = selections.map((selection, index) => {
        const product = pools[index].find(p => p.id === selection.product.id);
        if (!product || !comboOptions(product).some(o => o.size === selection.size && o.color === selection.color)) throw new Error('This combo option is no longer available. Please choose another.');
        return { ...selection, product };
      });
      deal = makeComboDeal(selections[0].product, selections[1].product);
      if (upgradeIndex !== null) {
        const existing = cartItems[upgradeIndex];
        if (!existing || existing.bundleKey || existing.orderType === 'PREORDER' || !selections.some(s => s.product.id === existing.id && s.size === existing.selectedSize && s.color === existing.selectedColor)) throw new Error('Your bag changed. Please choose the combo again.');
      }
    }
    const bundleKey = `${deal.id}-${Date.now()}`;
    const total = Number(deal.price || 0);
    const regularTotal = selections.reduce((sum, selection) => sum + Number(selection.product.salePrice || selection.product.price || 0), 0);
    const baseUnitPrice = deal.id === 'cap-shirt-combo'
      ? Math.round(total * Number(selections[0].product.salePrice || selections[0].product.price) / regularTotal)
      : Math.floor(total / selections.length);
    const newItems = selections.map((selection, index) => {
      const unitPrice = index === selections.length - 1 ? total - (baseUnitPrice * (selections.length - 1)) : baseUnitPrice;
      return {
        ...selection.product,
        images: getVariantImages(selection.product, selection.color),
        selectedSize: selection.size,
        selectedColor: selection.color,
        qty: 1,
        price: unitPrice,
        salePrice: unitPrice,
        originalUnitPrice: Number(selection.product.salePrice || selection.product.price || 0),
        dealId: deal.id,
        dealTitle: deal.title,
        bundleKey
      };
    });
    await saveCartToStorage([...(upgradeIndex === null ? cartItems : replaceComboUnit(cartItems, upgradeIndex)), ...newItems]);
    trackAddToCartItems(newItems, total, deal.title);
    if (upgradeIndex === null) setCartOpen(true);
  };

  const handleUpdateCartQty = (id, size, color, change) => {
    const updated = cartItems.map(item => {
      if (item.id === id && item.selectedSize === size && item.selectedColor === color) {
        if (item.bundleKey) return item;
        const newQty = item.qty + change;
        if (change > 0 && !canPurchaseQuantity(item, color, size, newQty)) {
          const stock = getVariantStock(item, color, size);
          alert(stock === null ? 'Stock for this item is not confirmed yet.' : `Only ${stock} remaining for this option.`);
          return item;
        }
        return newQty > 0 ? { ...item, qty: newQty } : null;
      }
      return item;
    }).filter(Boolean);
    saveCartToStorage(updated);
  };

  const handleRemoveCartItem = (id, size, color, bundleKey) => {
    const target = cartItems.find(item => item.id === id && item.selectedSize === size && item.selectedColor === color && item.bundleKey === bundleKey);
    const updated = target?.bundleKey
      ? cartItems.filter(item => item.bundleKey !== target.bundleKey)
      : cartItems.filter(item => !(item.id === id && item.selectedSize === size && item.selectedColor === color && !item.bundleKey));
    saveCartToStorage(updated);
  };

  const handleClearCart = () => {
    saveCartToStorage([]);
    setCartNotes('');
  };

  // Email notification to Admin via EmailJS
  const sendOrderEmailNotification = (order) => {
    const itemsText = order.items.map(item => 
      `${item.title} (Size: ${item.selectedSize} × ${item.qty})`
    ).join(', ');

    const addressText = `${order.customer.address}, ${order.customer.city}, ${order.customer.province}, ${order.customer.country}`;

    // Get config from localStorage
    // M13: no keys are hardcoded here any more. Configure EmailJS in Admin
    // Settings (or move it to a server endpoint); without config the
    // notification is only logged. Rotate the previously committed keys.
    const serviceId = localStorage.getItem('emailjs_service_id');
    const templateId = localStorage.getItem('emailjs_template_id');
    const publicKey = localStorage.getItem('emailjs_public_key');
    const adminEmail = localStorage.getItem('admin_notify_email');

    if (!serviceId || !templateId || !publicKey || !adminEmail) {
      console.log('--- SIMULATED EMAIL NOTIFICATION TO ADMIN ---');
      console.log(`To: ${adminEmail}`);
      console.log(`Subject: 🚨 URGENT: NEW ORDER RECEIVED #${order.id}`);
      console.log(`Body: Customer ${order.customer.firstName} placed order #${order.id} totaling ${formatCurrency(order.total)}. Items: ${itemsText}`);
      console.log('Configure EmailJS keys in the Admin Settings tab to send real emails!');
      return;
    }

    fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          to_email: adminEmail,
          email_title: `🚨 URGENT: NEW ORDER RECEIVED #${order.id}`,
          order_id: order.id,
          customer_name: `${order.customer.firstName} ${order.customer.lastName}`,
          customer_email: order.customer.email,
          customer_phone: order.customer.phone,
          order_total: formatCurrency(order.total),
          order_items: itemsText,
          shipping_address: addressText,
          payment_method: order.paymentMethod === 'cod' ? 'COD' : 'CARD'
        }
      })
    })
    .then(res => {
      if (res.ok) console.log('Email notification sent successfully via EmailJS!');
      else res.text().then(err => console.error('EmailJS error response:', err));
    })
    .catch(err => console.error('Failed to send email notification:', err));
  };

  // Customer receipt via a Vercel server function, keeping the Resend key private.
  const sendCustomerOrderConfirmation = async (order) => {
    const payload = {
      orderId: order.id,
      date: order.date,
      customer: order.customer,
      items: order.items.map(item => ({
        title: item.title,
        size: item.selectedSize,
        color: item.selectedColor,
        quantity: item.qty,
        unitPrice: item.salePrice || item.price,
        orderType: item.orderType || 'STANDARD',
        launchName: item.launchName || '',
        expectedDispatchAt: item.expectedDispatchAt || null
      })),
      subtotal: order.subtotal,
      shippingCost: order.shippingCost,
      discountApplied: order.discountApplied,
      total: order.total,
      paymentMethod: order.paymentMethod
    };

    const response = await fetch('/api/send-order-confirmation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Confirmation email request failed (${response.status})`);
    }
  };

  const sendWhatsAppNotification = (order) => {
    const adminPhone = localStorage.getItem('admin_whatsapp_phone');
    const apiKey = localStorage.getItem('admin_whatsapp_apikey');

    if (!adminPhone || !apiKey) {
      console.log('WhatsApp notification skipped: Admin phone or CallMeBot API key not set in Admin settings.');
      return;
    }

    const itemsText = order.items.map(item => `${item.title} (${item.selectedSize}${item.selectedColor ? `, ${item.selectedColor}` : ''} x${item.qty})`).join('\n- ');
    const addressText = `${order.customer.address}, ${order.customer.city}`;

    const message = `🚨 *NEW BLACK LOOM ORDER!* 🚨\n\n*Order ID:* ${order.id}\n*Customer:* ${order.customer.firstName} ${order.customer.lastName}\n*Phone:* ${order.customer.phone}\n*Total:* Rs. ${order.total.toLocaleString()} (${order.paymentMethod.toUpperCase()})\n*Address:* ${addressText}\n\n*Items:* \n- ${itemsText}`;

    try {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(adminPhone)}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(apiKey)}`;
      fetch(url, { mode: 'no-cors' })
        .then(() => console.log('WhatsApp notification dispatched via CallMeBot API!'))
        .catch(err => console.error('CallMeBot WhatsApp error:', err));
    } catch (err) {
      console.error('Failed to send WhatsApp notification:', err);
    }
  };

  // Order Operations — C1/C2: orders are created ONLY by the trusted
  // server endpoint /api/create-order.js, which re-prices from Firestore,
  // validates the promo, decrements stock atomically and writes the order
  // in one transaction. The client never writes orders directly (rules
  // block it) and never trusts its own prices.
  const handlePlaceOrder = async (customerDetails, paymentMethod, appliedPromo = null, orderIdOverride = null) => {
    if (!cartItems.length) throw new Error('Your bag is empty.');
    // M12: one order ID per submit attempt — the endpoint treats it as the
    // idempotency key, so a retry after a lost response cannot double-order.
    const orderId = orderIdOverride || `BL-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;
    const subtotal = cartItems.reduce((acc, item) => acc + (item.salePrice || item.price) * item.qty, 0);
    const prepaidDiscount = paymentMethod === 'easypaisa' ? 100 : 0;
    let promoDiscountAmount = 0;
    if (appliedPromo) {
      // H5: caps are enforced server-side too; the client copy only exists
      // so a claimed-total mismatch is caught before the request is sent.
      promoDiscountAmount = appliedPromo.type === 'percent'
        ? Math.round(subtotal * (Math.min(Number(appliedPromo.value) || 0, 100) / 100))
        : Math.min(Number(appliedPromo.value) || 0, subtotal);
    }
    // Free shipping is decided on the PRE-DISCOUNT subtotal (M15 — policy,
    // made explicit here and in Checkout copy).
    const shippingCost = subtotal >= 5000 ? 0 : 299;
    const finalTotal = Math.max(0, subtotal + shippingCost - prepaidDiscount - promoDiscountAmount);

    const response = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        customer: customerDetails,
        items: cartItems.map(item => ({
          productId: item.originalId || item.id,
          quantity: item.qty,
          size: item.selectedSize,
          color: item.selectedColor,
          bundleKey: item.bundleKey || null,
          dealId: item.dealId || null,
          unitPrice: item.salePrice || item.price,
          orderType: item.orderType || 'STANDARD',
          launchName: item.launchName || '',
          expectedDispatchAt: item.expectedDispatchAt || null,
        })),
        paymentMethod,
        promoCode: appliedPromo ? appliedPromo.code : null,
        notes: cartNotes,
        subtotal, shippingCost,
        discountApplied: prepaidDiscount + promoDiscountAmount,
        total: finalTotal,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      // M12: rethrow the server's stock/availability message verbatim
      // instead of the old generic "contact support" alert.
      throw new Error(result.error || `Could not place the order (${response.status}). Please try again.`);
    }
    const summary = result.summary || result;
    const newOrder = {
      id: summary.orderId || summary.id || orderId,
      date: new Date().toISOString(),
      customer: customerDetails,
      items: [...cartItems],
      total: summary.total ?? finalTotal,
      subtotal: summary.subtotal ?? subtotal,
      shippingCost: summary.shippingCost ?? shippingCost,
      discountApplied: summary.discountApplied ?? (prepaidDiscount + promoDiscountAmount),
      appliedPromoCode: appliedPromo ? appliedPromo.code : null,
      paymentMethod,
      notes: cartNotes,
      status: 'PENDING',
      lookupToken: summary.lookupToken || null,
    };

    const updatedOrders = [newOrder, ...orders];
    saveOrdersToStorage(updatedOrders);
    sendOrderEmailNotification(newOrder);
    sendWhatsAppNotification(newOrder);

    try {
      await sendCustomerOrderConfirmation(newOrder);
    } catch (err) {
      // The order is stored, so an email outage must never lose the sale.
      console.error("Customer confirmation email failed:", err);
    }

    return newOrder;
  };


  // Admin inventory operations
  const handleAddProduct = async (newProd) => {
    const randomId = newProd.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(Math.random() * 1000);
    // M2: createdAt is what 'Newest first' sorts on — set it at creation.
    const productWithId = { ...newProd, id: randomId, createdAt: serverTimestamp() };
    const updated = [...products, productWithId];

    // Save to Firestore first before updating state to ensure sync
    try {
      await setDoc(doc(db, "products", randomId), productWithId);
      saveProductsToStorage(updated);
      alert("Product successfully added to catalog!");
    } catch (err) {
      console.error("Error saving product to Firestore:", err);
      alert("Database Error: " + err.message + "\n\nCould not add product online. Please check Firebase rules.");
    }
  };

  const handleDeleteProduct = async (id) => {
    const confirmed = window.confirm("Are you sure you want to delete this product?");
    if (!confirmed) return;

    const updated = products.filter(p => p.id !== id);

    // Delete from Firestore first
    try {
      await deleteDoc(doc(db, "products", id));
      saveProductsToStorage(updated);
      alert("Product successfully deleted!");
    } catch (err) {
      console.error("Error deleting product from Firestore:", err);
      alert("Database Error: " + err.message + "\n\nCould not delete product online.");
    }
  };

  const handleUpdateProduct = async (updatedProd, silent = false) => {
    const updated = products.map(p => p.id === updatedProd.id ? updatedProd : p);
    if (!updatedProd.createdAt) updatedProd = { ...updatedProd, createdAt: serverTimestamp() };

    // Update in Firestore first
    try {
      await setDoc(doc(db, "products", updatedProd.id), updatedProd);
      saveProductsToStorage(updated);
      if (!silent) alert("Product successfully updated!");
    } catch (err) {
      console.error("Error updating product in Firestore:", err);
      alert("Database Error: " + err.message + "\n\nCould not update product online.");
    }
  };

  const saveLaunchesLocally = updated => {
    setLaunches(updated);
    localStorage.setItem('black_loom_launches', JSON.stringify(updated));
  };

  const handleSaveLaunch = async (launch, existingId = null) => {
    const id = existingId || launch.slug;
    const payload = { ...launch, id, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'launches', id), payload);
    saveLaunchesLocally([payload, ...launches.filter(item => item.id !== id)]);
    return id;
  };

  const handleDeleteLaunch = async id => {
    if (!window.confirm('Delete this launch? Products and orders will remain untouched.')) return;
    await deleteDoc(doc(db, 'launches', id));
    saveLaunchesLocally(launches.filter(item => item.id !== id));
  };

  const handleImportDropProducts = async templates => {
    const merged = [...products];
    for (const template of templates) {
      await setDoc(doc(db, 'products', template.id), template, { merge: true });
      const index = merged.findIndex(product => product.id === template.id);
      if (index >= 0) merged[index] = { ...merged[index], ...template };
      else merged.push(template);
    }
    saveProductsToStorage(merged);
  };

  // Admin order operations
  const handleUpdateOrderStatus = async (orderId, newStatus, trackingNum = '', courierName = '') => {
    const currentOrder = orders.find(o => o.id === orderId);
    const cleanTrackingNum = trackingNum.trim();
    const cleanCourierName = courierName.trim();

    if (newStatus === 'DISPATCHED') {
      if (!currentOrder?.customer?.email) {
        alert("This order does not have a customer email address.");
        return;
      }
      if (!cleanCourierName || !cleanTrackingNum) {
        alert("Please enter both the courier name and tracking number.");
        return;
      }

      try {
        const idToken = await auth.currentUser?.getIdToken();
        if (!idToken) {
          alert("Please log in with an authorized owner account before dispatching an order.");
          return;
        }

        const emailResponse = await fetch('/api/send-dispatch-notification', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            orderId: currentOrder.id,
            customer: {
              firstName: currentOrder.customer.firstName,
              email: currentOrder.customer.email,
            },
            courierName: cleanCourierName,
            trackingNum: cleanTrackingNum,
          }),
        });

        if (!emailResponse.ok) {
          const result = await emailResponse.json().catch(() => ({}));
          throw new Error(result.error || `Dispatch email request failed (${emailResponse.status})`);
        }
      } catch (error) {
        console.error("Dispatch email failed:", error);
        alert(`Dispatch email was not sent: ${error.message}\n\nThe order status has not been changed. Please try again.`);
        return;
      }
    }

    const updated = orders.map(o => 
      o.id === orderId 
        ? { ...o, status: newStatus, trackingNum: cleanTrackingNum, courierName: cleanCourierName } 
        : o
    );

    // Update in Firestore
    try {
      const orderData = updated.find(o => o.id === orderId);
      if (orderData) {
        await setDoc(doc(db, "orders", orderId), orderData);
        saveOrdersToStorage(updated);
        alert(newStatus === 'DISPATCHED'
          ? "Order marked as dispatched and the customer email was sent!"
          : "Order status successfully updated!");
      }
    } catch (err) {
      console.error("Error updating order in Firestore:", err);
      alert("Database Error: " + err.message + "\n\nCould not update order online.");
    }
  };

  const handleDeleteOrder = async (orderId) => {
    const confirmed = window.confirm("Are you sure you want to delete this order?");
    if (!confirmed) return;

    const updated = orders.filter(o => o.id !== orderId);

    // Delete from Firestore
    try {
      await deleteDoc(doc(db, "orders", orderId));
      saveOrdersToStorage(updated);
      alert("Order successfully deleted!");
    } catch (err) {
      console.error("Error deleting order from Firestore:", err);
      alert("Database Error: " + err.message + "\n\nCould not delete order online.");
    }
  };

  const cartTotalItems = cartItems.reduce((acc, item) => acc + item.qty, 0);
  const previewProducts = (import.meta.env.DEV
    ? [...products, ...DEMO_PRODUCTS.filter(demo => !products.some(product => product.id === demo.id))]
    : products).map(nameBrimdana);
  const previewLaunches = import.meta.env.DEV && launches.length === 0 ? [DEMO_LAUNCH, DEMO_HOODIE_LAUNCH] : launches;

  const presentationTheme = previewTheme || activeTheme;
  const editorial = presentationTheme?.storefrontLayout === 'editorial';
  const ThemeHeader = editorial ? Header : LegacyHeader;
  const ThemeFooter = editorial ? Footer : LegacyFooter;
  const ThemeHome = editorial ? Home : LegacyHome;
  const ThemeLaunchPage = editorial ? LaunchPage : LegacyLaunchPage;
  const ThemeProductDetail = editorial ? ProductDetail : LegacyProductDetail;
  const ThemeAnnouncementBar = editorial ? AnnouncementBar : LegacyAnnouncementBar;

  return (
    <Router>
      <ScrollToTop />
      <CanonicalUpdater />
      <SpiderOverlay active={presentationTheme?.enableSpiderAnimation || presentationTheme?.themeId === 'spider'} />
      <StorefrontThemeContext.Provider value={editorial ? 'editorial' : 'legacy'}>
      <StorefrontShell editorial={editorial}>
        
        {/* Login Modal (only shown when triggered) */}
        {showLogin && !currentUser && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9998 }}>
            <div 
              onClick={() => setShowLogin(false)} 
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
            />
            <LoginGate onLogin={(user) => { setCurrentUser(user); setShowLogin(false); }} />
          </div>
        )}

        <StorefrontChrome editorial={editorial}>
        {/* Banner ticker top */}
        <ThemeAnnouncementBar activeTheme={presentationTheme} />

        {/* Brand header */}
        <ThemeHeader 
          cartCount={cartTotalItems} 
          onCartClick={() => setCartOpen(true)} 
          products={previewProducts}
          currentUser={currentUser}
          onLogout={handleLogout}
          categories={categories}
          launches={previewLaunches}
        />

        </StorefrontChrome>

        {/* Main Content pages area */}
        <main id="main-content" className="site-main" style={{ flexGrow: 1 }}>
          <Suspense fallback={<div style={{ padding: '6rem 0', textAlign: 'center' }}>Loading…</div>}>
          <Routes>
            <Route 
              path="/" 
              element={<ThemeHome products={previewProducts} launches={previewLaunches} deals={deals} productsLoading={productsLoading} onQuickAdd={handleQuickAdd} onAddDeal={handleAddDealToCart} activeTheme={presentationTheme} />}
            />

            <Route path="/drop/:slug" element={<ThemeLaunchPage launches={previewLaunches} products={previewProducts} onAddToCart={handleAddToCart} />} />
            
            <Route 
              path="/product/:id" 
              element={<ThemeProductDetail products={previewProducts} launches={previewLaunches} onAddToCart={handleAddToCart} />} 
            />
            
            <Route 
              path="/admin" 
              element={
                <Admin 
                  products={products.map(nameBrimdana)}
                  orders={orders}
                  currentUser={currentUser}
                  promoCodes={promoCodes}
                  deals={deals}
                  categories={categories}
                  activeTheme={activeTheme}
                  launches={launches}
                  onSaveLaunch={handleSaveLaunch}
                  onDeleteLaunch={handleDeleteLaunch}
                  onImportDropProducts={handleImportDropProducts}
                  onSaveDropProduct={(product) => handleUpdateProduct(product, true)}
                  onSaveTheme={handleSaveTheme}
                  onAddProduct={handleAddProduct} 
                  onDeleteProduct={handleDeleteProduct} 
                  onUpdateProduct={handleUpdateProduct} 
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                  onDeleteOrder={handleDeleteOrder}
                  onAddPromoCode={handleAddPromoCode}
                  onDeletePromoCode={handleDeletePromoCode}
                  onTogglePromoCode={handleTogglePromoCode}
                  onSaveDeal={handleSaveDeal}
                  onDeleteDeal={handleDeleteDeal}
                  onToggleDeal={handleToggleDeal}
                  onSaveCategory={handleSaveCategory}
                  onDeleteCategory={handleDeleteCategory}
                />
              } 
            />

            <Route 
              path="/checkout" 
              element={
                <Checkout 
                  cartItems={cartItems} 
                  orders={orders}
                  onClearCart={handleClearCart} 
                  onPlaceOrder={handlePlaceOrder}
                  currentUser={currentUser}
                  promoCodes={promoCodes}
                  products={previewProducts}
                  launches={previewLaunches}
                  onUpgradeCombo={handleAddDealToCart}
                />
              } 
            />

            <Route 
              path="/track" 
              element={<TrackOrder orders={orders} />} 
            />

            <Route 
              path="/account" 
              element={
                <Account 
                  currentUser={currentUser}
                  orders={orders}
                  onLogout={handleLogout}
                  onLoginClick={() => setShowLogin(true)}
                />
              } 
            />
            <Route path="/shop" element={<Navigate to="/?collection=all" replace />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </main>

        <StorefrontChrome editorial={editorial}>
        {/* Global Footer */}
        <ThemeFooter currentUser={currentUser} />

        {/* Slide-out Cart Panel overlay */}
        <CartDrawer 
          isOpen={cartOpen} 
          onClose={() => setCartOpen(false)} 
          cartItems={cartItems}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          cartNotes={cartNotes}
          onNotesChange={(value) => { setCartNotes(value); try { localStorage.setItem('black_loom_cart_notes', value); } catch { /* ignore */ } }}
        />

        {/* Global Shipping Policy Modal Popup */}
        <ShippingModal />

        {/* Global Return Policy Modal Popup */}
        <ReturnPolicyModal />

        {/* Global About Us Modal Popup */}
        <AboutUsModal />

        {/* Global How To Buy Modal Popup */}
        <HowToBuyModal />

        {/* Global Payment Modal Popup */}
        <PaymentModal />

        {/* Global Contact Us Modal Popup */}
        <ContactUsModal />

        {/* Global Shopping Guide Modal Popup */}
        <ShoppingGuideModal />





        </StorefrontChrome>
      </StorefrontShell>
      </StorefrontThemeContext.Provider>
    </Router>
  );
}

export default App;

