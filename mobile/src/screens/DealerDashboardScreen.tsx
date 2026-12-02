import React, { useMemo, useState } from 'react';
import {
  FlatList,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/catalog';
import { ProductImage } from '../components/ProductImage';
import type { Product, RootStackParamList } from '../types';

export function DealerDashboardScreen() {
  const { theme, dealerProfile, products, orders, addToCart, unreadNotifications } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');

  const totalBulkSpend = useMemo(
    () => orders.reduce((s, o) => s + (o.totalAmount || 0), 0),
    [orders]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const mCat = catFilter === 'All' || p.category === catFilter;
      const mQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return mCat && mQ;
    });
  }, [products, search, catFilter]);

  const renderWholesaleItem = ({ item }: { item: Product }) => {
    const savings = item.price - item.wholesalePrice;
    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('ProductDetail', { product: item })}
        style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
      >
        <ProductImage product={item} style={styles.thumb} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: '#00B4D8', fontSize: 10, fontWeight: '800' }}>
            {item.category.toUpperCase()} • {item.sku}
          </Text>
          <Text style={[styles.prodName, { color: theme.text }]} numberOfLines={2}>
            {item.name}
          </Text>

          <View style={styles.priceRow}>
            <Text style={[styles.wholesale, { color: theme.text }]}>
              ₹{item.wholesalePrice.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.retail}>
              Retail ₹{item.price.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.saveTxt}>Save ₹{savings.toLocaleString('en-IN')}/u</Text>
          </View>

          <View style={styles.actionRow}>
            <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: '700' }}>
              Min Bulk: {item.minBulkQty} units
            </Text>
            <TouchableOpacity
              onPress={() => addToCart(item, item.minBulkQty)}
              style={styles.bulkBtn}
            >
              <Ionicons name="add-circle" size={15} color="#0A2540" />
              <Text style={styles.bulkBtnTxt}>+ {item.minBulkQty} Bulk</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <FlatList
        data={filtered}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 12 }}>
            <View style={styles.banner}>
              <View style={{ flex: 1 }}>
                <Text style={styles.tag}>B2B WHOLESALE PORTAL</Text>
                <Text style={styles.bizName}>{dealerProfile?.businessName}</Text>
                <Text style={styles.sub}>
                  Tier: {dealerProfile?.discountTier?.toUpperCase() || 'WHOLESALE'} • Status:{' '}
                  {dealerProfile?.status?.toUpperCase() || 'ACTIVE'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('Notifications')}
                style={styles.bell}
              >
                <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
                {unreadNotifications > 0 && (
                  <View style={styles.badge}>
                    <Text style={{ color: '#FFFFFF', fontSize: 9, fontWeight: '800' }}>
                      {unreadNotifications}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.kpiRow}>
              <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Bulk Orders</Text>
                <Text style={[styles.kpiVal, { color: theme.text }]}>{orders.length}</Text>
              </View>
              <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Total Volume</Text>
                <Text style={[styles.kpiVal, { color: '#00B4D8' }]}>
                  ₹{totalBulkSpend.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.searchBar,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Ionicons name="search" size={18} color={theme.textSecondary} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search wholesale catalog by name or SKU..."
                placeholderTextColor={theme.textSecondary}
                style={{ flex: 1, color: theme.text, fontSize: 13 }}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {['All', ...CATEGORIES].map((cat) => {
                const active = catFilter === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setCatFilter(cat)}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: active ? '#0A2540' : theme.card,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#00B4D8' : theme.text, fontSize: 12, fontWeight: '700' }}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={renderWholesaleItem}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: { padding: 16, gap: 12, paddingBottom: 32 },
  banner: {
    backgroundColor: '#0A2540',
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tag: { color: '#38BDF8', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  bizName: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', marginTop: 3 },
  sub: { color: '#CBD5E1', fontSize: 12, marginTop: 3 },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    minWidth: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 14 },
  kpiVal: { fontSize: 19, fontWeight: '800', marginTop: 4 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pill: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  card: { flexDirection: 'row', gap: 12, borderRadius: 18, borderWidth: 1, padding: 12 },
  thumb: { width: 88, height: 88, borderRadius: 12, backgroundColor: '#E0F2FE' },
  prodName: { fontSize: 14, fontWeight: '700' },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  wholesale: { fontSize: 16, fontWeight: '800' },
  retail: { fontSize: 11, color: '#94A3B8', textDecorationLine: 'line-through' },
  saveTxt: { fontSize: 11, color: '#10B981', fontWeight: '800' },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  bulkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#00B4D8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  bulkBtnTxt: { color: '#0A2540', fontSize: 11, fontWeight: '800' },
});
