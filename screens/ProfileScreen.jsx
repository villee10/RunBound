import { Text, View, StyleSheet, ScrollView, Pressable } from 'react-native';
import React, { useState, useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import BottomNav from './BottomNav';
import { getGameData } from '../src/storage';


export default function ProfileScreen({ navigation }) {
  const [data, setData] = useState({ totalXp: 0, ownedTerritoryIds: [], runs: [] });

  useFocusEffect(
    useCallback(() => {
      getGameData().then(setData);
    }, [])
  );

  const totalKm = data.runs.reduce((sum, r) => sum + r.distance, 0);

  return (
    <View style={s.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.header}>Din Profil</Text>

        {/* Sammanfattningskort */}
        <View style={s.statsRow}>
          <View style={s.card}>
            <Text style={s.cardValue}>{data.totalXp}</Text>
            <Text style={s.cardLabel}>TOTAL XP</Text>
          </View>
          <View style={s.card}>
            <Text style={s.cardValue}>{totalKm.toFixed(1)} km</Text>
            <Text style={s.cardLabel}>DISTANS</Text>
          </View>
          <View style={s.card}>
            <Text style={s.cardValue}>{data.ownedTerritoryIds.length}</Text>
            <Text style={s.cardLabel}>ZONER</Text>
          </View>
        </View>

        <Text style={s.sectionTitle}>Tidigare rundor ({data.runs.length})</Text>

        {data.runs.length === 0 ? (
          <Text style={s.emptyText}>Inga sparade rundor ännu. Ut och spring!</Text>
        ) : (
            data.runs.map((run) => (
                <Pressable
                  key={run.id}
                  style={s.runCard}
                  onPress={() =>
                    navigation.navigate('RunSummary', {
                      distance: run.distance || 0,
                      time: run.time || 0,
                      pace: run.pace || 0,
                      capturedTerritories: run.capturedTerritories || [],
                      earnedXp: run.earnedXp || 0,
                      capturedCount: run.capturedCount || 0,
                    })
                  }
                  
                >
                  <View>
                    <Text style={s.runDate}>{run.date}</Text>
                    <Text style={s.runDetails}>
                      {run.distance.toFixed(2)} km • {run.capturedCount} zoner tagna
                    </Text>
                  </View>
                  <Text style={s.runXp}>+{run.earnedXp} XP</Text>
                </Pressable>
              ))              
        )}
      </ScrollView>

      <BottomNav navigation={navigation} active="Profile" />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1F17' },
  content: { padding: 20, paddingTop: 60 },
  header: { color: 'white', fontSize: 28, fontWeight: '800', marginBottom: 20 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  card: {
    flex: 1,
    backgroundColor: '#132A1E',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cardValue: { color: '#00C853', fontSize: 18, fontWeight: '800' },
  cardLabel: { color: '#A7D7C5', fontSize: 11, fontWeight: '600', marginTop: 4 },
  sectionTitle: { color: 'white', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  emptyText: { color: '#A7D7C5', fontSize: 14 },
  runCard: {
    backgroundColor: '#132A1E',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  runDate: { color: 'white', fontSize: 15, fontWeight: '700' },
  runDetails: { color: '#A7D7C5', fontSize: 13, marginTop: 2 },
  runXp: { color: '#00C853', fontSize: 16, fontWeight: '700' },
});
