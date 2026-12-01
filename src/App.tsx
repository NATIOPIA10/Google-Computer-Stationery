import { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AnimatePresence, motion } from 'motion/react';
import { AdminAccessGate } from './components/AdminAccessGate';
import { AdminShell } from './components/AdminShell';
import { AnalyticsView } from './components/AnalyticsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { GalleriesView } from './components/GalleriesView';
import { Header } from './components/Header';
import { InventoryView } from './components/InventoryView';
import { OrderBagDrawer } from './components/OrderBagDrawer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { StorefrontView } from './components/StorefrontView';
import { UserOrdersView } from './components/UserOrdersView';
import { WorkspaceBar } from './components/WorkspaceBar';
import { GALLERY_FRAMES, SEED_PRODUCTS } from './data/catalog';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
  toMillis,
} from './firebase';
import type {
  AdminTab,
  CartItem,
  Customer,
  GalleryFrame,
  InventoryLog,
  Order,
  PortalMode,
  Product,
  ProductCategory,
  UserTab,
  WorkspaceTab,
} from './types';

function AppShell() {
  const [portalMode, setPortalMode] = useState<PortalMode>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#admin') {
      return 'admin';
    }
    return 'user';
  });
  const [userTab, setUserTab] = useState<UserTab>('storefront');
  const [adminTab, setAdminTab] = useState<AdminTab>('inventory');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('gcs_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pricingTier, setPricingTier] = useState<'retail' | 'wholesale'>('retail');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Real-time Firestore state
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [customGalleries, setCustomGalleries] = useState<GalleryFrame[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);
  const autoSeededRef = useRef(false);

  // Cart & Modals
  const [cart, setCart] = useState<CartItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('gcs_cart');
        if (raw) return JSON.parse(raw) as CartItem[];
      } catch {
        // Ignore storage errors
      }
    }
    return [];
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [lightboxFrame, setLightboxFrame] = useState<GalleryFrame | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Admin inventory quick triggers from sidebar/topbar
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [openAddTrigger, setOpenAddTrigger] = useState(0);
  const [lowStockTrigger, setLowStockTrigger] = useState(0);
  const [ledgerTrigger, setLedgerTrigger] = useState(0);
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('gcs_theme', theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  // Persist cart
  useEffect(() => {
    try {
      window.localStorage.setItem('gcs_cart', JSON.stringify(cart));
    } catch {
      // Ignore storage error
    }
  }, [cart]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Test Firestore connection on boot
  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener & automatic customer profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser && nextUser.emailVerified) {
        try {
          const customerRef = doc(db, 'customers', nextUser.uid);
          const snap = await getDoc(customerRef);
          if (!snap.exists()) {
            await setDoc(customerRef, {
              uid: nextUser.uid,
              displayName: (nextUser.displayName || 'Customer').slice(0, 100),
              email: (nextUser.email || '').slice(0, 150),
              phone: '',
              company: '',
              city: 'Addis Ababa',
              segment: 'Retail',
              totalOrders: 0,
              totalSpent: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          try {
            handleFirestoreError(
              error,
              OperationType.WRITE,
              `customers/${nextUser.uid}`
            );
          } catch (wrapped) {
            setAsyncError(wrapped as Error);
          }
        }
      }
    });
    return () => unsub();
  }, []);

  // Real-time Products listener
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'products'),
      (snapshot) => {
        const items: Product[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        items.sort((a, b) => Number(b.featured) - Number(a.featured));
        setFirestoreProducts(items);
        setLoadingProducts(false);
      },
      (error) => {
        setLoadingProducts(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'products');
        } catch (wrapped) {
          setAsyncError(wrapped as Error);
        }
      }
    );
    return () => unsub();
  }, []);

  // Real-time Custom Galleries listener
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'galleries'),
      (snapshot) => {
        const items: GalleryFrame[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            collection: data.collection,
            caption: String(data.caption || ''),
            technicalNote: String(data.technicalNote || ''),
            origin: String(data.origin || 'Showroom Import'),
            imageUrl: String(data.imageUrl || ''),
            linkedProductId: data.linkedProductId ? String(data.linkedProductId) : undefined,
            fallbackIcon: 'laptop',
            aspectRatio: '4:3',
            isCustom: true,
            createdBy: String(data.createdBy || ''),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setCustomGalleries(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'galleries');
      }
    );
    return () => unsub();
  }, []);

  const syncCatalogToFirestore = async (
    targetUser: User,
    currentLiveProducts: Product[]
  ) => {
    const existingIds = new Set(currentLiveProducts.map((p) => p.id));
    const missingSeedItems = SEED_PRODUCTS.filter((item) => !existingIds.has(item.id));
    if (missingSeedItems.length === 0) {
      setSeedError(null);
      return;
    }

    setSyncingCatalog(true);
    setSeedError(null);
    try {
      // Commit products first, then initial stock logs so parent existence is guaranteed
      const productsBatch = writeBatch(db);
      for (const item of missingSeedItems) {
        productsBatch.set(doc(db, 'products', item.id), {
          sku: item.sku,
          name: item.name,
          brand: item.brand,
          category: item.category,
          price: item.price,
          wholesalePrice: item.wholesalePrice,
          stockCount: item.stockCount,
          reorderThreshold: item.reorderThreshold,
          unit: item.unit,
          description: item.description,
          specs: item.specs,
          imageUrl: item.imageUrl,
          featured: item.featured,
          totalSold: item.totalSold,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await productsBatch.commit();

      const logsBatch = writeBatch(db);
      for (const item of missingSeedItems) {
        logsBatch.set(doc(collection(db, 'inventoryLogs')), {
          productId: item.id,
          productName: item.name,
          sku: item.sku,
          changeType: 'Initial Stock',
          delta: item.stockCount,
          previousStock: 0,
          newStock: item.stockCount,
          actorUid: targetUser.uid,
          actorName: targetUser.displayName || targetUser.email || 'Admin',
          note: 'Warehouse catalog synchronization',
          createdAt: serverTimestamp(),
        });
      }
      await logsBatch.commit();
      notify(`Synchronized ${missingSeedItems.length} catalog SKUs to Firestore.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to synchronize warehouse catalog.';
      setSeedError(message);
      try {
        handleFirestoreError(error, OperationType.WRITE, 'products');
      } catch {
        // Logged via handleFirestoreError; surfaced in seedError state for retry
      }
    } finally {
      setSyncingCatalog(false);
    }
  };

  // Reset auto-seed guard if user logs out or switches away from admin
  useEffect(() => {
    if (!user || !isAdmin) {
      autoSeededRef.current = false;
      setSeedError(null);
    }
  }, [user, isAdmin]);

  // Auto-seed initial or newly added catalog SKUs once when verified Admin logs in
  useEffect(() => {
    if (!authReady || !isAdmin || !user || loadingProducts || autoSeededRef.current) {
      return;
    }

    const existingIds = new Set(firestoreProducts.map((p) => p.id));
    const missingSeedItems = SEED_PRODUCTS.filter((item) => !existingIds.has(item.id));
    if (missingSeedItems.length === 0) {
      autoSeededRef.current = true;
      return;
    }

    autoSeededRef.current = true;
    void syncCatalogToFirestore(user, firestoreProducts);
  }, [authReady, isAdmin, user, loadingProducts, firestoreProducts]);

  // Real-time Orders listener (only when authenticated)
  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      return;
    }

    const q = isAdmin
      ? collection(db, 'orders')
      : query(collection(db, 'orders'), where('customerId', '==', user.uid));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list: Order[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Order, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setOrders(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );
    return () => unsub();
  }, [authReady, user, isAdmin]);

  // Real-time Customers listener (only when authenticated)
  useEffect(() => {
    if (!authReady || !user) {
      setCustomers([]);
      return;
    }

    if (isAdmin) {
      const unsub = onSnapshot(
        collection(db, 'customers'),
        (snapshot) => {
          const list: Customer[] = snapshot.docs.map((d) => ({
            ...(d.data() as Customer),
          }));
          list.sort((a, b) => b.totalSpent - a.totalSpent);
          setCustomers(list);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'customers');
        }
      );
      return () => unsub();
    } else {
      const unsub = onSnapshot(
        doc(db, 'customers', user.uid),
        (snap) => {
          if (snap.exists()) {
            setCustomers([snap.data() as Customer]);
          } else {
            setCustomers([]);
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, `customers/${user.uid}`);
        }
      );
      return () => unsub();
    }
  }, [authReady, user, isAdmin]);

  // Real-time Inventory Logs listener (Admin only)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setInventoryLogs([]);
      return;
    }

    const unsub = onSnapshot(
      collection(db, 'inventoryLogs'),
      (snapshot) => {
        const list: InventoryLog[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<InventoryLog, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setInventoryLogs(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'inventoryLogs');
      }
    );
    return () => unsub();
  }, [authReady, user, isAdmin]);

  const isFirestoreSeeded = firestoreProducts.length > 0;
  const products = useMemo(() => {
    if (!isFirestoreSeeded) return SEED_PRODUCTS;
    const liveIds = new Set(firestoreProducts.map((p) => p.id));
    const unseededNew = SEED_PRODUCTS.filter((sp) => !liveIds.has(sp.id));
    return [...unseededNew, ...firestoreProducts];
  }, [isFirestoreSeeded, firestoreProducts]);
  const allGalleryFrames = useMemo(
    () => [...customGalleries, ...GALLERY_FRAMES],
    [customGalleries]
  );

  const customerProfile = useMemo(() => {
    if (!user) return null;
    return customers.find((c) => c.uid === user.uid) || null;
  }, [customers, user]);

  const cartQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.productId] = item.quantity;
    }
    return map;
  }, [cart]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      const currentQty = existing ? existing.quantity : 0;
      const nextQty = Math.min(product.stockCount, currentQty + qty);
      if (nextQty <= currentQty) return prev;
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: nextQty } : i
        );
      }
      return [...prev, { productId: product.id, quantity: nextQty }];
    });
    notify(`Added ${product.name} to Order Bag`);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    const product = products.find((p) => p.id === productId);
    const maxStock = product ? product.stockCount : 1;
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? {
                ...item,
                quantity: Math.min(maxStock, Math.max(0, item.quantity + delta)),
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google Sign-In error:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Sign-Out error:', error);
    }
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback visual state if iframe restricts fullscreen API
      setIsFullscreen((prev) => !prev);
    }
  };

  const activeTab: WorkspaceTab = portalMode === 'admin' ? adminTab : userTab;

  const handleSwitchPortal = (nextMode: PortalMode) => {
    setPortalMode(nextMode);
    if (typeof window !== 'undefined') {
      const nextHash = nextMode === 'admin' ? '#admin' : '';
      window.history.replaceState(null, '', nextHash || window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: WorkspaceTab) => {
    if (portalMode === 'admin') {
      setAdminTab(tab as AdminTab);
    } else {
      setUserTab(tab as UserTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stockCount <= p.reorderThreshold).length,
    [products]
  );

  const toastPortal = (
    <AnimatePresence>
      {toastMsg && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.18 }}
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-stone-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-medium shadow-lg"
        >
          {toastMsg}
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (portalMode === 'admin' && isAdmin && user) {
    return (
      <>
        <AdminShell
          activeTab={adminTab}
          onSelectTab={(tab) => {
            setAdminTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackToShop={() => handleSwitchPortal('user')}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          user={user}
          onSignOut={handleSignOut}
          searchQuery={adminSearchQuery}
          onSearchChange={setAdminSearchQuery}
          lowStockCount={lowStockCount}
          onOpenAddSku={() => setOpenAddTrigger((c) => c + 1)}
          onSelectLowStockFilter={() => setLowStockTrigger((c) => c + 1)}
          onJumpToLedger={() => setLedgerTrigger((c) => c + 1)}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`admin-${adminTab}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {adminTab === 'inventory' && (
                <InventoryView
                  products={products}
                  isFirestoreSeeded={isFirestoreSeeded}
                  inventoryLogs={inventoryLogs}
                  user={user}
                  isAdmin={isAdmin}
                  onSignIn={handleSignIn}
                  onSyncCatalog={() =>
                    user ? syncCatalogToFirestore(user, firestoreProducts) : Promise.resolve()
                  }
                  syncingCatalog={syncingCatalog}
                  seedError={seedError}
                  externalSearchQuery={adminSearchQuery}
                  onExternalSearchChange={setAdminSearchQuery}
                  openAddTrigger={openAddTrigger}
                  lowStockTrigger={lowStockTrigger}
                  ledgerTrigger={ledgerTrigger}
                />
              )}

              {adminTab === 'analytics' && (
                <AnalyticsView
                  products={products}
                  orders={orders}
                  customers={customers}
                  user={user}
                  isAdmin={isAdmin}
                  onSignIn={handleSignIn}
                  externalSearchQuery={adminSearchQuery}
                />
              )}

              {adminTab === 'galleries' && (
                <GalleriesView
                  products={products}
                  galleryFrames={allGalleryFrames}
                  activeLightboxFrame={lightboxFrame}
                  onOpenLightbox={setLightboxFrame}
                  onCloseLightbox={() => setLightboxFrame(null)}
                  onAddToCart={handleAddToCart}
                  user={user}
                  isAdmin={isAdmin}
                  onSignIn={handleSignIn}
                  managementMode={true}
                  externalSearchQuery={adminSearchQuery}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </AdminShell>
        {toastPortal}
      </>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F7FAF8] dark:bg-slate-950 text-stone-900 dark:text-slate-100 transition-colors duration-200">
      <Header
        portalMode={portalMode}
        onSwitchPortal={handleSwitchPortal}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        isAdmin={isAdmin}
        isSignedIn={Boolean(user)}
        onSignIn={handleSignIn}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <WorkspaceBar
        portalMode={portalMode}
        onSwitchPortal={handleSwitchPortal}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        pricingTier={pricingTier}
        onChangePricingTier={setPricingTier}
        user={user}
        isAdmin={isAdmin}
        authLoading={!authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${portalMode}-${activeTab}-${portalMode === 'admin' && !isAdmin ? 'gate' : 'view'}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {portalMode === 'user' ? (
              <>
                {userTab === 'storefront' && (
                  <StorefrontView
                    products={products}
                    galleryFrames={allGalleryFrames}
                    loadingProducts={loadingProducts}
                    pricingTier={pricingTier}
                    onChangePricingTier={setPricingTier}
                    cartQuantities={cartQuantities}
                    onAddToCart={handleAddToCart}
                    onInspectProduct={setInspectedProduct}
                    onNavigateTab={(tab) => {
                      setUserTab(tab);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onOpenGalleryFrame={(frame) => {
                      setUserTab('galleries');
                      setLightboxFrame(frame);
                    }}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    selectedCategory={selectedCategory}
                    onSelectCategory={setSelectedCategory}
                  />
                )}

                {userTab === 'galleries' && (
                  <GalleriesView
                    products={products}
                    galleryFrames={allGalleryFrames}
                    activeLightboxFrame={lightboxFrame}
                    onOpenLightbox={setLightboxFrame}
                    onCloseLightbox={() => setLightboxFrame(null)}
                    onAddToCart={handleAddToCart}
                    user={user}
                    isAdmin={isAdmin}
                    onSignIn={handleSignIn}
                    managementMode={false}
                  />
                )}

                {userTab === 'orders' && (
                  <UserOrdersView
                    orders={orders}
                    user={user}
                    onSignIn={handleSignIn}
                    onBrowseStorefront={() => {
                      setUserTab('storefront');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                )}
              </>
            ) : (
              <AdminAccessGate
                user={user}
                authLoading={!authReady}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                onBackToShop={() => handleSwitchPortal('user')}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer
        portalMode={portalMode}
        onSelectUserTab={(tab) => {
          setPortalMode('user');
          setUserTab(tab);
          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectCategory={setSelectedCategory}
        onOpenAdmin={() => handleSwitchPortal('admin')}
      />

      <ProductDetailModal
        product={inspectedProduct}
        galleryFrames={allGalleryFrames}
        pricingTier={pricingTier}
        inCartQty={inspectedProduct ? cartQuantities[inspectedProduct.id] || 0 : 0}
        onClose={() => setInspectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <OrderBagDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        isFirestoreSeeded={isFirestoreSeeded}
        pricingTier={pricingTier}
        user={user}
        isAdmin={isAdmin}
        syncingCatalog={syncingCatalog}
        seedError={seedError}
        onSyncCatalog={() =>
          user ? syncCatalogToFirestore(user, firestoreProducts) : Promise.resolve()
        }
        customerProfile={customerProfile}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onSignIn={handleSignIn}
        onOrderComplete={() => {
          notify('Order confirmed and live stock updated');
        }}
      />

      {toastPortal}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
