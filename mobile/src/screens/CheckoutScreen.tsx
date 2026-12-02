import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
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

const WebView =
  Platform.OS !== 'web' ? require('react-native-webview').WebView : null;
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db } from '../services/firebase';
import {
  buildRazorpayCheckoutHtml,
  createRazorpayTestOrder,
  verifyRazorpayPayment,
} from '../services/payment';
import { sendConfirmationEmail } from '../services/email';
import { sendOrderSms } from '../services/sms';
import { OSMAddressPickerModal } from '../components/OSMAddressPickerModal';
import type { CustomerAddress, PaymentStatus, RootStackParamList } from '../types';

export function CheckoutScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    theme,
    user,
    role,
    customerProfile,
    dealerProfile,
    cart,
    cartSubtotal,
    getEffectivePrice,
    saveCustomerAddress,
    clearCart,
  } = useApp();

  const savedAddresses = customerProfile?.addresses || [];
  const [selectedAddress, setSelectedAddress] = useState<CustomerAddress | null>(
    savedAddresses[0] || null
  );
  const [manualAddress, setManualAddress] = useState(
    dealerProfile?.address || savedAddresses[0]?.fullAddress || ''
  );
  const [phone, setPhone] = useState(
    customerProfile?.phone || dealerProfile?.phone || ''
  );
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  const [placing, setPlacing] = useState(false);
  const [razorpayHtml, setRazorpayHtml] = useState<string | null>(null);
  const [sandboxModal, setSandboxModal] = useState<{
    orderId: string;
    amount: number;
  } | null>(null);

  const totalQuantity = useMemo(
    () => cart.reduce((s, item) => s + item.quantity, 0),
    [cart]
  );

  const shippingFee = cartSubtotal >= 2000 || role === 'dealer' ? 0 : 99;
  const totalAmount = cartSubtotal + shippingFee;

  const finalAddressText = selectedAddress?.fullAddress || manualAddress.trim();

  const finalizeOrderInFirestore = async (paymentOutcome: {
    paymentStatus: PaymentStatus;
    mode: 'razorpay_test' | 'test_fallback';
    razorpayOrderId: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    failureReason?: string;
  }) => {
    if (!db || !user || !role) {
      Alert.alert('Not Authenticated', 'Please sign in before placing an order.');
      return;
    }

    const orderId = `AQP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const buyerName =
      role === 'dealer'
        ? dealerProfile?.contactName || 'Dealer'
        : customerProfile?.name || 'Customer';
    const buyerEmail =
      role === 'dealer'
        ? dealerProfile?.email || user.email || ''
        : customerProfile?.email || user.email || '';

    const itemsPayload = cart.map((c) => {
      const unitPrice = getEffectivePrice(c.product);
      return {
        productId: c.product.id,
        name: c.product.name,
        imageUrl: c.product.imageUrl,
        category: c.product.category,
        quantity: c.quantity,
        unitPrice,
        totalPrice: unitPrice * c.quantity,
      };
    });

    await setDoc(doc(db, 'orders', orderId), {
      orderId,
      userId: user.uid,
      userRole: role,
      customerDetails: {
        name: buyerName,
        ...(role === 'dealer' && dealerProfile?.businessName
          ? { businessName: dealerProfile.businessName }
          : {}),
        email: buyerEmail,
        phone: phone.trim(),
        address: finalAddressText,
        city: selectedAddress?.city || dealerProfile?.city || 'Bengaluru',
        pincode: selectedAddress?.pincode || '',
        ...(selectedAddress?.lat ? { lat: selectedAddress.lat } : {}),
        ...(selectedAddress?.lng ? { lng: selectedAddress.lng } : {}),
      },
      items: itemsPayload,
      totalQuantity,
      subtotal: cartSubtotal,
      taxAmount: 0,
      shippingFee,
      totalAmount,
      paymentMethod: 'razorpay',
      paymentStatus: paymentOutcome.paymentStatus,
      paymentDetails: {
        razorpayOrderId: paymentOutcome.razorpayOrderId,
        ...(paymentOutcome.razorpayPaymentId
          ? { razorpayPaymentId: paymentOutcome.razorpayPaymentId }
          : {}),
        ...(paymentOutcome.razorpaySignature
          ? { razorpaySignature: paymentOutcome.razorpaySignature }
          : {}),
        mode: paymentOutcome.mode,
        ...(paymentOutcome.failureReason
          ? { failureReason: paymentOutcome.failureReason }
          : {}),
      },
      orderStatus: paymentOutcome.paymentStatus === 'failed' ? 'cancelled' : 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (paymentOutcome.paymentStatus === 'paid') {
      sendConfirmationEmail({
        to_email: buyerEmail,
        to_name: buyerName,
        subject: `AquaPure Order Confirmed (${orderId})`,
        reference_id: orderId,
        summary: `${totalQuantity} item(s): ${itemsPayload[0]?.name}`,
        amount: `₹${totalAmount.toLocaleString('en-IN')}`,
      }).catch(() => {});
      sendOrderSms(
        phone.trim(),
        `AquaPure: Order ${orderId} confirmed for Rs.${totalAmount}. Track live in your AquaPure app.`
      ).catch(() => {});
      clearCart();
    }

    navigation.replace('OrderConfirmation', {
      orderId,
      amount: totalAmount,
      paymentStatus: paymentOutcome.paymentStatus,
      paymentId: paymentOutcome.razorpayPaymentId,
      mode: paymentOutcome.mode,
    });
  };

  const handleRazorpayMessage = useCallback(
    async (raw: string) => {
      try {
        const msg = JSON.parse(raw);
        if (!msg || !msg.type) return;
        setRazorpayHtml(null);
        if (msg.type === 'success') {
          const verifyRes = await verifyRazorpayPayment({
            razorpay_order_id: msg.data.razorpay_order_id || `order_${Date.now()}`,
            razorpay_payment_id: msg.data.razorpay_payment_id,
            razorpay_signature: msg.data.razorpay_signature,
            mode: 'razorpay_test',
          });
          await finalizeOrderInFirestore({
            paymentStatus: verifyRes.verified ? 'paid' : 'failed',
            mode: 'razorpay_test',
            razorpayOrderId: msg.data.razorpay_order_id || `order_${Date.now()}`,
            razorpayPaymentId: msg.data.razorpay_payment_id,
            razorpaySignature: msg.data.razorpay_signature,
            ...(verifyRes.verified
              ? {}
              : { failureReason: 'Razorpay HMAC signature verification failed' }),
          });
        } else if (msg.type === 'failed') {
          await finalizeOrderInFirestore({
            paymentStatus: 'failed',
            mode: 'razorpay_test',
            razorpayOrderId: `order_fail_${Date.now()}`,
            failureReason: msg.error?.description || 'Razorpay payment failed',
          });
        }
      } catch {
        // Ignore unrelated postMessage frames
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cart, cartSubtotal, finalAddressText, phone]
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || !razorpayHtml) return;
    const handler = (event: MessageEvent) => {
      if (typeof event.data === 'string') {
        handleRazorpayMessage(event.data);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [razorpayHtml, handleRazorpayMessage]);

  const handlePayNow = async () => {
    if (!finalAddressText || !phone.trim()) {
      Alert.alert(
        'Missing Delivery Details',
        'Please select or enter a delivery address and mobile number.'
      );
      return;
    }

    setPlacing(true);
    try {
      const receipt = `rcpt_${Date.now()}`;
      const rzpOrder = await createRazorpayTestOrder(totalAmount, receipt);

      if (rzpOrder.mode === 'razorpay_test' && rzpOrder.keyId) {
        const html = buildRazorpayCheckoutHtml({
          keyId: rzpOrder.keyId,
          orderId: rzpOrder.orderId,
          amountInPaise: rzpOrder.amount,
          name:
            dealerProfile?.contactName || customerProfile?.name || 'AquaPure User',
          email: dealerProfile?.email || customerProfile?.email || '',
          phone: phone.trim(),
        });
        setRazorpayHtml(html);
      } else {
        setSandboxModal({ orderId: rzpOrder.orderId, amount: totalAmount });
      }
    } catch (err) {
      Alert.alert(
        'Checkout Error',
        err instanceof Error ? err.message : 'Unable to start payment'
      );
    } finally {
      setPlacing(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Checkout & Payment</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Address Section */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.secTitle, { color: theme.text }]}>Delivery Location</Text>
            <TouchableOpacity
              onPress={() => setMapPickerOpen(true)}
              style={styles.mapBtn}
            >
              <Ionicons name="map" size={14} color="#0A2540" />
              <Text style={styles.mapBtnTxt}>Pick on OSM Map</Text>
            </TouchableOpacity>
          </View>

          {savedAddresses.map((addr) => {
            const active = selectedAddress?.id === addr.id;
            return (
              <TouchableOpacity
                key={addr.id}
                onPress={() => {
                  setSelectedAddress(addr);
                  setManualAddress(addr.fullAddress);
                }}
                style={[
                  styles.addrOption,
                  {
                    borderColor: active ? '#00B4D8' : theme.border,
                    backgroundColor: active ? theme.aquaSoft : theme.bg,
                  },
                ]}
              >
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={active ? '#00B4D8' : theme.textSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: theme.text, fontSize: 13 }}>
                    {addr.label} • {addr.city}
                  </Text>
                  <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                    {addr.fullAddress}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}

          <TextInput
            value={manualAddress}
            onChangeText={(txt) => {
              setManualAddress(txt);
              setSelectedAddress(null);
            }}
            placeholder="Full delivery address (house, street, city, pincode) *"
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[
              styles.input,
              { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border },
            ]}
          />

          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="Contact Phone Number *"
            keyboardType="phone-pad"
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.input,
              { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border },
            ]}
          />
        </View>

        {/* Order Summary */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.secTitle, { color: theme.text }]}>
            Order Summary ({totalQuantity} items)
          </Text>
          {cart.map((c) => {
            const unit = getEffectivePrice(c.product);
            return (
              <View key={c.product.id} style={styles.summaryRow}>
                <Text style={{ color: theme.text, flex: 1, fontSize: 13 }} numberOfLines={1}>
                  {c.quantity}× {c.product.name}
                </Text>
                <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                  ₹{(unit * c.quantity).toLocaleString('en-IN')}
                </Text>
              </View>
            );
          })}
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <View style={styles.summaryRow}>
            <Text style={{ color: theme.textSecondary }}>Shipping</Text>
            <Text style={{ color: '#10B981', fontWeight: '700' }}>
              {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={{ color: theme.text, fontWeight: '800', fontSize: 16 }}>
              Total Payable
            </Text>
            <Text style={{ color: theme.text, fontWeight: '800', fontSize: 18 }}>
              ₹{totalAmount.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={handlePayNow}
          disabled={placing || cart.length === 0}
          style={styles.payBtn}
        >
          {placing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="shield-checkmark" size={18} color="#00B4D8" />
              <Text style={styles.payTxt}>
                Pay ₹{totalAmount.toLocaleString('en-IN')} (Razorpay Test Mode)
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* OpenStreetMap Picker */}
      <OSMAddressPickerModal
        visible={mapPickerOpen}
        onClose={() => setMapPickerOpen(false)}
        onSelectAddress={async (addr) => {
          setSelectedAddress(addr);
          setManualAddress(addr.fullAddress);
          if (role === 'customer') {
            await saveCustomerAddress(addr).catch(() => {});
          }
        }}
      />

      {/* Razorpay Live Test Checkout WebView */}
      <Modal
        visible={Boolean(razorpayHtml)}
        animationType="slide"
        onRequestClose={() => setRazorpayHtml(null)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: '#0A2540' }}>
          <View style={styles.wvHeader}>
            <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
              Razorpay Test Gateway
            </Text>
            <TouchableOpacity onPress={() => setRazorpayHtml(null)}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          {razorpayHtml && Platform.OS === 'web' ? (
            <iframe
              title="Razorpay Checkout"
              srcDoc={razorpayHtml}
              style={{ border: 0, width: '100%', height: '100%' }}
            />
          ) : razorpayHtml ? (
            <WebView
              originWhitelist={['*']}
              source={{ html: razorpayHtml }}
              onMessage={(e: { nativeEvent: { data: string } }) =>
                handleRazorpayMessage(e.nativeEvent.data)
              }
            />
          ) : null}
        </SafeAreaView>
      </Modal>

      {/* Clearly Labelled Sandbox Fallback Modal (when Razorpay keys aren't set yet) */}
      <Modal
        visible={Boolean(sandboxModal)}
        transparent
        animationType="fade"
        onRequestClose={() => setSandboxModal(null)}
      >
        <View style={styles.sandboxOverlay}>
          <View style={[styles.sandboxCard, { backgroundColor: theme.card }]}>
            <View style={styles.sandboxTag}>
              <Text style={styles.sandboxTagTxt}>TEST CONFIGURATION MODE</Text>
            </View>
            <Text style={[styles.sandboxTitle, { color: theme.text }]}>
              Razorpay Sandbox Simulator
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12, lineHeight: 18 }}>
              `EXPO_PUBLIC_RAZORPAY_KEY_ID` is not set yet. Simulate a Test Mode payment outcome
              below to verify Firestore order creation and failure handling without pretending a
              live gateway transaction occurred.
            </Text>
            <Text style={{ fontWeight: '800', color: theme.text, fontSize: 16 }}>
              Amount: ₹{sandboxModal?.amount.toLocaleString('en-IN')}
            </Text>

            <TouchableOpacity
              onPress={async () => {
                const info = sandboxModal!;
                setSandboxModal(null);
                await finalizeOrderInFirestore({
                  paymentStatus: 'paid',
                  mode: 'test_fallback',
                  razorpayOrderId: info.orderId,
                  razorpayPaymentId: `pay_test_${Date.now()}`,
                });
              }}
              style={[styles.sbBtn, { backgroundColor: '#10B981' }]}
            >
              <Text style={styles.sbBtnTxt}>Simulate Payment Success</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={async () => {
                const info = sandboxModal!;
                setSandboxModal(null);
                await finalizeOrderInFirestore({
                  paymentStatus: 'failed',
                  mode: 'test_fallback',
                  razorpayOrderId: info.orderId,
                  failureReason: 'Simulated card decline in Test Mode',
                });
              }}
              style={[styles.sbBtn, { backgroundColor: '#EF4444' }]}
            >
              <Text style={styles.sbBtnTxt}>Simulate Payment Failure</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSandboxModal(null)}
              style={{ alignItems: 'center', paddingVertical: 6 }}
            >
              <Text style={{ color: theme.textSecondary, fontWeight: '700' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secTitle: { fontSize: 15, fontWeight: '800' },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#00B4D8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  mapBtnTxt: { color: '#0A2540', fontSize: 11, fontWeight: '800' },
  addrOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  divider: { height: 1, marginVertical: 4 },
  payBtn: {
    backgroundColor: '#0A2540',
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  payTxt: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  wvHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  sandboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10,37,64,0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  sandboxCard: { borderRadius: 22, padding: 20, gap: 12 },
  sandboxTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sandboxTagTxt: { color: '#92400E', fontSize: 10, fontWeight: '800' },
  sandboxTitle: { fontSize: 18, fontWeight: '800' },
  sbBtn: { borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  sbBtnTxt: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
