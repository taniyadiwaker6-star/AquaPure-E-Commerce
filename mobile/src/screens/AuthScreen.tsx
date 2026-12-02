import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import { useApp } from '../context/AppContext';
import { isFirebaseConfigured } from '../services/firebase';
import type { UserRole } from '../types';

export function AuthScreen() {
  const { theme, loginWithRole, registerCustomer, registerDealer } = useApp();
  const [roleTab, setRoleTab] = useState<UserRole>('customer');
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithRole(email, password, roleTab);
      } else if (roleTab === 'customer') {
        if (!name.trim() || !phone.trim()) {
          throw new Error('Full name and phone number are required.');
        }
        await registerCustomer({ name, email, phone, password });
      } else {
        if (!businessName.trim() || !name.trim() || !phone.trim() || !city.trim()) {
          throw new Error('Business name, contact name, phone, and city are required.');
        }
        await registerDealer({
          businessName,
          contactName: name,
          email,
          phone,
          gstNumber,
          city,
          address: address || city,
          password,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.heroCard}>
            <View style={styles.logoRow}>
              <View style={styles.logoIcon}>
                <Ionicons name="water" size={28} color="#0A2540" />
              </View>
              <View>
                <Text style={styles.brand}>AquaPure</Text>
                <Text style={styles.tagline}>Smart Water Purification & Service</Text>
              </View>
            </View>
          </View>

          {!isFirebaseConfigured && (
            <View style={styles.warnBox}>
              <Text style={styles.warnText}>
                Firebase `.env` keys not detected. Configure `EXPO_PUBLIC_FIREBASE_*` or enable
                `EXPO_PUBLIC_USE_FIREBASE_EMULATOR=true` to authenticate.
              </Text>
            </View>
          )}

          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            {/* Customer vs Dealer Role Switcher */}
            <View style={[styles.roleToggle, { backgroundColor: theme.surface }]}>
              {(['customer', 'dealer'] as const).map((r) => {
                const active = roleTab === r;
                return (
                  <TouchableOpacity
                    key={r}
                    onPress={() => {
                      setRoleTab(r);
                      setError('');
                    }}
                    style={[
                      styles.roleBtn,
                      active && { backgroundColor: '#0A2540' },
                    ]}
                  >
                    <Ionicons
                      name={r === 'customer' ? 'person' : 'business'}
                      size={16}
                      color={active ? '#00B4D8' : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.roleText,
                        { color: active ? '#FFFFFF' : theme.textSecondary },
                      ]}
                    >
                      {r === 'customer' ? 'Customer' : 'Dealer (B2B)'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.formTitle, { color: theme.text }]}>
              {mode === 'login'
                ? `${roleTab === 'customer' ? 'Customer' : 'Dealer'} Sign In`
                : `Create ${roleTab === 'customer' ? 'Customer' : 'Wholesale Dealer'} Account`}
            </Text>

            {error ? (
              <View style={styles.errBox}>
                <Ionicons name="alert-circle" size={16} color="#DC2626" />
                <Text style={styles.errText}>{error}</Text>
              </View>
            ) : null}

            {mode === 'register' && (
              <>
                {roleTab === 'dealer' && (
                  <TextInput
                    value={businessName}
                    onChangeText={setBusinessName}
                    placeholder="Business / Agency Name *"
                    placeholderTextColor={theme.textSecondary}
                    style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                  />
                )}
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={roleTab === 'dealer' ? 'Contact Person Name *' : 'Full Name *'}
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Mobile Number (+91...) *"
                  keyboardType="phone-pad"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                />
                {roleTab === 'dealer' && (
                  <>
                    <TextInput
                      value={gstNumber}
                      onChangeText={setGstNumber}
                      placeholder="GST Number (Optional)"
                      autoCapitalize="characters"
                      placeholderTextColor={theme.textSecondary}
                      style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                    />
                    <TextInput
                      value={city}
                      onChangeText={setCity}
                      placeholder="City *"
                      placeholderTextColor={theme.textSecondary}
                      style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                    />
                    <TextInput
                      value={address}
                      onChangeText={setAddress}
                      placeholder="Warehouse / Showroom Address"
                      placeholderTextColor={theme.textSecondary}
                      style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                    />
                  </>
                )}
              </>
            )}

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email Address *"
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password (min 6 chars) *"
              secureTextEntry
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />

            <TouchableOpacity
              testID="auth-submit-btn"
              onPress={handleSubmit}
              disabled={loading}
              style={styles.submitBtn}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>
                  {mode === 'login'
                    ? `Sign In (${roleTab === 'dealer' ? 'Dealer' : 'Customer'})`
                    : 'Create Account'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              style={styles.switchBtn}
            >
              <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                {mode === 'login' ? "Don't have an account? " : 'Already registered? '}
                <Text style={{ color: '#00B4D8', fontWeight: '800' }}>
                  {mode === 'login' ? 'Register' : 'Sign In'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 40 },
  heroCard: {
    backgroundColor: '#0A2540',
    borderRadius: 24,
    padding: 22,
    marginBottom: 16,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logoIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#00B4D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  tagline: { color: '#38BDF8', fontSize: 12, fontWeight: '600', marginTop: 2 },
  warnBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  warnText: { color: '#92400E', fontSize: 12, fontWeight: '600' },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  roleToggle: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  roleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  roleText: { fontSize: 13, fontWeight: '700' },
  formTitle: { fontSize: 19, fontWeight: '800', marginTop: 4 },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 10,
  },
  errText: { color: '#B91C1C', fontSize: 12, fontWeight: '600', flex: 1 },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: '#0A2540',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  switchBtn: { alignItems: 'center', paddingVertical: 8 },
});
