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
import { useApp } from '../context/AppContext';

export function NotificationsScreen() {
  const { theme, notifications, markNotificationRead } = useApp();
  const navigation = useNavigation();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <TouchableOpacity
          testID="notif-back-btn"
          onPress={() => navigation.goBack()}
          style={{ padding: 4 }}
        >
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Notifications</Text>
        <View style={{ width: 28 }} />
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => !item.read && markNotificationRead(item.id)}
            style={[
              styles.card,
              {
                backgroundColor: item.read ? theme.card : theme.aquaSoft,
                borderColor: item.read ? theme.border : '#00B4D8',
              },
            ]}
          >
            <View style={styles.row}>
              <Ionicons
                name={
                  item.type === 'service_update'
                    ? 'construct'
                    : item.type === 'order_update'
                    ? 'cube'
                    : 'notifications'
                }
                size={20}
                color="#00B4D8"
              />
              <Text style={[styles.notifTitle, { color: theme.text }]}>{item.title}</Text>
              {!item.read && <View style={styles.dot} />}
            </View>
            <Text style={{ color: theme.textSecondary, fontSize: 13 }}>{item.body}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={48} color={theme.textSecondary} />
            <Text style={{ color: theme.text, fontWeight: '700' }}>
              No notifications yet
            </Text>
          </View>
        }
      />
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
  title: { fontSize: 17, fontWeight: '800' },
  list: { padding: 16, gap: 10, flexGrow: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notifTitle: { fontSize: 14, fontWeight: '800', flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#00B4D8' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 90, gap: 10 },
});
