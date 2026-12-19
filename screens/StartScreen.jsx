import React, { useState, useEffect, useRef } from 'react';
import { Text, View, StyleSheet, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import MapView, { Polyline, Marker, Polygon } from 'react-native-maps';
import BottomNav from './BottomNav';
import { MOCK_ROUTE, getDistanceKm } from './mockRoute';
import { saveCompletedRun } from '../src/storage';
import {
  fetchAllTerritories,
  claimTerritoryWithCarving,
} from '../src/territories';

const USERS = {
  ville: { id: 'ville', name: 'Ville' },
  lisa: { id: 'lisa', name: 'Lisa' },
};

export default function StartScreen({ navigation }) {
  const [time, setTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Tillfällig test-växlare så du kan testa både Ville och Lisa
  const [currentUser, setCurrentUser] = useState(USERS.ville);

  const [routeIndex, setRouteIndex] = useState(0);
  const [runCoords, setRunCoords] = useState([MOCK_ROUTE[0]]);
  const [distance, setDistance] = useState(0);
  const [territories, setTerritories] = useState([]);

  const mapRef = useRef(null);

  // Ladda in ALLA territorier från Firebase när skärmen öppnas
  useEffect(() => {
    const loadFromCloud = async () => {
      const cloudTerritories = await fetchAllTerritories();
      setTerritories(cloudTerritories);
    };
    loadFromCloud();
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

  const getPolygonAreaSqM = (coords) => {
    if (coords.length < 3) return 0;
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

  const handleFinish = async () => {
    if (isSaving) return;
    setIsSaving(true);

    const capturedTerritories = [];
    const uniqueLoopCoords = runCoords.slice(0, MOCK_ROUTE.length);

    if (uniqueLoopCoords.length >= 3) {
      const areaSqM = Math.round(getPolygonAreaSqM(uniqueLoopCoords));
      const areaPoints = Math.max(50, Math.round(areaSqM / 100));

      capturedTerritories.push({
        id: `poly_${Date.now()}`,
        name: `Zon av ${currentUser.name}`,
        points: areaPoints,
        coords: uniqueLoopCoords,
      });

      // Spara i Firebase + klipp bort överlappande bitar från befintliga zoner!
      try {
        const updatedFromCloud = await claimTerritoryWithCarving({
          ownerId: currentUser.id,
          ownerName: currentUser.name,
          name: `Zon av ${currentUser.name}`,
          coords: uniqueLoopCoords,
          points: areaPoints,
        });
        setTerritories(updatedFromCloud);
      } catch (e) {
        console.error('Kunde inte spara till Firebase:', e);
      }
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
    setIsSaving(false);
    setTime(0);
    setDistance(0);
    setRouteIndex(0);
    setRunCoords([MOCK_ROUTE[0]]);

    navigation.navigate('RunSummary', summaryData);
  };

  const toggleUser = () => {
    setCurrentUser((prev) =>
      prev.id === 'ville' ? USERS.lisa : USERS.ville
    );
  };

  const currentLocation = MOCK_ROUTE[routeIndex];
  const isMineColor = currentUser.id === 'ville' ? '#00E676' : '#FF5252';
  const isMineFill =
    currentUser.id === 'ville'
      ? 'rgba(0, 200, 83, 0.30)'
      : 'rgba(255, 82, 82, 0.30)';

  return (
    <View style={s.container}>
      <StatusBar style="dark" />

      <View style={s.mapContainer}>
        <MapView
          key={`map_${territories.length}_${currentUser.id}`}
          ref={mapRef}
          style={s.map}
          initialRegion={{
            latitude: MOCK_ROUTE[0].latitude,
            longitude: MOCK_ROUTE[0].longitude,
            latitudeDelta: 0.015,
            longitudeDelta: 0.015,
          }}
        >
          {/* Alla territorier från Firebase (grön = dina, röd = andras) */}
          {territories.map((t) => {
            if (!t.coords || t.coords.length < 3) return null;
            const isMine = t.ownerId === currentUser.id;
            return (
              <Polygon
                key={t.id}
                coordinates={t.coords}
                fillColor={
                  isMine
                    ? 'rgba(0, 200, 83, 0.35)'
                    : 'rgba(255, 82, 82, 0.35)'
                }
                strokeColor={isMine ? '#00C853' : '#FF5252'}
                strokeWidth={2}
                zIndex={1}
              />
            );
          })}

          {/* Pågående löprutt */}
          {runCoords.length >= 3 && (
            <Polygon
              coordinates={runCoords.slice(0, MOCK_ROUTE.length)}
              fillColor={isMineFill}
              strokeColor={isMineColor}
              strokeWidth={3}
              zIndex={2}
            />
          )}

          <Polyline
            coordinates={runCoords}
            strokeColor={isMineColor}
            strokeWidth={4}
            zIndex={3}
          />

          <Marker coordinate={currentLocation} title={currentUser.name} />
        </MapView>

        {/* Test-knapp för att byta mellan Ville och Lisa */}
        <Pressable style={s.userBadge} onPress={toggleUser}>
          <Text style={s.userBadgeText}>
            Spelar som: {currentUser.name} 🔄
          </Text>
        </Pressable>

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

            <Pressable
              style={[s.btn, s.stopBtn, isSaving && { opacity: 0.6 }]}
              onPress={handleFinish}
              disabled={isSaving}
            >
              <Text style={s.btnText}>
                {isSaving ? 'Sparar...' : 'Avsluta'}
              </Text>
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
  userBadge: {
    position: 'absolute',
    top: 55,
    right: 16,
    backgroundColor: 'rgba(13, 31, 23, 0.92)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#00C853',
  },
  userBadgeText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 12,
  },
  territoryBadge: {
    position: 'absolute',
    top: 55,
    left: 16,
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
