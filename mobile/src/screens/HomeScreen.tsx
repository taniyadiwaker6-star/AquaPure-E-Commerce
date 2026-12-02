import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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

export function HomeScreen() {
  const {
    theme,
    products,
    productsLoading,
    customerProfile,
    addToCart,
    unreadNotifications,
  } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 6),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const renderCard = ({ item }: { item: Product }) => {
    const discount = Math.round(
      ((item.originalPrice - item.price) / Math.max(1, item.originalPrice)) * 100
    );
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('ProductDetail', { product: item })}
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.imgWrap}>
          <ProductImage product={item} style={styles.cardImg} />
          {discount > 0 && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>{discount}% OFF</Text>
            </View>
          )}
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.catLabel} numberOfLines={1}>
            {item.category}
          </Text>
          <Text style={[styles.prodTitle, { color: theme.text }]} numberOfLines={2}>
            {item.name}
          </Text>

          <View style={styles.ratingRow}>
            <Ionicons name="star" size={12} color="#F59E0B" />
            <Text style={[styles.ratingTxt, { color: theme.textSecondary }]}>
              {item.rating} ({item.reviewCount})
            </Text>
          </View>

          <View style={styles.priceRow}>
            <View>
              <Text style={[styles.price, { color: theme.text }]}>
                ₹{item.price.toLocaleString('en-IN')}
              </Text>
              <Text style={styles.mrp}>₹{item.originalPrice.toLocaleString('en-IN')}</Text>
            </View>
            <TouchableOpacity
              onPress={() => addToCart(item, 1)}
              disabled={!item.inStock}
              style={[
                styles.addBtn,
                { backgroundColor: item.inStock ? '#0A2540' : '#94A3B8' },
              ]}
            >
              <Ionicons name="add" size={18} color="#00B4D8" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <FlatList
        data={filteredProducts}
        numColumns={2}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            {/* Top Navy Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.greeting}>
                  Hello, {customerProfile?.name?.split(' ')[0] || 'Guest'}
                </Text>
                <Text style={styles.subGreeting}>
                  Explore 56+ Certified Water Purifiers
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('Notifications')}
                style={styles.bellBtn}
              >
                <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
                {unreadNotifications > 0 && (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeTxt}>{unreadNotifications}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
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
                placeholder="Search RO, UV, Filters, Pumps, Spares..."
                placeholderTextColor={theme.textSecondary}
                style={[styles.searchInput, { color: theme.text }]}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            {/* Promo Banner */}
            <View style={styles.promoBanner}>
              <View style={{ flex: 1 }}>
                <Text style={styles.promoTag}>PURE WATER GUARANTEE</Text>
                <Text style={styles.promoTitle}>Free Installation + TDS Checkup</Text>
                <Text style={styles.promoSub}>
                  Real-time order tracking & certified AquaPure technicians
                </Text>
              </View>
              <Ionicons name="water" size={44} color="#00B4D8" />
            </View>

            {/* Category Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catScroll}
            >
              {['All', ...CATEGORIES].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[
                      styles.catPill,
                      {
                        backgroundColor: active ? '#0A2540' : theme.card,
                        borderColor: active ? '#0A2540' : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.catPillTxt,
                        { color: active ? '#00B4D8' : theme.text },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Featured Carousel when showing All & no search */}
            {selectedCategory === 'All' && !search && featuredProducts.length > 0 && (
              <View style={{ marginBottom: 14 }}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Featured Bestsellers
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
                >
                  {featuredProducts.map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => navigation.navigate('ProductDetail', { product: p })}
                      style={[
                        styles.featuredCard,
                        { backgroundColor: theme.card, borderColor: theme.border },
                      ]}
                    >
                      <ProductImage product={p} style={styles.featuredImg} />
                      <Text
                        style={[styles.featuredName, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {p.name}
                      </Text>
                      <Text style={styles.featuredPrice}>
                        ₹{p.price.toLocaleString('en-IN')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.catalogHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 0 }]}>
                {selectedCategory === 'All' ? 'All Products' : selectedCategory}
              </Text>
              <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '600' }}>
                {filteredProducts.length} items
              </Text>
            </View>

            {productsLoading && (
              <ActivityIndicator style={{ marginVertical: 16 }} color="#00B4D8" />
            )}
          </View>
        }
        renderItem={renderCard}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={42} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No purifiers match "{search}"
            </Text>
            <TouchableOpacity
              onPress={() => {
                setSearch('');
                setSelectedCategory('All');
              }}
              style={styles.resetBtn}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Reset Filters</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: { paddingBottom: 24 },
  header: {
    backgroundColor: '#0A2540',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  subGreeting: { color: '#38BDF8', fontSize: 12, fontWeight: '600', marginTop: 2 },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeTxt: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: -16,
    marginBottom: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    elevation: 4,
    shadowColor: '#0A2540',
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 2 },
  promoBanner: {
    marginHorizontal: 16,
    marginBottom: 14,
    backgroundColor: '#0F3D6E',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  promoTag: { color: '#38BDF8', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  promoTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', marginTop: 3 },
  promoSub: { color: '#CBD5E1', fontSize: 11, marginTop: 3 },
  catScroll: { paddingHorizontal: 16, gap: 8, marginBottom: 16 },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  catPillTxt: { fontSize: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', paddingHorizontal: 16, marginBottom: 10 },
  featuredCard: {
    width: 150,
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
  },
  featuredImg: { width: '100%', height: 110, borderRadius: 12 },
  featuredName: { fontSize: 12, fontWeight: '700', marginTop: 8 },
  featuredPrice: { color: '#00B4D8', fontSize: 14, fontWeight: '800', marginTop: 4 },
  catalogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: 16,
    marginBottom: 10,
  },
  gridRow: { paddingHorizontal: 16, gap: 12, marginBottom: 12 },
  card: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  imgWrap: { position: 'relative', backgroundColor: '#E0F2FE' },
  cardImg: { width: '100%', height: 142 },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#00B4D8',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  discountText: { color: '#0A2540', fontSize: 10, fontWeight: '800' },
  cardBody: { padding: 10, gap: 4 },
  catLabel: { fontSize: 10, fontWeight: '700', color: '#00B4D8', textTransform: 'uppercase' },
  prodTitle: { fontSize: 13, fontWeight: '700', minHeight: 34 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingTxt: { fontSize: 11, fontWeight: '600' },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  price: { fontSize: 15, fontWeight: '800' },
  mrp: { fontSize: 11, color: '#94A3B8', textDecorationLine: 'line-through' },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  resetBtn: {
    backgroundColor: '#0A2540',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
});
