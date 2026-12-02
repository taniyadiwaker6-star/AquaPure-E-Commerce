'use client';

import React from 'react';
import type { Order, Product } from '@/types/aquapure';
import { CATEGORIES } from '@/types/aquapure';

interface AnalyticsChartsProps {
  orders: Order[];
  products: Product[];
}

export function AnalyticsCharts({ orders, products }: AnalyticsChartsProps) {
  // Status breakdown
  const statusCounts = [
    { label: 'Pending', count: orders.filter((o) => o.orderStatus === 'pending').length, color: '#F59E0B' },
    { label: 'Approved', count: orders.filter((o) => o.orderStatus === 'approved').length, color: '#00B4D8' },
    { label: 'Processing', count: orders.filter((o) => o.orderStatus === 'processing').length, color: '#3B82F6' },
    { label: 'Shipped', count: orders.filter((o) => o.orderStatus === 'shipped').length, color: '#6366F1' },
    { label: 'Delivered', count: orders.filter((o) => o.orderStatus === 'delivered').length, color: '#10B981' },
    { label: 'Rejected', count: orders.filter((o) => o.orderStatus === 'rejected').length, color: '#EF4444' },
  ];
  const maxStatus = Math.max(1, ...statusCounts.map((s) => s.count));

  // Category revenue & product distribution
  const categoryStats = CATEGORIES.map((cat) => {
    const rev = orders.reduce((acc, o) => {
      if (o.orderStatus === 'rejected' || o.orderStatus === 'cancelled') return acc;
      const catSum = (o.items || [])
        .filter((i) => i.category === cat)
        .reduce((s, i) => s + (i.totalPrice || 0), 0);
      return acc + catSum;
    }, 0);
    const prodCount = products.filter((p) => p.category === cat).length;
    return { cat, rev, prodCount };
  });
  const maxRev = Math.max(1, ...categoryStats.map((c) => c.rev));

  const customerOrders = orders.filter((o) => o.userRole === 'customer').length;
  const dealerOrders = orders.filter((o) => o.userRole === 'dealer').length;
  const totalRoleOrders = Math.max(1, customerOrders + dealerOrders);
  const customerPct = Math.round((customerOrders / totalRoleOrders) * 100);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Order Pipeline Bar Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#0A2540]">Order Pipeline by Status</h3>
            <p className="text-xs text-slate-500">Real-time Firestore distribution</p>
          </div>
          <span className="rounded-full bg-[#E0F7FA] px-2.5 py-1 text-xs font-semibold text-[#0F3D6E]">
            {orders.length} Total
          </span>
        </div>
        <div className="space-y-3">
          {statusCounts.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-600">{item.label}</span>
                <span className="font-bold text-[#0A2540]">{item.count}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(item.count > 0 ? 8 : 0, (item.count / maxStatus) * 100)}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Category Revenue Breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#0A2540]">Revenue & SKU Mix</h3>
            <p className="text-xs text-slate-500">By product category</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            {products.length} SKUs
          </span>
        </div>
        <div className="space-y-3">
          {categoryStats.map((item) => (
            <div key={item.cat} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">
                  {item.cat} <span className="text-slate-400">({item.prodCount})</span>
                </span>
                <span className="font-bold text-[#0A2540]">
                  ₹{item.rev.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0F3D6E] to-[#00B4D8] transition-all duration-500"
                  style={{
                    width: `${item.rev > 0 ? Math.max(8, (item.rev / maxRev) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* B2C vs B2B Dealer Mix */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h3 className="text-sm font-bold text-[#0A2540]">Customer vs Dealer Share</h3>
          <p className="text-xs text-slate-500">Retail D2C vs Wholesale Bulk</p>
        </div>

        <div className="my-4 flex items-center justify-center">
          <svg viewBox="0 0 120 120" className="h-36 w-36">
            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="14"
            />
            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="#00B4D8"
              strokeWidth="14"
              strokeDasharray={`${(customerPct / 100) * 289} 289`}
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
            />
            <text
              x="60"
              y="56"
              textAnchor="middle"
              className="fill-[#0A2540] text-lg font-extrabold"
              fontSize="18"
            >
              {customerPct}%
            </text>
            <text
              x="60"
              y="72"
              textAnchor="middle"
              className="fill-slate-500"
              fontSize="9"
            >
              Customer
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-xl bg-[#E0F7FA]/60 p-2.5">
            <p className="text-xs font-medium text-slate-600">Customers</p>
            <p className="text-lg font-bold text-[#0A2540]">{customerOrders}</p>
          </div>
          <div className="rounded-xl bg-[#0A2540]/5 p-2.5">
            <p className="text-xs font-medium text-slate-600">Dealers (B2B)</p>
            <p className="text-lg font-bold text-[#0F3D6E]">{dealerOrders}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
