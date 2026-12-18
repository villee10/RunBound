import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useState, useEffect, useRef } from 'react';
import { Text, View, StyleSheet, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import MapView, { Polyline, Marker, Polygon } from 'react-native-maps';
import BottomNav from './BottomNav';
import { MOCK_ROUTE, getDistanceKm } from './mockRoute';
import { saveCompletedRun } from '../src/storage';

export default function StartScreen({ navigation }) {
  const [time, setTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [routeIndex, setRouteIndex] = useState(0);
  const [runCoords, setRunCoords] = useState([MOCK_ROUTE[0]]);
  const [distance, setDistance] = useState(0);
  const [savedTerritories, setSavedTerritories] = useState([]);

  const mapRef = useRef(null);

  // Ladda in tidigare tagna zoner från minnet när skärmen öppnas
  useEffect(() => {
    const loadSavedTerritories = async () => {
      try {
        const raw = await AsyncStorage.getItem('runbound_territories');
        if (raw) {
          setSavedTerritories(JSON.parse(raw));
        }
      } catch (e) {
        console.log('Kunde inte ladda zoner:', e);
      }
    };
    loadSavedTerritories();
  }, []);

  useEffect(() => {
    let interval = null;

    if (isRunning && !isPaused) {
      interval = setInterval(() => {
        setTime((prev) => prev + 1);

        setRouteIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % MOCK_ROUTE.length;
          const prevCoord = MOCK_ROUTE[prevIndex];
          const nextCoord = MOCK_ROUTE[nextIndex];

          setRunCoords((prevCoords) => [...prevCoords, nextCoord]);

          const segmentDist = getDistanceKm(prevCoord, nextCoord);
          setDistance((prevDist) => prevDist + segmentDist);

          if (mapRef.current) {
            mapRef.current.animateCamera(
              { center: nextCoord, zoom: 15 },
              { duration: 500 }
            );
          }

          return nextIndex;
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isRunning, isPaused]);

  const pace = distance > 0 ? time / 60 / distance : 0;

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const formatPace = (p) => {
    if (!p || !isFinite(p)) return '0:00';
    const min = Math.floor(p);
    const sec = Math.round((p - min) * 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  // Räknar ut ungefärlig area i m² från dina GPS-punkter
  const getPolygonAreaSqM = (coords) => {
    if (coords.length < 3) return 0;
    const radius = 6371000; // Jordens radie i meter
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

  const handleFinish = async () => {
    const capturedTerritories = [];
    const uniqueLoopCoords = runCoords.slice(0, MOCK_ROUTE.length);

    if (uniqueLoopCoords.length >= 3) {
      const areaSqM = Math.round(getPolygonAreaSqM(uniqueLoopCoords));
      // 1 XP per 100 m² målat område (minst 50 XP per runda)
      const areaPoints = Math.max(50, Math.round(areaSqM / 100));

      capturedTerritories.push({
        id: `poly_${Date.now()}`,
        name: `Nytt territorium`,
        points: areaPoints,
        coords: uniqueLoopCoords,
      });

      // Kontrollera om den nya rundan är en längre version av samma runda
      const existingIndex = savedTerritories.findIndex(
        (oldCoords) =>
          oldCoords.length > 0 &&
          uniqueLoopCoords.length > 0 &&
          oldCoords[0].latitude === uniqueLoopCoords[0].latitude &&
          oldCoords[0].longitude === uniqueLoopCoords[0].longitude
      );

      let updatedTerritories;
      if (existingIndex !== -1) {
        // Behåll den längsta av de två så det aldrig blir lager på lager
        updatedTerritories = [...savedTerritories];
        if (uniqueLoopCoords.length >= savedTerritories[existingIndex].length) {
          updatedTerritories[existingIndex] = uniqueLoopCoords;
        }
      } else {
        // Helt nytt område på ett annat ställe -> lägg till som vanligt
        updatedTerritories = [...savedTerritories, uniqueLoopCoords];
      }

      setSavedTerritories(updatedTerritories);
      await AsyncStorage.setItem(
        'runbound_territories',
        JSON.stringify(updatedTerritories)
      );
    }

    const summaryData = {
      distance,
      time,
      pace,
      capturedTerritories,
      steps: Math.round(distance * 1300),
      routeCoords: uniqueLoopCoords,
    };

    await saveCompletedRun(summaryData);

    setIsRunning(false);
    setIsPaused(false);
    setTime(0);
    setDistance(0);
    setRouteIndex(0);
    setRunCoords([MOCK_ROUTE[0]]);

    navigation.navigate('RunSummary', summaryData);
  };


  const currentLocation = MOCK_ROUTE[routeIndex];

  return (
    <View style={s.container}>
      <StatusBar style="dark" />

      <View style={s.mapContainer}>
        <MapView
          key={`map_${savedTerritories.length}`}
          ref={mapRef}
          style={s.map}
          initialRegion={{
            latitude: MOCK_ROUTE[0].latitude,
            longitude: MOCK_ROUTE[0].longitude,
            latitudeDelta: 0.015,
            longitudeDelta: 0.015,
          }}
        >
          {/* Dina redan tagna territorier */}
          {savedTerritories.map((coords, index) => (
            <Polygon
              key={`saved_${index}_${coords.length}`}
              coordinates={coords}
              fillColor="rgba(0, 200, 83, 0.35)"
              strokeColor="#00C853"
              strokeWidth={2}
              zIndex={1}
            />
          ))}

          {/* Fyller i området innanför din pågående löprutt */}
          {runCoords.length >= 3 && (
            <Polygon
              coordinates={runCoords.slice(0, MOCK_ROUTE.length)}
              fillColor="rgba(0, 200, 83, 0.30)"
              strokeColor="#00C853"
              strokeWidth={3}
              zIndex={2}
            />
          )}

          {/* Själva löplinjen */}
          <Polyline
            coordinates={runCoords}
            strokeColor="#00E676"
            strokeWidth={4}
            zIndex={3}
          />

          <Marker coordinate={currentLocation} title="Du" />
        </MapView>

        {isRunning && (
          <View style={s.territoryBadge}>
            <Text style={s.territoryBadgeText}>
              {distance.toFixed(2)} km
            </Text>
          </View>
        )}
      </View>

      <View style={s.controlsContainer}>
        <View style={s.statsRow}>
          <View style={s.card}>
            <Text style={s.cardLabel}>DISTANS</Text>
            <Text style={s.cardValue}>{distance.toFixed(2)} km</Text>
          </View>

          <View style={s.card}>
            <Text style={s.cardLabel}>TID</Text>
            <Text style={s.cardValue}>{formatTime(time)}</Text>
          </View>

          <View style={s.card}>
            <Text style={s.cardLabel}>TEMPO</Text>
            <Text style={s.cardValue}>{formatPace(pace)}</Text>
          </View>
        </View>

        {!isRunning ? (
          <Pressable style={s.btn} onPress={() => setIsRunning(true)}>
            <Text style={s.btnText}>Starta runda</Text>
          </Pressable>
        ) : (
          <View style={s.row}>
            <Pressable
              style={[s.btn, s.pauseBtn]}
              onPress={() => setIsPaused(!isPaused)}
            >
              <Text style={s.btnText}>{isPaused ? 'Fortsätt' : 'Pausa'}</Text>
            </Pressable>

            <Pressable style={[s.btn, s.stopBtn]} onPress={handleFinish}>
              <Text style={s.btnText}>Avsluta</Text>
            </Pressable>
          </View>
        )}
      </View>

      <BottomNav navigation={navigation} active="Start" />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1F17' },
  mapContainer: { flex: 1 },
  map: { width: '100%', height: '100%' },
  territoryBadge: {
    position: 'absolute',
    top: 55,
    alignSelf: 'center',
    backgroundColor: 'rgba(13, 31, 23, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#00C853',
  },
  territoryBadgeText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 13,
  },
  controlsContainer: {
    padding: 16,
    backgroundColor: '#0D1F17',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  card: {
    flex: 1,
    backgroundColor: '#132A1E',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cardLabel: { color: '#A7D7C5', fontSize: 11, fontWeight: '600' },
  cardValue: { color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 },
  btn: {
    backgroundColor: '#00C853',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnText: { color: 'white', fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 10 },
  pauseBtn: { flex: 1, backgroundColor: '#FFA000' },
  stopBtn: { flex: 1, backgroundColor: '#D32F2F' },
});
