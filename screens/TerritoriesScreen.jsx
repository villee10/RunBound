import React, { useState, useCallback, useRef } from 'react';
import { Text, View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import MapView, { Polygon } from 'react-native-maps';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNav from './BottomNav';
import { MOCK_ROUTE } from './mockRoute';

// Räknar ut ungefärlig area i m² från dina GPS-punkter
const getPolygonAreaSqM = (coords) => {
  if (!coords || coords.length < 3) return 0;
  const radius = 6371000;
  let area = 0;

  for (let i = 0; i < coords.length; i++) {
    const p1 = coords[i];
    const p2 = coords[(i + 1) % coords.length];

    const x1 = (p1.longitude * Math.PI) / 180;
    const y1 = (p1.latitude * Math.PI) / 180;
    const x2 = (p2.longitude * Math.PI) / 180;
    const y2 = (p2.latitude * Math.PI) / 180;

    area += (x2 - x1) * (2 + Math.sin(y1) + Math.sin(y2));
  }

  return Math.abs((area * radius * radius) / 2);
};

const formatArea = (sqM) => {
  return `${(sqM / 1000000).toFixed(2)} km²`;
};


export default function TerritoriesScreen({ navigation }) {
  const [territories, setTerritories] = useState([]);
  const mapRef = useRef(null);

  // Ladda dina riktiga sparade zoner varje gång du öppnar fliken
  useFocusEffect(
    useCallback(() => {
      const loadTerritories = async () => {
        try {
          const raw = await AsyncStorage.getItem('runbound_territories');
          if (raw) {
            const parsed = JSON.parse(raw);
            setTerritories(Array.isArray(parsed) ? parsed : []);
          } else {
            setTerritories([]);
          }
        } catch (e) {
          console.log('Kunde inte ladda territorier:', e);
        }
      };

      loadTerritories();
    }, [])
  );

  // Summera total yta och total XP
  const enriched = territories.map((coords, index) => {
    const areaSqM = Math.round(getPolygonAreaSqM(coords));
    const points = Math.max(50, Math.round(areaSqM / 100));
    return {
      id: `zone_${index}`,
      name: `Zon #${index + 1}`,
      coords,
      areaSqM,
      points,
    };
  });

  const totalAreaSqM = enriched.reduce((sum, t) => sum + t.areaSqM, 0);
  const totalXp = enriched.reduce((sum, t) => sum + t.points, 0);

  // Zooma in på en zon när man trycker på den i listan
  const focusTerritory = (coords) => {
    if (!mapRef.current || !coords || coords.length === 0) return;
    const mid = coords[Math.floor(coords.length / 2)];
    mapRef.current.animateToRegion(
      {
        latitude: mid.latitude,
        longitude: mid.longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      },
      450
    );
  };

  return (
    <View style={s.container}>
      <StatusBar style="dark" />

      <View style={s.mapContainer}>
        <MapView
          key={`terr_map_${enriched.length}`}
          ref={mapRef}
          style={s.map}
          initialRegion={{
            latitude: MOCK_ROUTE[0].latitude,
            longitude: MOCK_ROUTE[0].longitude,
            latitudeDelta: 0.015,
            longitudeDelta: 0.015,
          }}
        >
          {enriched.map((t) => (
            <Polygon
              key={`${t.id}_${t.coords.length}`}
              coordinates={t.coords}
              fillColor="rgba(0, 200, 83, 0.35)"
              strokeColor="#00C853"
              strokeWidth={2}
            />
          ))}
        </MapView>
      </View>

      <View style={s.listContainer}>
        <Text style={s.title}>Dina territorier ({enriched.length})</Text>

        {/* Sammanfattningskort för total yta & XP */}
        <View style={s.summaryRow}>
          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>TOTAL YTA</Text>
            <Text style={s.summaryValue}>{formatArea(totalAreaSqM)}</Text>
          </View>
          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>ZON-XP</Text>
            <Text style={[s.summaryValue, { color: '#00E676' }]}>
              +{totalXp} XP
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={s.scrollContent}>
          {enriched.length === 0 ? (
            <View style={s.emptyCard}>
              <Text style={s.emptyTitle}>Inga territorier än</Text>
              <Text style={s.emptyText}>
                Spring en runda på Start-fliken för att måla ditt första område på kartan!
              </Text>
            </View>
          ) : (
            enriched.map((t) => (
              <Pressable
                key={t.id}
                style={s.item}
                onPress={() => focusTerritory(t.coords)}
              >
                <View>
                  <Text style={s.itemName}>🟢 {t.name}</Text>
                  <Text style={s.itemSub}>
                    Ägs av dig • {formatArea(t.areaSqM)}
                  </Text>
                </View>
                <Text style={s.points}>+{t.points} XP</Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      </View>

      <BottomNav navigation={navigation} active="Territories" />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1F17' },
  mapContainer: { height: '48%' },
  map: { width: '100%', height: '100%' },
  listContainer: {
    flex: 1,
    padding: 16,
    backgroundColor: '#0D1F17',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -20,
  },
  title: { color: 'white', fontSize: 18, fontWeight: '700', marginBottom: 10 },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#132A1E',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E3D2F',
  },
  summaryLabel: { color: '#A7D7C5', fontSize: 10, fontWeight: '700' },
  summaryValue: {
    color: 'white',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  scrollContent: { paddingBottom: 16 },
  item: {
    backgroundColor: '#132A1E',
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemName: { color: 'white', fontSize: 15, fontWeight: '700' },
  itemSub: { color: '#A7D7C5', fontSize: 12, marginTop: 2 },
  points: { color: '#00E676', fontWeight: '800', fontSize: 14 },
  emptyCard: {
    backgroundColor: '#132A1E',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyTitle: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptyText: { color: '#A7D7C5', fontSize: 13, textAlign: 'center' },
});
