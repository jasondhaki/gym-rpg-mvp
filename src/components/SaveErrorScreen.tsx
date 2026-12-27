import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SaveErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.container}>
      <Ionicons name="warning" size={48} color="#fbbf24" />
      <Text style={styles.title}>SAVE FILE UNAVAILABLE</Text>
      <Text style={styles.body}>Your progress could not be read. Nothing has been changed or deleted.</Text>
      <TouchableOpacity style={styles.button} onPress={onRetry} accessibilityRole="button">
        <Text style={styles.buttonText}>TRY AGAIN</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090b', alignItems: 'center', justifyContent: 'center', padding: 30 },
  title: { color: 'white', fontSize: 20, fontFamily: 'CyberpunkFont', marginTop: 16, textAlign: 'center' },
  body: { color: '#a1a1aa', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 8, marginBottom: 24 },
  button: { paddingHorizontal: 30, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: '#10b981' },
  buttonText: { color: '#10b981', fontWeight: 'bold', letterSpacing: 2 },
});
