import React, { useState } from 'react';
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { ProductImage } from '../components/ProductImage';
import type { RootStackParamList } from '../types';

export function ProductDetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'ProductDetail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme, role, getEffectivePrice, addToCart } = useApp();
  const { product } = route.params;

  const isDealer = role === 'dealer';
  const unitPrice = getEffectivePrice(product);
  const minQty = isDealer ? product.minBulkQty || 5 : 1;
  const [qty, setQty] = useState(minQty);
  const [lightboxVisible, setLightboxVisible] = useState(false);

  const handleAdd = () => {
    addToCart(product, qty);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={[styles.topBar, { borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.topTitle, { color: theme.text }]} numberOfLines={1}>
          {product.category}
        </Text>
        <TouchableOpacity onPress={() => setLightboxVisible(true)} style={styles.backBtn}>
          <Ionicons name="expand-outline" size={20} color={theme.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity activeOpacity={0.9} onPress={() => setLightboxVisible(true)}>
          <ProductImage product={product} style={styles.heroImg} />
          <View style={styles.zoomHint}>
            <Ionicons name="search" size={14} color="#FFFFFF" />
            <Text style={styles.zoomHintText}>Tap to zoom</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.body}>
          <View style={styles.badgeRow}>
            <View style={styles.catBadge}>
              <Text style={styles.catBadgeTxt}>{product.category}</Text>
            </View>
            <View
              style={[
                styles.stockBadge,
                { backgroundColor: product.inStock ? '#DCFCE7' : '#FEE2E2' },
              ]}
            >
              <Text
                style={{
                  color: product.inStock ? '#15803D' : '#B91C1C',
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                {product.inStock ? `In Stock (${product.stock})` : 'Out of Stock'}
              </Text>
            </View>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>{product.name}</Text>
          <Text style={{ color: theme.textSecondary, fontSize: 12 }}>SKU: {product.sku}</Text>

          <View style={styles.priceBlock}>
            <Text style={[styles.price, { color: theme.text }]}>
              ₹{unitPrice.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.mrp}>₹{product.originalPrice.toLocaleString('en-IN')}</Text>
            {isDealer && (
              <View style={styles.wholesalePill}>
                <Text style={styles.wholesaleTxt}>
                  WHOLESALE (Min {minQty} units)
                </Text>
              </View>
            )}
          </View>

          <Text style={[styles.desc, { color: theme.textSecondary }]}>
            {product.description}
          </Text>

          {/* Specifications */}
          <Text style={[styles.secHeading, { color: theme.text }]}>
            Technical Specifications
          </Text>
          <View style={[styles.specCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            {Object.entries(product.specifications || {}).map(([key, val]) => (
              <View key={key} style={[styles.specRow, { borderBottomColor: theme.border }]}>
                <Text style={[styles.specKey, { color: theme.textSecondary }]}>{key}</Text>
                <Text style={[styles.specVal, { color: theme.text }]}>{val}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View style={[styles.bottomBar, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
        <View style={[styles.qtyBox, { backgroundColor: theme.surface }]}>
          <TouchableOpacity
            onPress={() => setQty((q) => Math.max(minQty, q - 1))}
            style={styles.qtyBtn}
          >
            <Ionicons name="remove" size={18} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.qtyNum, { color: theme.text }]}>{qty}</Text>
          <TouchableOpacity
            onPress={() => setQty((q) => q + 1)}
            style={styles.qtyBtn}
          >
            <Ionicons name="add" size={18} color={theme.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={handleAdd}
          disabled={!product.inStock}
          style={[
            styles.ctaBtn,
            { backgroundColor: product.inStock ? '#0A2540' : '#94A3B8' },
          ]}
        >
          <Ionicons name="cart" size={18} color="#00B4D8" />
          <Text style={styles.ctaTxt}>
            Add ₹{(unitPrice * qty).toLocaleString('en-IN')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Bonus: Image Lightbox Modal */}
      <Modal
        visible={lightboxVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLightboxVisible(false)}
      >
        <View style={styles.lightboxBackdrop}>
          <TouchableOpacity
            onPress={() => setLightboxVisible(false)}
            style={styles.lightboxClose}
          >
            <Ionicons name="close-circle" size={36} color="#FFFFFF" />
          </TouchableOpacity>
          <ProductImage product={product} style={styles.lightboxImg} resizeMode="contain" />
          <Text style={styles.lightboxCaption}>{product.name}</Text>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 6 },
  topTitle: { fontSize: 15, fontWeight: '700', flex: 1, textAlign: 'center' },
  scroll: { paddingBottom: 100 },
  heroImg: { width: '100%', height: 320, backgroundColor: '#E0F2FE' },
  zoomHint: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    backgroundColor: 'rgba(10,37,64,0.75)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  zoomHintText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  body: { padding: 18, gap: 10 },
  badgeRow: { flexDirection: 'row', gap: 8 },
  catBadge: {
    backgroundColor: '#E0F7FA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  catBadgeTxt: { color: '#0F3D6E', fontSize: 11, fontWeight: '800' },
  stockBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  title: { fontSize: 21, fontWeight: '800', lineHeight: 27 },
  priceBlock: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  price: { fontSize: 26, fontWeight: '800' },
  mrp: { fontSize: 15, color: '#94A3B8', textDecorationLine: 'line-through' },
  wholesalePill: {
    backgroundColor: '#0A2540',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  wholesaleTxt: { color: '#00B4D8', fontSize: 11, fontWeight: '800' },
  desc: { fontSize: 14, lineHeight: 21 },
  secHeading: { fontSize: 16, fontWeight: '800', marginTop: 8 },
  specCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  specKey: { fontSize: 12, fontWeight: '700', flex: 1 },
  specVal: { fontSize: 12, fontWeight: '600', flex: 1.4, textAlign: 'right' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderTopWidth: 1,
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 10,
  },
  qtyBtn: { padding: 6 },
  qtyNum: { fontSize: 16, fontWeight: '800', minWidth: 24, textAlign: 'center' },
  ctaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 14,
  },
  ctaTxt: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 17, 30, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  lightboxClose: { position: 'absolute', top: 48, right: 20, zIndex: 10 },
  lightboxImg: { width: '100%', height: 380 },
  lightboxCaption: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', marginTop: 16, textAlign: 'center' },
});
