import React, { useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { OSMAddressPickerModal } from '../components/OSMAddressPickerModal';
import type { RootStackParamList } from '../types';

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    theme,
    toggleTheme,
    role,
    customerProfile,
    dealerProfile,
    updateCustomerProfile,
    updateDealerProfile,
    saveCustomerAddress,
    unreadNotifications,
    logout,
  } = useApp();

  const [name, setName] = useState(
    customerProfile?.name || dealerProfile?.contactName || ''
  );
  const [phone, setPhone] = useState(
    customerProfile?.phone || dealerProfile?.phone || ''
  );
  const [dealerCity, setDealerCity] = useState(dealerProfile?.city || '');
  const [dealerAddress, setDealerAddress] = useState(dealerProfile?.address || '');
  const [savedNotice, setSavedNotice] = useState('');
  const [mapOpen, setMapOpen] = useState(false);

  const handleSaveProfile = async () => {
    setSavedNotice('');
    if (role === 'customer') {
      await updateCustomerProfile({ name, phone });
      setSavedNotice('Customer profile updated in Firestore.');
      Alert.alert('Saved', 'Customer profile updated in Firestore.');
    } else if (role === 'dealer') {
      await updateDealerProfile({
        contactName: name,
        phone,
        city: dealerCity,
        address: dealerAddress,
      });
      setSavedNotice('Dealer profile updated in Firestore.');
      Alert.alert('Saved', 'Dealer profile updated in Firestore.');
    }
  };

  const handleShareReferral = async () => {
    const code = customerProfile?.referralCode || 'AQUA-PURE10';
    await Share.share({
      message: `Get ₹500 off on your AquaPure Water Purifier! Use my referral code: ${code}`,
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header Card */}
        <View style={styles.heroCard}>
          <View style={styles.avatar}>
            <Ionicons
              name={role === 'dealer' ? 'business' : 'person'}
              size={30}
              color="#0A2540"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroName}>
              {dealerProfile?.businessName || customerProfile?.name || 'AquaPure User'}
            </Text>
            <Text style={styles.heroSub}>
              {dealerProfile?.email || customerProfile?.email}
            </Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeTxt}>
                {role === 'dealer' ? 'VERIFIED B2B DEALER' : 'CUSTOMER ACCOUNT'}
              </Text>
            </View>
          </View>
        </View>

        {/* Notifications + Dark Mode */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.menuRow}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="notifications-outline" size={20} color="#00B4D8" />
              <Text style={{ color: theme.text, fontWeight: '700' }}>
                Notifications ({unreadNotifications} unread)
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.menuRow}>
            <View style={styles.menuLeft}>
              <Ionicons name="moon-outline" size={20} color="#00B4D8" />
              <Text style={{ color: theme.text, fontWeight: '700' }}>Dark Mode</Text>
            </View>
            <Switch
              value={theme.isDark}
              onValueChange={toggleTheme}
              trackColor={{ true: '#00B4D8', false: '#CBD5E1' }}
            />
          </View>
        </View>

        {/* Customer Details & Addresses */}
        {role === 'customer' && customerProfile && (
          <>
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>Profile Details</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Full Name"
                placeholderTextColor={theme.textSecondary}
                style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
              />
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="Phone Number"
                keyboardType="phone-pad"
                placeholderTextColor={theme.textSecondary}
                style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
              />
              <TouchableOpacity onPress={handleSaveProfile} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnTxt}>Update Profile</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.addrHeader}>
                <Text style={[styles.secTitle, { color: theme.text }]}>
                  Saved Addresses ({customerProfile.addresses?.length || 0})
                </Text>
                <TouchableOpacity onPress={() => setMapOpen(true)} style={styles.addAddrBtn}>
                  <Ionicons name="location" size={14} color="#0A2540" />
                  <Text style={styles.addAddrTxt}>+ Map Pin</Text>
                </TouchableOpacity>
              </View>

              {(customerProfile.addresses || []).map((a) => (
                <View
                  key={a.id}
                  style={[styles.addrBox, { backgroundColor: theme.surface }]}
                >
                  <Text style={{ color: theme.text, fontWeight: '800', fontSize: 13 }}>
                    {a.label} — {a.city} ({a.pincode})
                  </Text>
                  <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                    {a.fullAddress}
                  </Text>
                </View>
              ))}
            </View>

            {/* Bonus Referral Card */}
            <View style={[styles.card, { backgroundColor: '#0F3D6E', borderColor: '#0F3D6E' }]}>
              <Text style={{ color: '#38BDF8', fontSize: 11, fontWeight: '800' }}>
                REFER & EARN ₹500
              </Text>
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>
                Code: {customerProfile.referralCode || 'AQUA-VIP26'}
              </Text>
              <TouchableOpacity onPress={handleShareReferral} style={styles.refBtn}>
                <Ionicons name="share-social" size={16} color="#0A2540" />
                <Text style={{ color: '#0A2540', fontWeight: '800', fontSize: 13 }}>
                  Share Referral Code
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Dealer Details */}
        {role === 'dealer' && dealerProfile && (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.secTitle, { color: theme.text }]}>Dealer Business Profile</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
              GST: {dealerProfile.gstNumber || 'N/A'} • Tier: {dealerProfile.discountTier}
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Contact Name"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Business Phone"
              keyboardType="phone-pad"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <TextInput
              value={dealerCity}
              onChangeText={setDealerCity}
              placeholder="City"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <TextInput
              value={dealerAddress}
              onChangeText={setDealerAddress}
              placeholder="Warehouse Address"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <TouchableOpacity onPress={handleSaveProfile} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnTxt}>Update Dealer Profile</Text>
            </TouchableOpacity>
          </View>
        )}
        {savedNotice ? (
          <Text style={{ color: '#10B981', fontWeight: '700', textAlign: 'center', fontSize: 12 }}>
            {savedNotice}
          </Text>
        ) : null}

        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={18} color="#EF4444" />
          <Text style={styles.logoutTxt}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>

      <OSMAddressPickerModal
        visible={mapOpen}
        onClose={() => setMapOpen(false)}
        onSelectAddress={async (addr) => {
          await saveCustomerAddress(addr);
          Alert.alert('Saved', 'Address pinned via OpenStreetMap and saved.');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  heroCard: {
    backgroundColor: '#0A2540',
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#00B4D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  heroSub: { color: '#CBD5E1', fontSize: 12, marginTop: 2 },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,180,216,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 6,
  },
  roleBadgeTxt: { color: '#38BDF8', fontSize: 10, fontWeight: '800' },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  menuRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  divider: { height: 1 },
  secTitle: { fontSize: 15, fontWeight: '800' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  primaryBtn: {
    backgroundColor: '#0A2540',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnTxt: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  addrHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addAddrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#00B4D8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addAddrTxt: { color: '#0A2540', fontSize: 11, fontWeight: '800' },
  addrBox: { borderRadius: 12, padding: 10, gap: 3 },
  refBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#00B4D8',
    borderRadius: 12,
    paddingVertical: 10,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 14,
    paddingVertical: 14,
  },
  logoutTxt: { color: '#EF4444', fontWeight: '800', fontSize: 14 },
});
