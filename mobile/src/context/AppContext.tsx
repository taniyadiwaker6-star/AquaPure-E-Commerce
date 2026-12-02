import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { DEFAULT_PRODUCTS } from '../data/catalog';
import { darkTheme, lightTheme, type AppTheme } from '../theme/colors';
import {
  registerForPushNotificationsAsync,
  triggerLocalNotification,
} from '../services/notifications';
import type {
  AppNotification,
  CartItem,
  CustomerAddress,
  CustomerProfile,
  DealerProfile,
  Order,
  Product,
  ServiceRequest,
  UserRole,
} from '../types';

interface AppContextValue {
  user: User | null;
  role: UserRole | null;
  customerProfile: CustomerProfile | null;
  dealerProfile: DealerProfile | null;
  authReady: boolean;
  hasSeenOnboarding: boolean;
  completeOnboarding: () => Promise<void>;
  products: Product[];
  productsLoading: boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  orders: Order[];
  serviceRequests: ServiceRequest[];
  notifications: AppNotification[];
  unreadNotifications: number;
  theme: AppTheme;
  toggleTheme: () => void;
  getEffectivePrice: (product: Product) => number;
  addToCart: (product: Product, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  registerCustomer: (data: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  registerDealer: (data: {
    businessName: string;
    contactName: string;
    email: string;
    phone: string;
    gstNumber: string;
    city: string;
    address: string;
    password: string;
  }) => Promise<void>;
  loginWithRole: (
    email: string,
    password: string,
    expectedRole: UserRole
  ) => Promise<void>;
  logout: () => Promise<void>;
  saveCustomerAddress: (address: CustomerAddress) => Promise<void>;
  updateCustomerProfile: (data: { name: string; phone: string }) => Promise<void>;
  updateDealerProfile: (data: {
    contactName: string;
    phone: string;
    address: string;
    city: string;
  }) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  bookServiceRequest: (payload: {
    productName: string;
    serviceType: string;
    preferredDate: string;
    preferredSlot: string;
    address: string;
    lat?: number;
    lng?: number;
    notes: string;
  }) => Promise<string>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'aquapure_cart_v1';
const THEME_STORAGE_KEY = 'aquapure_theme_v1';
const ONBOARDING_KEY = 'aquapure_onboarded_v1';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [dealerProfile, setDealerProfile] = useState<DealerProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [productsLoading, setProductsLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isDark, setIsDark] = useState(false);

  const knownNotificationIds = useRef<Set<string>>(new Set());
  const firstNotifLoad = useRef(true);

  // Restore local preferences & cart
  useEffect(() => {
    (async () => {
      try {
        const [savedCart, savedTheme, onboarded] = await Promise.all([
          AsyncStorage.getItem(CART_STORAGE_KEY),
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(ONBOARDING_KEY),
        ]);
        if (savedCart) setCart(JSON.parse(savedCart));
        if (savedTheme === 'dark') setIsDark(true);
        if (onboarded === 'true') setHasSeenOnboarding(true);
      } catch {
        // Ignore storage errors
      }
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)).catch(() => {});
  }, [cart]);

  const completeOnboarding = useCallback(async () => {
    setHasSeenOnboarding(true);
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      AsyncStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light').catch(() => {});
      return next;
    });
  }, []);

  // Listen to Firebase Auth state & resolve Customer vs Dealer role
  useEffect(() => {
    if (!auth || !db) {
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setUser(null);
        setRole(null);
        setCustomerProfile(null);
        setDealerProfile(null);
        setOrders([]);
        setServiceRequests([]);
        setNotifications([]);
        firstNotifLoad.current = true;
        knownNotificationIds.current.clear();
        setAuthReady(true);
        return;
      }

      setUser(u);
      try {
        const [custSnap, dealerSnap] = await Promise.all([
          getDoc(doc(db!, 'customers', u.uid)),
          getDoc(doc(db!, 'dealers', u.uid)),
        ]);

        if (dealerSnap.exists()) {
          const dData = { uid: u.uid, ...dealerSnap.data() } as DealerProfile;
          setDealerProfile(dData);
          setCustomerProfile(null);
          setRole('dealer');
        } else if (custSnap.exists()) {
          const cData = { uid: u.uid, ...custSnap.data() } as CustomerProfile;
          setCustomerProfile(cData);
          setDealerProfile(null);
          setRole('customer');
        }

        // Register push notification token cleanly
        const token = await registerForPushNotificationsAsync();
        if (token) {
          const col = dealerSnap.exists() ? 'dealers' : custSnap.exists() ? 'customers' : null;
          if (col) {
            updateDoc(doc(db!, col, u.uid), { fcmToken: token }).catch(() => {});
          }
        }
      } catch {
        // Handled on explicit login
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Real-time Firestore Catalog Listener (subscribes once authenticated per Firestore rules;
  // falls back to DEFAULT_PRODUCTS while signed out or if empty/unconfigured)
  useEffect(() => {
    if (!db || !user) {
      setProducts(DEFAULT_PRODUCTS);
      setProductsLoading(false);
      return;
    }
    setProductsLoading(true);
    const unsub = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Product);
          list.sort((a, b) => a.name.localeCompare(b.name));
          setProducts(list);
        } else {
          setProducts(DEFAULT_PRODUCTS);
        }
        setProductsLoading(false);
      },
      () => {
        setProducts(DEFAULT_PRODUCTS);
        setProductsLoading(false);
      }
    );
    return () => unsub();
  }, [user]);

  // Real-time User Orders, Service Requests & Notifications Listeners
  useEffect(() => {
    if (!db || !user || !role) return;

    const unsubOrders = onSnapshot(
      query(
        collection(db, 'orders'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => {
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order));
      },
      () => {}
    );

    const unsubServices = onSnapshot(
      query(
        collection(db, 'serviceRequests'),
        where('customerId', '==', user.uid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => {
        setServiceRequests(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ServiceRequest)
        );
      },
      () => {}
    );

    const unsubNotifs = onSnapshot(
      query(
        collection(db, 'notifications'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AppNotification);
        if (!firstNotifLoad.current) {
          for (const n of list) {
            if (!knownNotificationIds.current.has(n.id) && !n.read) {
              triggerLocalNotification(n.title, n.body);
            }
          }
        }
        list.forEach((n) => knownNotificationIds.current.add(n.id));
        firstNotifLoad.current = false;
        setNotifications(list);
      },
      () => {}
    );

    // Keep customer/dealer profile synced live
    const profileCol = role === 'dealer' ? 'dealers' : 'customers';
    const unsubProfile = onSnapshot(doc(db, profileCol, user.uid), (snap) => {
      if (!snap.exists()) return;
      if (role === 'dealer') {
        setDealerProfile({ uid: snap.id, ...snap.data() } as DealerProfile);
      } else {
        setCustomerProfile({ uid: snap.id, ...snap.data() } as CustomerProfile);
      }
    });

    return () => {
      unsubOrders();
      unsubServices();
      unsubNotifs();
      unsubProfile();
    };
  }, [user, role]);

  const getEffectivePrice = useCallback(
    (product: Product) => (role === 'dealer' ? product.wholesalePrice : product.price),
    [role]
  );

  const addToCart = useCallback(
    (product: Product, qty?: number) => {
      const increment = qty ?? (role === 'dealer' ? product.minBulkQty || 1 : 1);
      setCart((prev) => {
        const existing = prev.find((i) => i.product.id === product.id);
        if (existing) {
          return prev.map((i) =>
            i.product.id === product.id ? { ...i, quantity: i.quantity + increment } : i
          );
        }
        return [...prev, { product, quantity: increment }];
      });
    },
    [role]
  );

  const updateCartQty = useCallback((productId: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((i) => i.product.id !== productId);
      return prev.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i));
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const registerCustomer = useCallback(
    async (data: { name: string; email: string; phone: string; password: string }) => {
      if (!auth || !db) throw new Error('Firebase is not configured.');
      const cred = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
      const referralCode = `AQUA-${data.name.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase()}${Math.floor(10 + Math.random() * 90)}`;
      const profile: CustomerProfile = {
        uid: cred.user.uid,
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        role: 'customer',
        addresses: [],
        referralCode,
      };
      await setDoc(doc(db, 'customers', cred.user.uid), {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCustomerProfile(profile);
      setDealerProfile(null);
      setRole('customer');
    },
    []
  );

  const registerDealer = useCallback(
    async (data: {
      businessName: string;
      contactName: string;
      email: string;
      phone: string;
      gstNumber: string;
      city: string;
      address: string;
      password: string;
    }) => {
      if (!auth || !db) throw new Error('Firebase is not configured.');
      const cred = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
      const profile: DealerProfile = {
        uid: cred.user.uid,
        businessName: data.businessName.trim(),
        contactName: data.contactName.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        gstNumber: data.gstNumber.trim(),
        city: data.city.trim(),
        address: data.address.trim(),
        role: 'dealer',
        status: 'active',
        discountTier: 'wholesale',
      };
      await setDoc(doc(db, 'dealers', cred.user.uid), {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setDealerProfile(profile);
      setCustomerProfile(null);
      setRole('dealer');
    },
    []
  );

  const loginWithRole = useCallback(
    async (email: string, password: string, expectedRole: UserRole) => {
      if (!auth || !db) throw new Error('Firebase is not configured.');
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const targetCol = expectedRole === 'dealer' ? 'dealers' : 'customers';
      const snap = await getDoc(doc(db, targetCol, cred.user.uid));
      if (!snap.exists()) {
        await signOut(auth);
        throw new Error(
          `No ${expectedRole} account found for this email. Please switch login tab or register.`
        );
      }
      if (expectedRole === 'dealer') {
        const dData = { uid: cred.user.uid, ...snap.data() } as DealerProfile;
        if (dData.status === 'suspended') {
          await signOut(auth);
          throw new Error('This dealer account is suspended. Contact AquaPure Admin.');
        }
        setDealerProfile(dData);
        setCustomerProfile(null);
        setRole('dealer');
      } else {
        setCustomerProfile({ uid: cred.user.uid, ...snap.data() } as CustomerProfile);
        setDealerProfile(null);
        setRole('customer');
      }
    },
    []
  );

  const logout = useCallback(async () => {
    if (auth) await signOut(auth);
    setCart([]);
  }, []);

  const saveCustomerAddress = useCallback(
    async (address: CustomerAddress) => {
      if (!db || !user || !customerProfile) return;
      const existing = customerProfile.addresses || [];
      const filtered = existing.filter((a) => a.id !== address.id);
      const updated = address.isDefault
        ? [address, ...filtered.map((a) => ({ ...a, isDefault: false }))]
        : [...filtered, address];
      await updateDoc(doc(db, 'customers', user.uid), {
        addresses: updated,
        updatedAt: serverTimestamp(),
      });
    },
    [user, customerProfile]
  );

  const updateCustomerProfile = useCallback(
    async (data: { name: string; phone: string }) => {
      if (!db || !user) return;
      await updateDoc(doc(db, 'customers', user.uid), {
        name: data.name.trim(),
        phone: data.phone.trim(),
        updatedAt: serverTimestamp(),
      });
    },
    [user]
  );

  const updateDealerProfile = useCallback(
    async (data: {
      contactName: string;
      phone: string;
      address: string;
      city: string;
    }) => {
      if (!db || !user) return;
      await updateDoc(doc(db, 'dealers', user.uid), {
        contactName: data.contactName.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
        city: data.city.trim(),
        updatedAt: serverTimestamp(),
      });
    },
    [user]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    if (!db) return;
    await updateDoc(doc(db, 'notifications', id), { read: true });
  }, []);

  const bookServiceRequest = useCallback(
    async (payload: {
      productName: string;
      serviceType: string;
      preferredDate: string;
      preferredSlot: string;
      address: string;
      lat?: number;
      lng?: number;
      notes: string;
    }) => {
      if (!db || !user || !customerProfile) {
        throw new Error('Please sign in as a customer to book service.');
      }
      const requestId = `SRV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
      await setDoc(doc(db, 'serviceRequests', requestId), {
        requestId,
        customerId: user.uid,
        customerName: customerProfile.name,
        customerEmail: customerProfile.email,
        customerPhone: customerProfile.phone,
        ...payload,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        userId: user.uid,
        title: `Service Booked (${requestId})`,
        body: `Your ${payload.serviceType} request for ${payload.preferredDate} is pending technician assignment.`,
        type: 'service_update',
        relatedId: requestId,
        read: false,
        createdAt: serverTimestamp(),
      });
      return requestId;
    },
    [user, customerProfile]
  );

  const cartCount = useMemo(
    () => cart.reduce((s, item) => s + item.quantity, 0),
    [cart]
  );
  const cartSubtotal = useMemo(
    () =>
      cart.reduce(
        (s, item) => s + getEffectivePrice(item.product) * item.quantity,
        0
      ),
    [cart, getEffectivePrice]
  );
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const theme = isDark ? darkTheme : lightTheme;

  const value: AppContextValue = {
    user,
    role,
    customerProfile,
    dealerProfile,
    authReady,
    hasSeenOnboarding,
    completeOnboarding,
    products,
    productsLoading,
    cart,
    cartCount,
    cartSubtotal,
    orders,
    serviceRequests,
    notifications,
    unreadNotifications,
    theme,
    toggleTheme,
    getEffectivePrice,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    registerCustomer,
    registerDealer,
    loginWithRole,
    logout,
    saveCustomerAddress,
    updateCustomerProfile,
    updateDealerProfile,
    markNotificationRead,
    bookServiceRequest,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
