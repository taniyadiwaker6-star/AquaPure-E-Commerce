import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import type { RootStackParamList } from '../types';

export function OrderConfirmationScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'OrderConfirmation'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme, role } = useApp();
  const { orderId, amount, paymentStatus, paymentId, mode } = route.params;

  const isSuccess = paymentStatus === 'paid';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: isSuccess ? '#DCFCE7' : '#FEE2E2' },
          ]}
        >
          <Ionicons
            name={isSuccess ? 'checkmark-circle' : 'close-circle'}
            size={64}
            color={isSuccess ? '#10B981' : '#EF4444'}
          />
        </View>

        <Text style={[styles.title, { color: theme.text }]}>
          {isSuccess ? 'Order Placed Successfully!' : 'Payment Failed'}
        </Text>
        <Text style={{ color: theme.textSecondary, textAlign: 'center', fontSize: 13 }}>
          {isSuccess
            ? 'Your order has been saved to Cloud Firestore and synced live with the AquaPure Admin Dashboard.'
            : 'The failed payment attempt was recorded in Firestore. You can retry checkout from your cart.'}
        </Text>

        <View style={[styles.metaBox, { backgroundColor: theme.surface }]}>
          <Row label="Order ID" value={orderId} themeText={theme.text} />
          <Row
            label="Total Amount"
            value={`₹${amount.toLocaleString('en-IN')}`}
            themeText={theme.text}
          />
          <Row
            label="Payment Status"
            value={paymentStatus.toUpperCase()}
            themeText={isSuccess ? '#10B981' : '#EF4444'}
          />
          {paymentId && <Row label="Payment ID" value={paymentId} themeText={theme.text} />}
          {mode && <Row label="Gateway Mode" value={mode} themeText={theme.text} />}
        </View>

        <TouchableOpacity
          onPress={() =>
            navigation.reset({
              index: 0,
              routes: [{ name: role === 'dealer' ? 'DealerTabs' : 'CustomerTabs' }],
            })
          }
          style={styles.btn}
        >
          <Text style={styles.btnTxt}>
            {isSuccess ? 'Track Order in App' : 'Return to App'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function Row({
  label,
  value,
  themeText,
}: {
  label: string;
  value: string;
  themeText: string;
}) {
  return (
    <View style={styles.row}>
      <Text style={{ color: '#64748B', fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: themeText, fontSize: 12, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, justifyContent: 'center', padding: 20 },
  card: { borderRadius: 24, borderWidth: 1, padding: 24, alignItems: 'center', gap: 14 },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  metaBox: { width: '100%', borderRadius: 16, padding: 14, gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  btn: {
    width: '100%',
    backgroundColor: '#0A2540',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  btnTxt: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
