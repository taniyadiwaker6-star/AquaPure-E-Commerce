import React from 'react';
import {
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import type { Order } from '../types';

const STEPS = ['pending', 'approved', 'shipped', 'delivered'];

function getStepIndex(status: string): number {
  if (status === 'processing') return 1;
  const idx = STEPS.indexOf(status);
  return idx === -1 ? 0 : idx;
}

export function OrdersScreen() {
  const { theme, orders } = useApp();

  const renderOrder = ({ item }: { item: Order }) => {
    const isRejected = item.orderStatus === 'rejected' || item.orderStatus === 'cancelled';
    const currentStep = getStepIndex(item.orderStatus);

    return (
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.orderId, { color: theme.text }]}>{item.orderId}</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 11 }}>
              {item.totalQuantity} item(s) • Payment: {item.paymentStatus.toUpperCase()}
            </Text>
          </View>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isRejected
                  ? '#FEE2E2'
                  : item.orderStatus === 'delivered'
                  ? '#DCFCE7'
                  : '#E0F7FA',
              },
            ]}
          >
            <Text
              style={{
                color: isRejected
                  ? '#B91C1C'
                  : item.orderStatus === 'delivered'
                  ? '#15803D'
                  : '#0F3D6E',
                fontSize: 11,
                fontWeight: '800',
                textTransform: 'uppercase',
              }}
            >
              {item.orderStatus}
            </Text>
          </View>
        </View>

        {item.items?.map((prod, idx) => (
          <View key={idx} style={styles.itemRow}>
            <Text style={{ color: theme.text, flex: 1, fontSize: 13 }} numberOfLines={1}>
              {prod.quantity}× {prod.name}
            </Text>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
              ₹{prod.totalPrice.toLocaleString('en-IN')}
            </Text>
          </View>
        ))}

        {/* Live 4-Step Tracking Timeline */}
        {!isRejected && (
          <View style={styles.timeline}>
            {STEPS.map((step, i) => {
              const reached = i <= currentStep;
              return (
                <View key={step} style={styles.stepCol}>
                  <View
                    style={[
                      styles.stepDot,
                      { backgroundColor: reached ? '#00B4D8' : theme.border },
                    ]}
                  />
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: reached ? '800' : '500',
                      color: reached ? theme.text : theme.textSecondary,
                      textTransform: 'capitalize',
                    }}
                  >
                    {step}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={[styles.bottomRow, { borderTopColor: theme.border }]}>
          <Text style={{ color: theme.textSecondary, fontSize: 12 }} numberOfLines={1}>
            {item.customerDetails?.address}
          </Text>
          <Text style={[styles.total, { color: theme.text }]}>
            ₹{(item.totalAmount || 0).toLocaleString('en-IN')}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>My Orders & Tracking</Text>
        <Text style={{ color: '#10B981', fontSize: 11, fontWeight: '800' }}>● LIVE SYNC</Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={styles.list}
        renderItem={renderOrder}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={52} color={theme.textSecondary} />
            <Text style={{ color: theme.text, fontSize: 16, fontWeight: '800' }}>
              No orders yet
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
              Place an order to watch live Admin updates here.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  list: { padding: 16, gap: 12, flexGrow: 1 },
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 14, fontWeight: '800' },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  timeline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  stepCol: { alignItems: 'center', gap: 4 },
  stepDot: { width: 12, height: 12, borderRadius: 6 },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 12,
  },
  total: { fontSize: 16, fontWeight: '800' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 90, gap: 8 },
});
