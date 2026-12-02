import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { sendConfirmationEmail } from '../services/email';

const SERVICE_TYPES = [
  'Installation',
  'RO Filter Replacement',
  'Annual Maintenance (AMC)',
  'Repair & Leakage',
  'TDS Checkup',
];

const SLOTS = ['10:00 AM - 01:00 PM', '02:00 PM - 05:00 PM', '05:00 PM - 08:00 PM'];

export function ServiceScreen() {
  const { theme, customerProfile, serviceRequests, bookServiceRequest } = useApp();

  const [serviceType, setServiceType] = useState(SERVICE_TYPES[1]);
  const [productName, setProductName] = useState('AquaPure Apex 12L RO+UV+UF');
  const [preferredDate, setPreferredDate] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10)
  );
  const [preferredSlot, setPreferredSlot] = useState(SLOTS[0]);
  const [address, setAddress] = useState(
    customerProfile?.addresses?.[0]?.fullAddress || ''
  );
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookedMsg, setBookedMsg] = useState('');

  const handleBook = async () => {
    setBookedMsg('');
    if (!productName.trim() || !address.trim()) {
      Alert.alert('Required Fields', 'Please enter your purifier model and service address.');
      return;
    }
    setSubmitting(true);
    try {
      const requestId = await bookServiceRequest({
        productName: productName.trim(),
        serviceType,
        preferredDate: preferredDate.trim(),
        preferredSlot,
        address: address.trim(),
        notes: notes.trim() || 'Routine technician visit requested.',
      });

      if (customerProfile) {
        sendConfirmationEmail({
          to_email: customerProfile.email,
          to_name: customerProfile.name,
          subject: `AquaPure Service Booked (${requestId})`,
          reference_id: requestId,
          summary: `${serviceType} on ${preferredDate} (${preferredSlot})`,
        }).catch(() => {});
      }

      setNotes('');
      setBookedMsg(`Service request ${requestId} booked and synced!`);
      Alert.alert(
        'Service Booked!',
        `Request ${requestId} is now live in the AquaPure Service Desk.`
      );
    } catch (err) {
      Alert.alert('Booking Error', err instanceof Error ? err.message : 'Failed to book service');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Purifier Service & AMC</Text>
        <Ionicons name="construct" size={20} color="#00B4D8" />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.secTitle, { color: theme.text }]}>Book Certified Technician</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {SERVICE_TYPES.map((t) => {
              const active = serviceType === t;
              return (
                <TouchableOpacity
                  key={t}
                  onPress={() => setServiceType(t)}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? '#0A2540' : theme.surface },
                  ]}
                >
                  <Text style={{ color: active ? '#00B4D8' : theme.text, fontSize: 12, fontWeight: '700' }}>
                    {t}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TextInput
            value={productName}
            onChangeText={setProductName}
            placeholder="Purifier Model Name *"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
          />
          <TextInput
            value={preferredDate}
            onChangeText={setPreferredDate}
            placeholder="Preferred Date (YYYY-MM-DD) *"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
          />

          <View style={styles.slotRow}>
            {SLOTS.map((slot) => {
              const active = preferredSlot === slot;
              return (
                <TouchableOpacity
                  key={slot}
                  onPress={() => setPreferredSlot(slot)}
                  style={[
                    styles.slotChip,
                    {
                      backgroundColor: active ? theme.aquaSoft : theme.bg,
                      borderColor: active ? '#00B4D8' : theme.border,
                    },
                  ]}
                >
                  <Text style={{ color: theme.text, fontSize: 11, fontWeight: '700' }}>{slot}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="Service Address *"
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
          />
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Issue description or TDS notes (Optional)"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
          />

          <TouchableOpacity onPress={handleBook} disabled={submitting} style={styles.submitBtn}>
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitTxt}>Book Service Visit</Text>
            )}
          </TouchableOpacity>
          {bookedMsg ? (
            <View style={{ backgroundColor: '#DCFCE7', padding: 10, borderRadius: 10 }}>
              <Text style={{ color: '#15803D', fontWeight: '700', fontSize: 12 }}>
                {bookedMsg}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={[styles.secTitle, { color: theme.text, marginTop: 6 }]}>
          Service Request History ({serviceRequests.length})
        </Text>

        {serviceRequests.map((req) => (
          <View
            key={req.id}
            style={[styles.histCard, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <View style={styles.histTop}>
              <Text style={{ fontWeight: '800', color: theme.text, fontSize: 13 }}>
                {req.requestId} • {req.serviceType}
              </Text>
              <View style={styles.statusTag}>
                <Text style={styles.statusTagTxt}>{req.status.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{req.productName}</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 11 }}>
              {req.preferredDate} • {req.preferredSlot}
              {req.technicianName ? ` • Tech: ${req.technicianName}` : ''}
            </Text>
          </View>
        ))}
      </ScrollView>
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
  scroll: { padding: 16, gap: 12, paddingBottom: 36 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  secTitle: { fontSize: 16, fontWeight: '800' },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  slotRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  submitBtn: {
    backgroundColor: '#0A2540',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitTxt: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  histCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 4 },
  histTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusTag: {
    backgroundColor: '#E0F7FA',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusTagTxt: { color: '#0F3D6E', fontSize: 10, fontWeight: '800' },
});
