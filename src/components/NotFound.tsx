import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

export default function NotFound({ label }: { label: string }) {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{label}</Text>
      <TouchableOpacity style={styles.button} onPress={() => router.replace('/(tabs)')} accessibilityRole="button">
        <Text style={styles.buttonText}>RETURN TO HUB</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090b', alignItems: 'center', justifyContent: 'center', padding: 30 },
  title: { color: 'white', fontSize: 20, fontFamily: 'CyberpunkFont', marginBottom: 24, textAlign: 'center' },
  button: { paddingHorizontal: 30, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: '#10b981' },
  buttonText: { color: '#10b981', fontWeight: 'bold', letterSpacing: 2 },
});
