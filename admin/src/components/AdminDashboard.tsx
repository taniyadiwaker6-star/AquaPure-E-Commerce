'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Clock,
  Droplets,
  Edit3,
  ExternalLink,
  IndianRupee,
  Lock,
  MapPin,
  PackagePlus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { auth, db, isFirebaseConfigured, useEmulator } from '@/lib/firebase';
import { DEFAULT_PRODUCTS } from '@/data/catalog';
import { AdminShell, type AdminTab } from '@/components/AdminShell';
import { AnalyticsCharts } from '@/components/AnalyticsCharts';
import { ModalDialog } from '@/components/ConfirmDialog';
import {
  CATEGORIES,
  type Customer,
  type Dealer,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type ServiceRequest,
  type ServiceStatus,
} from '@/types/aquapure';

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  approved: 'bg-sky-50 text-sky-800 ring-sky-200',
  processing: 'bg-blue-50 text-blue-800 ring-blue-200',
  shipped: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  delivered: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  completed: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  assigned: 'bg-cyan-50 text-cyan-800 ring-cyan-200',
  rejected: 'bg-rose-50 text-rose-800 ring-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  failed: 'bg-rose-50 text-rose-700 ring-rose-200',
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  suspended: 'bg-rose-50 text-rose-700 ring-rose-200',
};

function formatDate(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
    return (ts as { toDate: () => Date }).toDate().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  return new Date(String(ts)).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [authLoading, setAuthLoading] = useState(Boolean(auth && db));
  const [authError, setAuthError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);

  // Filters & search
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderRoleFilter, setOrderRoleFilter] = useState<string>('all');
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('all');
  const [serviceSearch, setServiceSearch] = useState('');
  const [serviceStatusFilter, setServiceStatusFilter] = useState<string>('all');
  const [customerSearch, setCustomerSearch] = useState('');
  const [dealerSearch, setDealerSearch] = useState('');

  // Modals
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  // Product Form State
  const [prodName, setProdName] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('RO Purifiers');
  const [prodPrice, setProdPrice] = useState('');
  const [prodOriginalPrice, setProdOriginalPrice] = useState('');
  const [prodWholesalePrice, setProdWholesalePrice] = useState('');
  const [prodMinBulk, setProdMinBulk] = useState('5');
  const [prodStock, setProdStock] = useState('25');
  const [prodImageUrl, setProdImageUrl] = useState('/products/ro-01.png');
  const [prodDescription, setProdDescription] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Auth & Role Verification
  useEffect(() => {
    if (!auth || !db) {
      return;
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setUser(null);
        setIsAdminVerified(false);
        setAuthLoading(false);
        return;
      }
      try {
        const adminDoc = await getDoc(doc(db!, 'admins', u.uid));
        if (adminDoc.exists() && adminDoc.data()?.role === 'admin') {
          setUser(u);
          setIsAdminVerified(true);
          setAuthError('');
        } else {
          await signOut(auth!);
          setUser(null);
          setIsAdminVerified(false);
          setAuthError('Access denied: This account does not have Administrator privileges.');
        }
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to verify admin privileges.'
        );
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Real-Time Firestore Listeners (active when Admin is verified)
  useEffect(() => {
    if (!db || !isAdminVerified) return;

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc')),
      (snap) => {
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order));
      },
      (err) => showToast(`Orders sync error: ${err.message}`, 'err')
    );

    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Product);
        list.sort((a, b) => a.name.localeCompare(b.name));
        setProducts(list);
      },
      (err) => showToast(`Products sync error: ${err.message}`, 'err')
    );

    const unsubCustomers = onSnapshot(collection(db, 'customers'), (snap) => {
      setCustomers(snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as Customer));
    });

    const unsubDealers = onSnapshot(collection(db, 'dealers'), (snap) => {
      setDealers(snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as Dealer));
    });

    const unsubServices = onSnapshot(
      query(collection(db, 'serviceRequests'), orderBy('createdAt', 'desc')),
      (snap) => {
        setServiceRequests(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ServiceRequest)
        );
      }
    );

    return () => {
      unsubOrders();
      unsubProducts();
      unsubCustomers();
      unsubDealers();
      unsubServices();
    };
  }, [isAdminVerified]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSigningIn(false);
    }
  };

  const dispatchUserNotification = async (
    userId: string,
    userRole: 'customer' | 'dealer',
    title: string,
    body: string,
    type: 'order_update' | 'service_update',
    relatedId: string
  ) => {
    if (!db) return;
    await addDoc(collection(db, 'notifications'), {
      userId,
      title,
      body,
      type,
      relatedId,
      read: false,
      createdAt: serverTimestamp(),
    });

    // Fetch push token and send via server API route
    try {
      const targetCol = userRole === 'dealer' ? 'dealers' : 'customers';
      const userSnap = await getDoc(doc(db, targetCol, userId));
      const token = userSnap.data()?.fcmToken;
      if (token) {
        await fetch('/api/notifications/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, title, body, data: { relatedId, type } }),
        });
      }
    } catch {
      // Non-blocking push notification
    }
  };

  const updateOrderStatus = async (order: Order, nextStatus: OrderStatus) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        orderStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await dispatchUserNotification(
        order.userId,
        order.userRole,
        `Order ${order.orderId} ${nextStatus.toUpperCase()}`,
        `Your AquaPure order (${order.orderId}) status has been updated to ${nextStatus}.`,
        'order_update',
        order.orderId
      );
      if (order.customerDetails?.phone) {
        fetch('/api/notifications/sms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: order.customerDetails.phone,
            message: `AquaPure: Order ${order.orderId} is now ${nextStatus.toUpperCase()}.`,
          }),
        }).catch(() => {});
      }
      if (selectedOrder?.id === order.id) {
        setSelectedOrder({ ...order, orderStatus: nextStatus });
      }
      showToast(`Order ${order.orderId} updated to ${nextStatus}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update order', 'err');
    }
  };

  const updateServiceStatus = async (
    reqItem: ServiceRequest,
    nextStatus: ServiceStatus,
    technicianName?: string
  ) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'serviceRequests', reqItem.id), {
        status: nextStatus,
        ...(technicianName ? { technicianName } : {}),
        updatedAt: serverTimestamp(),
      });
      await dispatchUserNotification(
        reqItem.customerId,
        'customer',
        `Service Request ${reqItem.requestId}`,
        `Your ${reqItem.serviceType} request is now ${nextStatus}${
          technicianName ? ` (Technician: ${technicianName})` : ''
        }.`,
        'service_update',
        reqItem.requestId
      );
      showToast(`Service ${reqItem.requestId} marked ${nextStatus}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update service', 'err');
    }
  };

  const updateDealerStatus = async (
    dealer: Dealer,
    status: 'active' | 'pending' | 'suspended'
  ) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'dealers', dealer.uid), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(`${dealer.businessName} status set to ${status}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update dealer', 'err');
    }
  };

  const openCreateProduct = () => {
    setEditingProduct(null);
    setProdName('');
    setProdSku(`AQP-NEW-${Math.floor(100 + Math.random() * 900)}`);
    setProdCategory('RO Purifiers');
    setProdPrice('12999');
    setProdOriginalPrice('16990');
    setProdWholesalePrice('9200');
    setProdMinBulk('5');
    setProdStock('25');
    setProdImageUrl('/products/ro-01.png');
    setProdDescription('');
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdSku(p.sku);
    setProdCategory(p.category);
    setProdPrice(String(p.price));
    setProdOriginalPrice(String(p.originalPrice));
    setProdWholesalePrice(String(p.wholesalePrice));
    setProdMinBulk(String(p.minBulkQty));
    setProdStock(String(p.stock));
    setProdImageUrl(p.imageUrl);
    setProdDescription(p.description);
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    setSavingProduct(true);
    try {
      const id = editingProduct ? editingProduct.id : `prod-${Date.now()}`;
      const price = Number(prodPrice) || 0;
      const stock = Number(prodStock) || 0;
      const payload = {
        id,
        sku: prodSku.trim(),
        name: prodName.trim(),
        slug: prodName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-'),
        category: prodCategory,
        price,
        originalPrice: Number(prodOriginalPrice) || price,
        wholesalePrice: Number(prodWholesalePrice) || Math.round(price * 0.72),
        minBulkQty: Number(prodMinBulk) || 5,
        stock,
        inStock: stock > 0,
        rating: editingProduct?.rating ?? 4.8,
        reviewCount: editingProduct?.reviewCount ?? 1,
        featured: editingProduct?.featured ?? false,
        imageUrl: prodImageUrl.trim() || '/products/ro-01.png',
        description: prodDescription.trim(),
        specifications: editingProduct?.specifications ?? {
          'Purification Technology': prodCategory,
          Warranty: '1 Year Onsite',
        },
        updatedAt: serverTimestamp(),
        ...(editingProduct ? {} : { createdAt: serverTimestamp() }),
      };
      await setDoc(doc(db, 'products', id), payload, { merge: true });
      setProductModalOpen(false);
      showToast(editingProduct ? 'Product updated' : 'Product added to Firestore');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save product failed', 'err');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!db) return;
    if (!window.confirm(`Delete "${p.name}" from Firestore?`)) return;
    try {
      await deleteDoc(doc(db, 'products', p.id));
      showToast(`Deleted ${p.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'err');
    }
  };

  const [seedingCatalog, setSeedingCatalog] = useState(false);
  const handleSeedDefaultCatalog = async () => {
    if (!db) return;
    setSeedingCatalog(true);
    try {
      const batch = writeBatch(db);
      for (const p of DEFAULT_PRODUCTS) {
        batch.set(doc(db, 'products', p.id), {
          id: p.id,
          sku: p.sku,
          name: p.name,
          slug: p.slug,
          category: p.category,
          price: p.price,
          originalPrice: p.originalPrice,
          wholesalePrice: p.wholesalePrice,
          minBulkQty: p.minBulkQty,
          stock: p.stock,
          inStock: p.inStock,
          rating: p.rating,
          reviewCount: p.reviewCount,
          featured: p.featured,
          imageUrl: p.imageUrl,
          description: p.description,
          specifications: p.specifications,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast(`Seeded ${DEFAULT_PRODUCTS.length} products into Firestore`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Catalog seed failed', 'err');
    } finally {
      setSeedingCatalog(false);
    }
  };

  // KPIs
  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.orderStatus !== 'rejected' && o.orderStatus !== 'cancelled')
        .reduce((sum, o) => sum + (o.totalAmount || 0), 0),
    [orders]
  );
  const pendingOrdersCount = orders.filter((o) => o.orderStatus === 'pending').length;
  const completedOrdersCount = orders.filter((o) => o.orderStatus === 'delivered').length;
  const pendingServicesCount = serviceRequests.filter((s) => s.status === 'pending').length;

  // Filtered lists
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const q = orderSearch.toLowerCase();
      const matchesQ =
        !q ||
        o.orderId?.toLowerCase().includes(q) ||
        o.customerDetails?.name?.toLowerCase().includes(q) ||
        o.customerDetails?.email?.toLowerCase().includes(q) ||
        o.customerDetails?.phone?.includes(q);
      const matchesStatus = orderStatusFilter === 'all' || o.orderStatus === orderStatusFilter;
      const matchesRole = orderRoleFilter === 'all' || o.userRole === orderRoleFilter;
      return matchesQ && matchesStatus && matchesRole;
    });
  }, [orders, orderSearch, orderStatusFilter, orderRoleFilter]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const q = productSearch.toLowerCase();
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      const matchesCat = productCategoryFilter === 'all' || p.category === productCategoryFilter;
      return matchesQ && matchesCat;
    });
  }, [products, productSearch, productCategoryFilter]);

  const filteredServices = useMemo(() => {
    return serviceRequests.filter((s) => {
      const q = serviceSearch.toLowerCase();
      const matchesQ =
        !q ||
        s.requestId?.toLowerCase().includes(q) ||
        s.customerName?.toLowerCase().includes(q) ||
        s.productName?.toLowerCase().includes(q) ||
        s.serviceType?.toLowerCase().includes(q);
      const matchesStatus = serviceStatusFilter === 'all' || s.status === serviceStatusFilter;
      return matchesQ && matchesStatus;
    });
  }, [serviceRequests, serviceSearch, serviceStatusFilter]);

  if (!isFirebaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A2540] p-6 text-white">
        <div className="max-w-lg rounded-2xl border border-white/15 bg-white/10 p-8 backdrop-blur">
          <Droplets className="mb-4 h-10 w-10 text-[#00B4D8]" />
          <h1 className="text-2xl font-extrabold">Firebase Configuration Required</h1>
          <p className="mt-2 text-sm text-slate-200">
            Configure <code className="rounded bg-black/30 px-1.5 py-0.5">NEXT_PUBLIC_FIREBASE_*</code>{' '}
            environment variables in <code className="rounded bg-black/30 px-1.5 py-0.5">aquapure/admin/.env.local</code>{' '}
            or Vercel Project Settings, or enable{' '}
            <code className="rounded bg-black/30 px-1.5 py-0.5">NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true</code>.
          </p>
        </div>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#00B4D8] border-t-transparent" />
          <p className="text-sm font-semibold text-[#0A2540]">Verifying AquaPure Admin Session...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAdminVerified) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0A2540] via-[#0F3D6E] to-[#0077B6] p-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0F7FA] text-[#0A2540]">
              <Droplets className="h-7 w-7 text-[#00B4D8]" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#0A2540]">AquaPure Admin</h1>
              <p className="text-xs font-medium text-slate-500">
                Secure Firebase Role-Based Sign In
              </p>
            </div>
          </div>

          {authError && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-xs font-bold text-slate-700">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@aquapure.in"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#00B4D8] focus:ring-2 focus:ring-[#00B4D8]/20"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="mb-1.5 block text-xs font-bold text-slate-700">
                Password
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#00B4D8] focus:ring-2 focus:ring-[#00B4D8]/20"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A2540] py-3 text-sm font-bold text-white transition hover:bg-[#0F3D6E] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {signingIn ? 'Authenticating...' : 'Sign In to Command Center'}
            </button>
          </form>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00B4D8]" />
            <span>
              Verified against <code className="font-semibold">admins/&#123;uid&#125;</code> in
              Cloud Firestore. {useEmulator ? 'Firebase Emulator mode is active.' : ''}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      adminEmail={user.email || 'Admin'}
      onSignOut={() => auth && signOut(auth)}
      pendingOrdersCount={pendingOrdersCount}
      pendingServicesCount={pendingServicesCount}
    >
      {toast && (
        <div
          role="status"
          className={`fixed right-5 bottom-5 z-50 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.type === 'err' ? 'bg-rose-600' : 'bg-[#0A2540]'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* ==================== OVERVIEW ==================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Total Revenue"
              value={`₹${totalRevenue.toLocaleString('en-IN')}`}
              sub={`${orders.length} orders synced`}
              icon={IndianRupee}
              accent="bg-[#E0F7FA] text-[#0F3D6E]"
            />
            <KpiCard
              title="Pending Orders"
              value={String(pendingOrdersCount)}
              sub="Awaiting approval"
              icon={Clock}
              accent="bg-amber-50 text-amber-700"
            />
            <KpiCard
              title="Completed Orders"
              value={String(completedOrdersCount)}
              sub="Delivered successfully"
              icon={CheckCircle2}
              accent="bg-emerald-50 text-emerald-700"
            />
            <KpiCard
              title="Customers & Dealers"
              value={`${customers.length} / ${dealers.length}`}
              sub={`${products.length} catalog products`}
              icon={Users}
              accent="bg-indigo-50 text-indigo-700"
            />
          </div>

          <AnalyticsCharts orders={orders} products={products} />

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0A2540]">Live Order Feed</h2>
                <p className="text-xs text-slate-500">
                  New mobile & dealer orders appear here automatically
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="text-xs font-bold text-[#00B4D8] hover:underline"
              >
                Manage All Orders →
              </button>
            </div>
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Recent orders">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Order ID</th>
                    <th className="py-3 pr-4">Customer / Dealer</th>
                    <th className="py-3 pr-4">Items</th>
                    <th className="py-3 pr-4">Amount</th>
                    <th className="py-3 pr-4">Payment</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.slice(0, 6).map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-mono text-xs font-bold text-[#0A2540]">
                        {o.orderId}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#0A2540]">{o.customerDetails?.name}</p>
                        <p className="text-xs text-slate-500 uppercase">{o.userRole}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {o.totalQuantity} item(s)
                      </td>
                      <td className="py-3 pr-4 font-bold text-[#0A2540]">
                        ₹{(o.totalAmount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                            STATUS_STYLES[o.paymentStatus] || STATUS_STYLES.pending
                          }`}
                        >
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                            STATUS_STYLES[o.orderStatus] || STATUS_STYLES.pending
                          }`}
                        >
                          {o.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          {o.orderStatus === 'pending' && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(o, 'approved')}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0A2540] hover:bg-slate-100"
                          >
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-sm text-slate-400">
                        No orders yet. Place an order from the AquaPure mobile app to watch it sync live!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ORDERS ==================== */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search by Order ID, customer name, email, or phone..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#00B4D8]"
              />
            </div>
            <select
              aria-label="Filter orders by status"
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              aria-label="Filter orders by role"
              value={orderRoleFilter}
              onChange={(e) => setOrderRoleFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium outline-none"
            >
              <option value="all">Customer & Dealer</option>
              <option value="customer">Customers Only</option>
              <option value="dealer">Dealers (B2B) Only</option>
            </select>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Orders table">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-3">Order ID & Date</th>
                    <th className="py-3 pr-3">Buyer</th>
                    <th className="py-3 pr-3">Products</th>
                    <th className="py-3 pr-3">Total</th>
                    <th className="py-3 pr-3">Payment</th>
                    <th className="py-3 pr-3">Order Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3">
                        <p className="font-mono text-xs font-bold text-[#0A2540]">{o.orderId}</p>
                        <p className="text-[11px] text-slate-500">{formatDate(o.createdAt)}</p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-semibold text-[#0A2540]">
                          {o.customerDetails?.businessName || o.customerDetails?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {o.userRole.toUpperCase()} • {o.customerDetails?.phone}
                        </p>
                      </td>
                      <td className="py-3.5 pr-3 text-xs text-slate-700">
                        {o.items?.[0]?.name}
                        {o.items?.length > 1 ? ` +${o.items.length - 1} more` : ''}
                        <span className="block text-[11px] text-slate-500">
                          Qty: {o.totalQuantity}
                        </span>
                      </td>
                      <td className="py-3.5 pr-3 font-bold text-[#0A2540]">
                        ₹{(o.totalAmount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 pr-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                            STATUS_STYLES[o.paymentStatus] || STATUS_STYLES.pending
                          }`}
                        >
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 pr-3">
                        <select
                          aria-label={`Update status for ${o.orderId}`}
                          value={o.orderStatus}
                          onChange={(e) => updateOrderStatus(o, e.target.value as OrderStatus)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-[#0A2540]"
                        >
                          <option value="pending">Pending</option>
                          <option value="approved">Approved</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          {o.orderStatus === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => updateOrderStatus(o, 'approved')}
                                title="Approve order"
                                className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => updateOrderStatus(o, 'rejected')}
                                title="Reject order"
                                className="rounded-lg bg-rose-600 p-1.5 text-white hover:bg-rose-700"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100"
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                        No orders match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PRODUCTS ==================== */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1">
                <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search 56+ products by name, SKU, or category..."
                  className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#00B4D8]"
                />
              </div>
              <select
                aria-label="Filter products by category"
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium outline-none"
              >
                <option value="all">All Categories ({products.length})</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              {products.length === 0 && (
                <button
                  type="button"
                  disabled={seedingCatalog}
                  onClick={handleSeedDefaultCatalog}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#00B4D8] bg-[#E0F7FA] px-4 py-2.5 text-sm font-bold text-[#0A2540] transition hover:bg-sky-100 disabled:opacity-60"
                >
                  {seedingCatalog ? 'Seeding...' : 'Seed 56 Default Products'}
                </button>
              )}
              <button
                type="button"
                onClick={openCreateProduct}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0A2540] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0F3D6E]"
              >
                <PackagePlus className="h-4 w-4 text-[#00B4D8]" />
                Add Product
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
              >
                <div className="flex gap-4">
                  <Image
                    src={p.imageUrl}
                    alt={p.name}
                    width={96}
                    height={96}
                    unoptimized
                    className="h-24 w-24 shrink-0 rounded-xl border border-slate-100 bg-sky-50 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-[#E0F7FA] px-2.5 py-0.5 text-[10px] font-bold text-[#0F3D6E]">
                      {p.category}
                    </span>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold text-[#0A2540]">
                      {p.name}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">{p.sku}</p>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-base font-extrabold text-[#0A2540]">
                        ₹{p.price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-semibold text-[#00B4D8]">
                        Dealer: ₹{p.wholesalePrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.stock > 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    Stock: {p.stock}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0A2540] hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p)}
                      aria-label={`Delete ${p.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== SERVICE DESK ==================== */}
      {activeTab === 'services' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder="Search service ID, customer, product, or issue..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#00B4D8]"
              />
            </div>
            <select
              aria-label="Filter service requests"
              value={serviceStatusFilter}
              onChange={(e) => setServiceStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium outline-none"
            >
              <option value="all">All Requests</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="assigned">Assigned</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Service requests">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-3">Request ID</th>
                    <th className="py-3 pr-3">Customer</th>
                    <th className="py-3 pr-3">Service & Product</th>
                    <th className="py-3 pr-3">Schedule</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredServices.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3 font-mono text-xs font-bold text-[#0A2540]">
                        {s.requestId}
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-semibold text-[#0A2540]">{s.customerName}</p>
                        <p className="text-xs text-slate-500">{s.customerPhone}</p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-semibold text-[#0F3D6E]">{s.serviceType}</p>
                        <p className="text-xs text-slate-600">{s.productName}</p>
                        <p className="text-[11px] text-slate-400">{s.notes}</p>
                      </td>
                      <td className="py-3.5 pr-3 text-xs text-slate-700">
                        {s.preferredDate}
                        <span className="block text-[11px] text-slate-500">{s.preferredSlot}</span>
                      </td>
                      <td className="py-3.5 pr-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                            STATUS_STYLES[s.status] || STATUS_STYLES.pending
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {s.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  updateServiceStatus(s, 'approved', 'Vikram Nair (Sr. Tech)')
                                }
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => updateServiceStatus(s, 'rejected')}
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {s.status === 'approved' && (
                            <button
                              type="button"
                              onClick={() => updateServiceStatus(s, 'completed')}
                              className="rounded-lg bg-[#0A2540] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#0F3D6E]"
                            >
                              Mark Completed
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredServices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-slate-400">
                        No service requests found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CUSTOMERS ==================== */}
      {activeTab === 'customers' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="relative max-w-md">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customers by name, email, or phone..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#00B4D8]"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Customers directory">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-3">Customer</th>
                    <th className="py-3 pr-3">Contact</th>
                    <th className="py-3 pr-3">Saved Addresses</th>
                    <th className="py-3 pr-3">Orders</th>
                    <th className="py-3 text-right">Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers
                    .filter((c) => {
                      const q = customerSearch.toLowerCase();
                      return (
                        !q ||
                        c.name?.toLowerCase().includes(q) ||
                        c.email?.toLowerCase().includes(q) ||
                        c.phone?.includes(q)
                      );
                    })
                    .map((c) => {
                      const cOrders = orders.filter((o) => o.userId === c.uid);
                      const spend = cOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
                      return (
                        <tr key={c.uid}>
                          <td className="py-3.5 pr-3">
                            <p className="font-bold text-[#0A2540]">{c.name}</p>
                            <p className="font-mono text-[11px] text-slate-400">
                              Ref: {c.referralCode || 'N/A'}
                            </p>
                          </td>
                          <td className="py-3.5 pr-3 text-xs text-slate-600">
                            {c.email}
                            <span className="block">{c.phone}</span>
                          </td>
                          <td className="py-3.5 pr-3 text-xs text-slate-600">
                            {c.addresses?.length || 0} saved
                          </td>
                          <td className="py-3.5 pr-3 font-semibold">{cOrders.length}</td>
                          <td className="py-3.5 text-right font-bold text-[#0A2540]">
                            ₹{spend.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DEALERS ==================== */}
      {activeTab === 'dealers' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="relative max-w-md">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={dealerSearch}
                onChange={(e) => setDealerSearch(e.target.value)}
                placeholder="Search B2B dealers by business name, city, or GST..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#00B4D8]"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Dealers directory">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-3">Business & Contact</th>
                    <th className="py-3 pr-3">City & GST</th>
                    <th className="py-3 pr-3">Bulk Orders</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 text-right">Manage Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dealers
                    .filter((d) => {
                      const q = dealerSearch.toLowerCase();
                      return (
                        !q ||
                        d.businessName?.toLowerCase().includes(q) ||
                        d.contactName?.toLowerCase().includes(q) ||
                        d.city?.toLowerCase().includes(q)
                      );
                    })
                    .map((d) => {
                      const dOrders = orders.filter((o) => o.userId === d.uid);
                      return (
                        <tr key={d.uid}>
                          <td className="py-3.5 pr-3">
                            <p className="font-bold text-[#0A2540]">{d.businessName}</p>
                            <p className="text-xs text-slate-500">
                              {d.contactName} • {d.email}
                            </p>
                          </td>
                          <td className="py-3.5 pr-3 text-xs text-slate-600">
                            {d.city}
                            <span className="block font-mono text-[11px] text-slate-400">
                              GST: {d.gstNumber || 'Pending'}
                            </span>
                          </td>
                          <td className="py-3.5 pr-3 font-semibold">{dOrders.length}</td>
                          <td className="py-3.5 pr-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                                STATUS_STYLES[d.status] || STATUS_STYLES.active
                              }`}
                            >
                              {d.status}
                            </span>
                          </td>
                          <td className="py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {d.status !== 'active' && (
                                <button
                                  type="button"
                                  onClick={() => updateDealerStatus(d, 'active')}
                                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  Approve
                                </button>
                              )}
                              {d.status !== 'suspended' && (
                                <button
                                  type="button"
                                  onClick={() => updateDealerStatus(d, 'suspended')}
                                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700"
                                >
                                  Reject
                                </button>
                              )}
                              <select
                                aria-label={`Change status for ${d.businessName}`}
                                value={d.status}
                                onChange={(e) =>
                                  updateDealerStatus(
                                    d,
                                    e.target.value as 'active' | 'pending' | 'suspended'
                                  )
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold"
                              >
                                <option value="active">Active</option>
                                <option value="pending">Pending</option>
                                <option value="suspended">Suspended</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ORDER DETAIL MODAL ==================== */}
      <ModalDialog
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order Details — ${selectedOrder?.orderId || ''}`}
      >
        {selectedOrder && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Buyer Details</p>
                <p className="mt-1 font-bold text-[#0A2540]">
                  {selectedOrder.customerDetails?.businessName ||
                    selectedOrder.customerDetails?.name}
                </p>
                <p className="text-xs text-slate-600">{selectedOrder.customerDetails?.email}</p>
                <p className="text-xs text-slate-600">{selectedOrder.customerDetails?.phone}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Delivery Address</p>
                <p className="mt-1 text-xs text-slate-700">
                  {selectedOrder.customerDetails?.address}
                </p>
                {selectedOrder.customerDetails?.lat && selectedOrder.customerDetails?.lng && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${selectedOrder.customerDetails.lat}&mlon=${selectedOrder.customerDetails.lng}#map=16/${selectedOrder.customerDetails.lat}/${selectedOrder.customerDetails.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#00B4D8] hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Open in OpenStreetMap
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase text-slate-400">Items</p>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3">
                    <div>
                      <p className="font-semibold text-[#0A2540]">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        Qty: {item.quantity} × ₹{item.unitPrice.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <p className="font-bold text-[#0A2540]">
                      ₹{item.totalPrice.toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
              <div>
                <p className="text-xs text-slate-500">
                  Payment: <strong className="uppercase">{selectedOrder.paymentStatus}</strong> (
                  {selectedOrder.paymentDetails?.mode || selectedOrder.paymentMethod})
                </p>
                {selectedOrder.paymentDetails?.razorpayPaymentId && (
                  <p className="font-mono text-xs text-slate-500">
                    ID: {selectedOrder.paymentDetails.razorpayPaymentId}
                  </p>
                )}
              </div>
              <p className="text-xl font-extrabold text-[#0A2540]">
                Total: ₹{(selectedOrder.totalAmount || 0).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => updateOrderStatus(selectedOrder, 'approved')}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Approve Order
              </button>
              <button
                type="button"
                onClick={() => updateOrderStatus(selectedOrder, 'shipped')}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                Mark Shipped
              </button>
              <button
                type="button"
                onClick={() => updateOrderStatus(selectedOrder, 'delivered')}
                className="rounded-xl bg-[#0A2540] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F3D6E]"
              >
                Mark Delivered
              </button>
              <button
                type="button"
                onClick={() => updateOrderStatus(selectedOrder, 'rejected')}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Reject
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* ==================== ADD/EDIT PRODUCT MODAL ==================== */}
      <ModalDialog
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct ? `Edit ${editingProduct.name}` : 'Add New Water Purifier Product'}
      >
        <form onSubmit={handleSaveProduct} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">Product Name</label>
              <input
                type="text"
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">SKU</label>
              <input
                type="text"
                required
                value={prodSku}
                onChange={(e) => setProdSku(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Category</label>
              <select
                value={prodCategory}
                onChange={(e) => setProdCategory(e.target.value as ProductCategory)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Customer Price (₹)
              </label>
              <input
                type="number"
                required
                min={1}
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Wholesale Dealer Price (₹)
              </label>
              <input
                type="number"
                required
                min={1}
                value={prodWholesalePrice}
                onChange={(e) => setProdWholesalePrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">MRP (₹)</label>
              <input
                type="number"
                required
                min={1}
                value={prodOriginalPrice}
                onChange={(e) => setProdOriginalPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Stock</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Min Bulk</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={prodMinBulk}
                  onChange={(e) => setProdMinBulk(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Image URL (Cloudinary / ImgBB / Local /products/*.png)
              </label>
              <input
                type="text"
                required
                value={prodImageUrl}
                onChange={(e) => setProdImageUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">Description</label>
              <textarea
                rows={3}
                required
                value={prodDescription}
                onChange={(e) => setProdDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProduct}
              className="rounded-xl bg-[#0A2540] px-5 py-2 text-xs font-bold text-white hover:bg-[#0F3D6E]"
            >
              {savingProduct ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </AdminShell>
  );
}

function KpiCard({
  title,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0A2540]">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{sub}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
