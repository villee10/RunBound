import React, { useState } from 'react';
import { Text, View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import MapView, { Polyline, Polygon } from 'react-native-maps';

export default function RunSummaryScreen({ route, navigation }) {
    const {
        distance = 0,
        time = 0,
        pace = 0,
        capturedTerritories = [],
        earnedXp,
        capturedCount,
        steps,
        splits = [],
        routeCoords = [],
      } = route.params || {};
    
      const totalXp =
        capturedTerritories.length > 0
          ? capturedTerritories.reduce((sum, t) => sum + (t.points || 0), 0)
          : earnedXp || 0;
    
      const zonesCount =
        capturedTerritories.length > 0
          ? capturedTerritories.length
          : capturedCount || 0;
    

  // Smarta beräkningar / fallbacks om rundan är från testläget eller äldre historik
  const estimatedSteps = steps || Math.round(distance * 1300);
  const cadence = time > 0 ? Math.round((estimatedSteps / time) * 60) : 0;
  const calories = Math.round(distance * 65);
  const [showSplits, setShowSplits] = useState(false);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const formatPace = (p) => {
    if (!p || !isFinite(p)) return '0:00';
    const min = Math.floor(p);
    const sec = Math.round((p - min) * 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  // Delar automatiskt upp t.ex. 1.77 km i "Km 1" och "0.77 km" om riktiga splits saknas
  const generateFallbackSplits = () => {
    if (distance <= 0) return [];
    const list = [];
    const fullKms = Math.floor(distance);
    const remainder = distance - fullKms;

    for (let i = 1; i <= fullKms; i++) {
      list.push({
        label: `Km ${i}`,
        pace,
        timeSec: pace * 60,
      });
    }

    if (remainder > 0.01) {
      list.push({
        label: `${remainder.toFixed(2)} km`,
        pace,
        timeSec: pace * 60 * remainder,
        partial: true,
      });
    }

    return list;
  };

  const displaySplits = splits.length > 0 ? splits : generateFallbackSplits();

  // För att räkna ut längden på staplarna i Splits-diagrammet
  const maxPace = Math.max(...displaySplits.map((sp) => sp.pace || 0), 1);
  const fastestPace = Math.min(...displaySplits.map((sp) => sp.pace || 999));

  // Hämta koordinater för mini-kartan (antingen från routeCoords eller från första territoriet)
    // Hämta koordinater för mini-kartan
    const mapCoords =
    routeCoords && routeCoords.length >= 2
      ? routeCoords
      : capturedTerritories[0]?.coords || [];

  const initialRegion =
    mapCoords.length > 0
      ? {
          latitude: mapCoords[Math.floor(mapCoords.length / 2)].latitude,
          longitude: mapCoords[Math.floor(mapCoords.length / 2)].longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        }
      : null;


  return (
    <View style={s.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.eyebrow}>RUNDA AVSLUTAD</Text>
        <Text style={s.title}>Snyggt jobbat!</Text>

        {/* Mini-karta om rutt finns sparad */}
                {/* Mini-karta om rutt finns sparad */}
                {initialRegion && (
          <View style={s.mapCard}>
            <MapView
              key={`summary_map_${mapCoords.length}`}
              style={s.map}
              initialRegion={initialRegion}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
            >
              {mapCoords.length >= 3 && (
                <Polygon
                  coordinates={mapCoords}
                  fillColor="rgba(0, 200, 83, 0.30)"
                  strokeColor="#00C853"
                  strokeWidth={2}
                />
              )}
              <Polyline
                coordinates={mapCoords}
                strokeColor="#00E676"
                strokeWidth={3}
              />
            </MapView>
          </View>
        )}


        {/* XP-kort */}
        <View style={s.xpCard}>
          <Text style={s.xpLabel}>INTJÄNADE POÄNG</Text>
          <Text style={s.xpValue}>+{totalXp} XP</Text>
        </View>

        {/* Huvudstats */}
        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={s.statLabel}>DISTANS</Text>
            <Text style={s.statValue}>{distance.toFixed(2)} km</Text>
          </View>
          <View style={s.statBox}>
            <Text style={s.statLabel}>TID</Text>
            <Text style={s.statValue}>{formatTime(time)}</Text>
          </View>
          <View style={s.statBox}>
            <Text style={s.statLabel}>SNITTEMPO</Text>
            <Text style={s.statValue}>{formatPace(pace)}</Text>
          </View>
        </View>

        {/* Extra Runkeeper-stats (2x2-rutnät) */}
        <View style={s.grid}>
          <View style={s.gridCard}>
            <Text style={s.gridIcon}></Text>
            <Text style={s.gridValue}>
              {estimatedSteps.toLocaleString('sv-SE')}
            </Text>
            <Text style={s.gridLabel}>Steg</Text>
          </View>
          <View style={s.gridCard}>
            <Text style={s.gridIcon}></Text>
            <Text style={s.gridValue}>{cadence} spm</Text>
            <Text style={s.gridLabel}>Kadens</Text>
          </View>
          <View style={s.gridCard}>
            <Text style={s.gridIcon}></Text>
            <Text style={s.gridValue}>{calories} kcal</Text>
            <Text style={s.gridLabel}>Energi</Text>
          </View>
          <View style={s.gridCard}>
            <Text style={s.gridIcon}></Text>
            <Text style={s.gridValue}>{zonesCount}</Text>
            <Text style={s.gridLabel}>Zoner tagna</Text>
          </View>
        </View>

        {/* Splits (Tempo per km) */}
        {displaySplits.length > 0 && (
          <View style={s.section}>
            <Pressable
              style={s.splitHeader}
              onPress={() => setShowSplits(!showSplits)}
            >
              <Text style={s.splitHeaderTitle}>Splits (tempo per km)</Text>
              <Text style={s.chevron}>{showSplits ? '▲' : '▼'}</Text>
            </Pressable>

            {showSplits && (
              <View style={s.splitsCard}>
                {displaySplits.map((sp, i) => {
                  const isFastest =
                    displaySplits.length > 1 && sp.pace === fastestPace;
                  const widthPercent = Math.max(
                    25,
                    Math.round(((sp.pace || 0) / maxPace) * 100)
                  );

                  return (
                    <View key={i} style={s.splitRow}>
                      <Text style={s.splitKm}>
                        {sp.label || (sp.partial ? '< 1 km' : `Km ${sp.km}`)}
                      </Text>

                      <View style={s.barBg}>
                        <View
                          style={[
                            s.barFill,
                            { width: `${widthPercent}%` },
                            isFastest && s.barFastest,
                          ]}
                        />
                      </View>

                      <Text
                        style={[s.splitPace, isFastest && { color: '#00E676' }]}
                      >
                        {formatPace(sp.pace)} /km
                      </Text>

                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
        

                {/* Erövrade territorier */}
                <View style={s.section}>
          <Text style={s.sectionTitle}>
            Erövrade territorier ({zonesCount})
          </Text>
          {capturedTerritories.length > 0 ? (
            capturedTerritories.map((t, i) => (
              <View key={t.id || i} style={s.territoryCard}>
                <View>
                  <Text style={s.territoryName}>🚩 {t.name}</Text>
                  <Text style={s.territorySub}>Status: Ditt territorium</Text>
                </View>
                <Text style={s.territoryXp}>+{t.points} XP</Text>
              </View>
            ))
          ) : zonesCount > 0 ? (
            <View style={s.territoryCard}>
              <View>
                <Text style={s.territoryName}>
                 {zonesCount} {zonesCount === 1 ? 'territorium' : 'territorier'} erövrade
                </Text>
                <Text style={s.territorySub}>Sparat från din historik</Text>
              </View>
              <Text style={s.territoryXp}>+{totalXp} XP</Text>
            </View>
          ) : (
            <View style={s.emptyCard}>
              <Text style={s.emptyText}>
                Inga territorier erövrades denna runda.
              </Text>
            </View>
          )}
        </View>


        <Pressable
          style={s.btn}
          onPress={() => navigation.navigate('Start')}
        >
          <Text style={s.btnText}>Tillbaka till start</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1F17' },
  scroll: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  eyebrow: {
    color: '#00E676',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 1.2,
  },
  splitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#132A1E',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  splitHeaderTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  chevron: {
    color: '#00E676',
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    color: 'white',
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 18,
  },
  mapCard: {
    height: 170,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E3D2F',
  },
  map: { width: '100%', height: '100%' },
  xpCard: {
    backgroundColor: '#132A1E',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#00C853',
    marginBottom: 16,
  },
  xpLabel: { color: '#A7D7C5', fontSize: 12, fontWeight: '700' },
  xpValue: { color: '#00E676', fontSize: 40, fontWeight: '800', marginTop: 4 },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#132A1E',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  statLabel: { color: '#A7D7C5', fontSize: 10, fontWeight: '700' },
  statValue: { color: 'white', fontSize: 17, fontWeight: '700', marginTop: 4 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  gridCard: {
    width: '48.8%',
    backgroundColor: '#132A1E',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  gridIcon: { fontSize: 20, marginBottom: 4 },
  gridValue: { color: 'white', fontSize: 18, fontWeight: '700' },
  gridLabel: { color: '#A7D7C5', fontSize: 12, marginTop: 2 },
  section: { marginBottom: 20 },
  sectionTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  splitsCard: {
    backgroundColor: '#132A1E',
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  splitKm: { color: '#A7D7C5', width: 64, fontSize: 13, fontWeight: '600' },
  barBg: {
    flex: 1,
    height: 10,
    backgroundColor: '#0A1811',
    borderRadius: 6,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#00C853',
    borderRadius: 6,
  },
  barFastest: { backgroundColor: '#00E676' },
  splitPace: {
    color: 'white',
    width: 44,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
  },
  territoryCard: {
    backgroundColor: '#132A1E',
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  territoryName: { color: 'white', fontSize: 15, fontWeight: '700' },
  territorySub: { color: '#A7D7C5', fontSize: 12, marginTop: 2 },
  territoryXp: { color: '#00E676', fontSize: 15, fontWeight: '800' },
  emptyCard: {
    backgroundColor: '#132A1E',
    padding: 16,
    borderRadius: 12,
  },
  emptyText: { color: '#A7D7C5', fontSize: 13 },
  btn: {
    backgroundColor: '#00C853',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  btnText: { color: 'white', fontSize: 16, fontWeight: '700' },
});
