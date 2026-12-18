// screens/HomeScreen.jsx
import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, ImageBackground } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import BottomNav from './BottomNav';
import { getGameData } from '../src/storage';
import { TERRITORIES } from './mockRoute';

export default function HomeScreen() {
  const navigation = useNavigation();
  const [gameData, setGameData] = useState({ totalXp: 0, ownedTerritoryIds: [] });

  useFocusEffect(
    useCallback(() => {
      getGameData().then(setGameData);
    }, [])
  );

  return (
    <ImageBackground
      source={require('../assets/images/running_dark.png')}
      style={s.container}
      resizeMode="cover"
    >
      <View style={s.hero}>
        <Text style={s.kicker}>Run</Text>
        <Text style={s.kicker}>Compete</Text>
        <Text style={s.kicker}>Win</Text>

        <Text style={s.blurb}>
          Run to take control of territories. Defend your zones. Challenge friends.
        </Text>

        <Pressable style={s.cta} onPress={() => navigation.navigate('Start')}>
          <Text style={s.ctaIcon}>▶</Text>
          <Text style={s.ctaText}>Start Running</Text>
        </Pressable>

        <View style={s.metrics}>
          <View style={s.metricBox}>
            <Text style={s.metricValue}>
              {gameData.ownedTerritoryIds.length} / {TERRITORIES.length}
            </Text>
            <Text style={s.metricLabel}>Dina territorier</Text>
          </View>
          <View style={s.metricBox}>
            <Text style={[s.metricValue, { color: '#47a6ff' }]}>
              {gameData.totalXp} XP
            </Text>
            <Text style={s.metricLabel}>Total poäng</Text>
          </View>
        </View>
      </View>

      <BottomNav active="Home" navigation={navigation} />
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#071a16', paddingHorizontal: 20, paddingTop: 40, paddingBottom: 14 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontSize: 32, fontWeight: '800', color: '#e7fff5', lineHeight: 36 },
  blurb: { color: '#9adfbe', textAlign: 'center', marginTop: 16, marginBottom: 24, paddingHorizontal: 8 },
  cta: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#12c26b', paddingVertical: 14, paddingHorizontal: 20, borderRadius: 16,
    shadowColor: '#12c26b', shadowOpacity: 0.4, shadowRadius: 12, elevation: 4,
  },
  ctaIcon: { color: '#00331c', fontWeight: '900' },
  ctaText: { color: '#00331c', fontWeight: '900', fontSize: 16 },
  metrics: { flexDirection: 'row', gap: 16, marginTop: 24 },
  metricBox: { backgroundColor: '#0d2b25', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, minWidth: 140 },
  metricValue: { color: '#ffd35a', fontWeight: '900', fontSize: 18, textAlign: 'center' },
  metricLabel: { color: '#bfeedd', fontSize: 12, textAlign: 'center', marginTop: 4 },
});
