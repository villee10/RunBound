// screens/storage.js
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@runbound_data';

// Hämtar all sparad data (eller tomma startvärden)
export async function getGameData() {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    return json
      ? JSON.parse(json)
      : { totalXp: 0, ownedTerritoryIds: [], runs: [] };
  } catch (e) {
    console.error('Kunde inte läsa data:', e);
    return { totalXp: 0, ownedTerritoryIds: [], runs: [] };
  }
}

// Sparar en ny avslutad runda och uppdaterar ägda territorier
export async function saveCompletedRun(runData) {
  try {
    const current = await getGameData();

    const earnedXp = runData.capturedTerritories.reduce(
      (sum, t) => sum + t.points,
      0
    );

    const newOwnedIds = Array.from(
      new Set([
        ...current.ownedTerritoryIds,
        ...runData.capturedTerritories.map((t) => t.id),
      ])
    );

    const newRun = {
        id: Date.now().toString(),
        date: new Date().toLocaleDateString('sv-SE'),
        distance: runData.distance,
        time: runData.time,
        pace: runData.pace,
        steps: runData.steps || 0,
        earnedXp,
        capturedCount: runData.capturedTerritories.length,
        capturedTerritories: runData.capturedTerritories || [], 
        routeCoords: runData.routeCoords || [],                 
      };
  

    const updatedData = {
      totalXp: current.totalXp + earnedXp,
      ownedTerritoryIds: newOwnedIds,
      runs: [newRun, ...current.runs], // Nyaste rundan överst
    };

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedData));
    return updatedData;
  } catch (e) {
    console.error('Kunde inte spara runda:', e);
  }
}
