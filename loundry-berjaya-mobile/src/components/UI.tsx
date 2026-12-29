import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const C = {
  navy: '#173B63', blue: '#2878C8', blueLight: '#EAF3FC', bg: '#F5F8FC', white: '#FFFFFF',
  text: '#203247', muted: '#7C8A99', line: '#E7EDF3', green: '#16865B', orange: '#C77B19', red: '#C94C4C'
};

export function PrimaryButton({ title, onPress, style }: { title: string; onPress: () => void; style?: ViewStyle }) {
  return <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={[styles.primary, style]}><Text style={styles.primaryText}>{title}</Text></TouchableOpacity>;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <View style={styles.sectionRow}><Text style={styles.sectionTitle}>{title}</Text>{action ? <Text onPress={onAction} style={styles.action}>{action}</Text> : null}</View>;
}

export function StatusPill({ status }: { status: string }) {
  const done = status.toLowerCase() === 'selesai';
  const active = status.toLowerCase() === 'diproses';
  const color = done ? C.green : active ? C.blue : C.orange;
  return <View style={[styles.pill, { backgroundColor: done ? '#E6F6EF' : active ? '#EAF3FC' : '#FFF4E5' }]}><View style={[styles.dot, { backgroundColor: color }]} /><Text style={{ color, fontSize: 11, fontWeight: '700' }}>{status}</Text></View>;
}

export function IconBox({ name, color = C.blue, background = C.blueLight, size = 23 }: { name: keyof typeof Ionicons.glyphMap; color?: string; background?: string; size?: number }) {
  return <View style={[styles.iconBox, { backgroundColor: background }]}><Ionicons name={name} size={size} color={color} /></View>;
}

const styles = StyleSheet.create({
  primary: { backgroundColor: C.blue, borderRadius: 13, minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  primaryText: { color: C.white, fontSize: 15, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13, marginTop: 8 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: C.text }, action: { fontSize: 12, fontWeight: '700', color: C.blue },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 10, alignSelf: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  iconBox: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }
});
