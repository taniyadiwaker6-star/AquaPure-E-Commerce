import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    icon: 'water' as const,
    title: 'Pure Water, Engineered for Every Home',
    subtitle:
      'Shop 56+ RO, UV, UF purifiers, smart dispensers, high-recovery membranes, and genuine spare parts.',
    accent: '#00B4D8',
  },
  {
    id: '2',
    icon: 'shield-checkmark' as const,
    title: 'Live Order & Technician Tracking',
    subtitle:
      'Checkout securely with Razorpay Test Mode, pick your exact OpenStreetMap pin, and track real-time status updates.',
    accent: '#38BDF8',
  },
  {
    id: '3',
    icon: 'business' as const,
    title: 'Dedicated B2B Dealer Wholesale Portal',
    subtitle:
      'Registered dealers unlock wholesale pricing, bulk order quantities, and instant order synchronization.',
    accent: '#10B981',
  },
];

export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const { completeOnboarding } = useApp();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  const handleContinue = async () => {
    await completeOnboarding();
    onDone();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.brandBadge}>
          <Ionicons name="water" size={18} color="#00B4D8" />
          <Text style={styles.brandName}>AquaPure</Text>
        </View>
        <TouchableOpacity onPress={handleContinue}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          setIndex(i);
        }}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={[styles.iconCircle, { borderColor: item.accent }]}>
              <Ionicons name={item.icon} size={64} color={item.accent} />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.subtitle}>{item.subtitle}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View
              key={s.id}
              style={[
                styles.dot,
                {
                  width: i === index ? 24 : 8,
                  backgroundColor: i === index ? '#00B4D8' : 'rgba(255,255,255,0.25)',
                },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={() => {
            if (index < SLIDES.length - 1) {
              listRef.current?.scrollToIndex({ index: index + 1, animated: true });
              setIndex(index + 1);
            } else {
              handleContinue();
            }
          }}
        >
          <Text style={styles.ctaText}>
            {index === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#0A2540" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A2540' },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 16,
  },
  brandBadge: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandName: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  skipText: { color: '#94A3B8', fontSize: 14, fontWeight: '700' },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(0, 180, 216, 0.12)',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 34,
  },
  subtitle: {
    color: '#CBD5E1',
    fontSize: 15,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 22,
  },
  footer: { paddingHorizontal: 24, paddingBottom: 34, gap: 22 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { height: 8, borderRadius: 4 },
  ctaBtn: {
    backgroundColor: '#00B4D8',
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { color: '#0A2540', fontSize: 16, fontWeight: '800' },
});
