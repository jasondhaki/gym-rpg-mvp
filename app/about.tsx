import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';

import { LICENSE_PARAGRAPHS } from '../src/data/license';

const open = (url: string) => Linking.openURL(url).catch(() => {});

const LinkRow = ({ label, url }: { label: string; url: string }) => (
  <TouchableOpacity style={styles.linkRow} onPress={() => open(url)} accessibilityRole="link">
    <Text style={styles.linkText}>{label}</Text>
    <Ionicons name="open-outline" size={18} color="#10b981" />
  </TouchableOpacity>
);

export default function AboutScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>ABOUT</Text>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Ionicons name="close" size={28} color="white" />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.appName}>Gym Levelling</Text>
          <Text style={styles.body}>Version {Constants.expoConfig?.version}</Text>
          <Text style={styles.body}>Developed by Jason Dhaki</Text>
          <LinkRow label="View the source code" url="https://github.com/jasondhaki/gym-rpg-mvp" />
        </View>

        <Text style={styles.section}>LICENCE</Text>
        <View style={styles.card}>
          {LICENSE_PARAGRAPHS.map((paragraph) => <Text key={paragraph} style={styles.legal}>{paragraph}</Text>)}
        </View>

        <Text style={styles.section}>FONTS</Text>
        <View style={styles.card}>
          <Text style={styles.legal}>Black Ops One: Copyright 2022 The Black-Ops Project Authors.</Text>
          <Text style={styles.legal}>Space Mono: Copyright 2016 The Space Mono Project Authors.</Text>
          <Text style={styles.legal}>Both are used under the SIL Open Font License, Version 1.1.</Text>
          <LinkRow label="Read the font licence" url="https://openfontlicense.org" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090b' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12 },
  title: { color: 'white', fontSize: 28, fontFamily: 'CyberpunkFont', letterSpacing: 1 },
  closeButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#18181b', alignItems: 'center', justifyContent: 'center' },
  content: { padding: 20, paddingBottom: 40 },
  section: { color: '#a1a1aa', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, fontFamily: 'monospace', marginTop: 24, marginBottom: 12 },
  card: { backgroundColor: '#18181b', borderRadius: 16, padding: 20, gap: 10, borderWidth: 1, borderColor: '#27272a' },
  appName: { color: '#10b981', fontSize: 22, fontFamily: 'CyberpunkFont' },
  body: { color: '#d4d4d8', fontSize: 14 },
  legal: { color: '#a1a1aa', fontSize: 13, lineHeight: 20 },
  linkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, minHeight: 44 },
  linkText: { color: '#10b981', fontSize: 14, fontWeight: 'bold' },
});
