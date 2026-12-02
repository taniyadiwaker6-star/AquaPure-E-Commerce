import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import type { CustomerAddress } from '../types';

const WebView =
  Platform.OS !== 'web' ? require('react-native-webview').WebView : null;

interface OSMAddressPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectAddress: (address: CustomerAddress) => void;
}

/**
 * Free OpenStreetMap + Leaflet Pin Picker + Nominatim Geocoding (Zero Google Maps billing).
 */
export function OSMAddressPickerModal({
  visible,
  onClose,
  onSelectAddress,
}: OSMAddressPickerModalProps) {
  const { theme } = useApp();
  const [label, setLabel] = useState('Home');
  const [searchQuery, setSearchQuery] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [stateName, setStateName] = useState('Karnataka');
  const [pincode, setPincode] = useState('560038');
  const [coords, setCoords] = useState({ lat: 12.9716, lng: 77.5946 });
  const [geocoding, setGeocoding] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    const handler = (event: MessageEvent) => {
      try {
        const pos = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (pos && typeof pos.lat === 'number' && typeof pos.lng === 'number') {
          setCoords(pos);
          reverseGeocode(pos.lat, pos.lng);
        }
      } catch {
        // Ignore unrelated window messages
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [visible]);

  const reverseGeocode = async (lat: number, lng: number) => {
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
        { headers: { 'User-Agent': 'AquaPureMobileApp/1.0' } }
      );
      const data = await res.json();
      if (data?.display_name) {
        setFullAddress(data.display_name);
        setCity(
          data.address?.city ||
            data.address?.town ||
            data.address?.suburb ||
            'Bengaluru'
        );
        setStateName(data.address?.state || 'Karnataka');
        setPincode(data.address?.postcode || '560001');
      }
    } catch {
      // Allow manual typing if offline
    } finally {
      setGeocoding(false);
    }
  };

  const forwardSearch = async () => {
    if (!searchQuery.trim()) return;
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery.trim()
        )}&limit=1`,
        { headers: { 'User-Agent': 'AquaPureMobileApp/1.0' } }
      );
      const arr = await res.json();
      if (arr?.[0]) {
        const lat = parseFloat(arr[0].lat);
        const lng = parseFloat(arr[0].lon);
        setCoords({ lat, lng });
        setFullAddress(arr[0].display_name || searchQuery);
      }
    } catch {
      // Ignore network hiccup
    } finally {
      setGeocoding(false);
    }
  };

  const leafletHtml = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }</style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map').setView([${coords.lat}, ${coords.lng}], 14);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    var marker = L.marker([${coords.lat}, ${coords.lng}], { draggable: true }).addTo(map);
    function sendPos(latlng) {
      var str = JSON.stringify({ lat: latlng.lat, lng: latlng.lng });
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(str);
      } else if (window.parent) {
        window.parent.postMessage(str, '*');
      }
    }
    marker.on('dragend', function(e) { sendPos(e.target.getLatLng()); });
    map.on('click', function(e) { marker.setLatLng(e.latlng); sendPos(e.latlng); });
  </script>
</body>
</html>`;

  const handleSave = () => {
    if (!fullAddress.trim()) return;
    onSelectAddress({
      id: `addr-${Date.now()}`,
      label: label.trim() || 'Home',
      fullAddress: fullAddress.trim(),
      city: city.trim() || 'Bengaluru',
      state: stateName.trim() || 'Karnataka',
      pincode: pincode.trim() || '560001',
      lat: coords.lat,
      lng: coords.lng,
      isDefault: true,
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={[styles.header, { borderBottomColor: theme.border, backgroundColor: theme.card }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Select Delivery Location (OSM)
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={theme.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.searchRow}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search area, street, or city..."
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.searchInput,
              { backgroundColor: theme.card, color: theme.text, borderColor: theme.border },
            ]}
          />
          <TouchableOpacity
            onPress={forwardSearch}
            style={[styles.findBtn, { backgroundColor: theme.navy }]}
          >
            <Text style={styles.findBtnText}>Locate</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.mapBox}>
          {Platform.OS === 'web' ? (
            <iframe
              title="OpenStreetMap Address Picker"
              srcDoc={leafletHtml}
              style={{ border: 0, width: '100%', height: '100%' }}
            />
          ) : (
            <WebView
              originWhitelist={['*']}
              source={{ html: leafletHtml }}
              onMessage={(event: { nativeEvent: { data: string } }) => {
                try {
                  const pos = JSON.parse(event.nativeEvent.data);
                  setCoords(pos);
                  reverseGeocode(pos.lat, pos.lng);
                } catch {
                  // Ignore
                }
              }}
            />
          )}
          {geocoding && (
            <View style={styles.loaderOverlay}>
              <ActivityIndicator color="#00B4D8" />
            </View>
          )}
        </View>

        <View style={[styles.form, { backgroundColor: theme.card }]}>
          <View style={styles.labelPills}>
            {['Home', 'Office', 'Other'].map((l) => (
              <TouchableOpacity
                key={l}
                onPress={() => setLabel(l)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: label === l ? theme.aqua : theme.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    color: label === l ? '#0A2540' : theme.text,
                    fontWeight: '700',
                    fontSize: 12,
                  }}
                >
                  {l}
                </Text>
              </TouchableOpacity>
            ))}
            <Text style={{ fontSize: 11, color: theme.textSecondary, marginLeft: 'auto' }}>
              {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
            </Text>
          </View>

          <TextInput
            value={fullAddress}
            onChangeText={setFullAddress}
            placeholder="Tap map above or enter full street address & house no."
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[
              styles.input,
              { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border },
            ]}
          />

          <View style={styles.row2}>
            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="City"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.inputHalf,
                { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border },
              ]}
            />
            <TextInput
              value={pincode}
              onChangeText={setPincode}
              placeholder="Pincode"
              keyboardType="numeric"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.inputHalf,
                { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border },
              ]}
            />
          </View>

          <TouchableOpacity
            onPress={handleSave}
            disabled={!fullAddress.trim()}
            style={[
              styles.saveBtn,
              { backgroundColor: fullAddress.trim() ? '#0A2540' : '#94A3B8' },
            ]}
          >
            <Text style={styles.saveBtnText}>Confirm Location & Save Address</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  closeBtn: { padding: 4 },
  searchRow: { flexDirection: 'row', padding: 12, gap: 8 },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  findBtn: {
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  findBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  mapBox: { flex: 1, position: 'relative' },
  loaderOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(10,37,64,0.85)',
    padding: 8,
    borderRadius: 20,
  },
  form: { padding: 16, gap: 10, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  labelPills: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    minHeight: 54,
  },
  row2: { flexDirection: 'row', gap: 10 },
  inputHalf: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  saveBtn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  saveBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
