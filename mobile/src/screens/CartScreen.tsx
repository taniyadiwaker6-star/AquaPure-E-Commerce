import React from 'react';
import {
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { ProductImage } from '../components/ProductImage';
import type { RootStackParamList } from '../types';

export function CartScreen() {
  const {
    theme,
    cart,
    cartSubtotal,
    role,
    getEffectivePrice,
    updateCartQty,
    removeFromCart,
  } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {role === 'dealer' ? 'Wholesale Bulk Cart' : 'Shopping Cart'}
        </Text>
        <Text style={{ color: '#00B4D8', fontWeight: '800', fontSize: 13 }}>
          {cart.length} SKU(s)
        </Text>
      </View>

      <FlatList
        data={cart}
        keyExtractor={(item) => item.product.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const unitPrice = getEffectivePrice(item.product);
          const minQty = role === 'dealer' ? item.product.minBulkQty || 1 : 1;
          return (
            <View
              style={[
                styles.itemCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <ProductImage product={item.product} style={styles.thumb} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
                  {item.product.name}
                </Text>
                <Text style={{ color: '#00B4D8', fontWeight: '800', fontSize: 14 }}>
                  ₹{unitPrice.toLocaleString('en-IN')} × {item.quantity} = ₹
                  {(unitPrice * item.quantity).toLocaleString('en-IN')}
                </Text>
                {role === 'dealer' && (
                  <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: '600' }}>
                    Min Wholesale Qty: {minQty} units
                  </Text>
                )}
                <View style={styles.controlsRow}>
                  <View style={[styles.qtyBox, { backgroundColor: theme.surface }]}>
                    <TouchableOpacity
                      onPress={() => {
                        const nextQty = item.quantity - 1;
                        updateCartQty(
                          item.product.id,
                          nextQty < minQty ? 0 : nextQty
                        );
                      }}
                      style={styles.qtyBtn}
                    >
                      <Ionicons name="remove" size={16} color={theme.text} />
                    </TouchableOpacity>
                    <Text style={[styles.qtyVal, { color: theme.text }]}>
                      {item.quantity}
                    </Text>
                    <TouchableOpacity
                      onPress={() => updateCartQty(item.product.id, item.quantity + 1)}
                      style={styles.qtyBtn}
                    >
                      <Ionicons name="add" size={16} color={theme.text} />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    onPress={() => removeFromCart(item.product.id)}
                    style={styles.trashBtn}
                  >
                    <Ionicons name="trash-outline" size={18} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="cart-outline" size={56} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Your cart is empty</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 13, textAlign: 'center' }}>
              Browse AquaPure RO, UV, UF purifiers, filters, and pumps to add items.
            </Text>
          </View>
        }
      />

      {cart.length > 0 && (
        <View style={[styles.footer, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
          <View style={styles.totalRow}>
            <Text style={{ color: theme.textSecondary, fontSize: 14 }}>Subtotal</Text>
            <Text style={[styles.totalAmt, { color: theme.text }]}>
              ₹{cartSubtotal.toLocaleString('en-IN')}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Checkout')}
            style={styles.checkoutBtn}
          >
            <Text style={styles.checkoutTxt}>Proceed to Checkout</Text>
            <Ionicons name="arrow-forward" size={18} color="#00B4D8" />
          </TouchableOpacity>
        </View>
      )}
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
  itemCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  thumb: { width: 82, height: 82, borderRadius: 12, backgroundColor: '#E0F2FE' },
  name: { fontSize: 14, fontWeight: '700' },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  qtyBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, gap: 10, padding: 4 },
  qtyBtn: { padding: 4 },
  qtyVal: { fontSize: 14, fontWeight: '800', minWidth: 20, textAlign: 'center' },
  trashBtn: { padding: 6 },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  footer: { padding: 16, borderTopWidth: 1, gap: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalAmt: { fontSize: 22, fontWeight: '800' },
  checkoutBtn: {
    backgroundColor: '#0A2540',
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  checkoutTxt: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
