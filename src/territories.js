// src/territories.js
import {
    collection,
    getDocs,
    doc,
    setDoc,
    deleteDoc,
  } from 'firebase/firestore';
  import * as turf from '@turf/turf';
  import { db } from './firebase';
  
  const COLLECTION = 'territories';
  
  // Hjälpfunktion: gör om React Native-koordinater [{latitude, longitude}] till GeoJSON Polygon
  function toTurfPolygon(coords) {
    if (!coords || coords.length < 3) return null;
    const ring = coords.map((c) => [c.longitude, c.latitude]);
  
    // Turf kräver att första och sista punkten är exakt samma (sluten ring)
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      ring.push([...first]);
    }
  
    return turf.polygon([ring]);
  }
  
  // Hjälpfunktion: gör om GeoJSON Polygon tillbaka till React Native-koordinater
  function fromTurfPolygon(geometry) {
    if (!geometry || !geometry.coordinates || !geometry.coordinates[0]) return [];
    const ring = geometry.coordinates[0];
    // Ta bort sista duplicerade punkten för React Native Maps
    return ring.slice(0, -1).map(([lng, lat]) => ({
      latitude: lat,
      longitude: lng,
    }));
  }
  
  // 1. Hämta ALLA territorier från Firebase (dina + kompisars)
  export async function fetchAllTerritories() {
    try {
      const snap = await getDocs(collection(db, COLLECTION));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.error('Kunde inte hämta territorier från Firebase:', e);
      return [];
    }
  }
  
  // 2. Spara ett nytt territorium OCH klipp bort överlappande bitar från befintliga zoner!
  export async function claimTerritoryWithCarving({
    ownerId,
    ownerName,
    name,
    coords,
    points,
  }) {
    const newPoly = toTurfPolygon(coords);
    if (!newPoly) return [];
  
    // Hämta alla nuvarande zoner från molnet
    const existing = await fetchAllTerritories();
  
    for (const t of existing) {
      const oldPoly = toTurfPolygon(t.coords);
      if (!oldPoly) continue;
  
      try {
        // Kolla om den nya zonen ens nuddar den gamla
        const overlaps = turf.booleanIntersects(oldPoly, newPoly);
        if (!overlaps) continue;
  
        // Klipp bort den nya zonen från den gamla: oldPoly - newPoly
        const remaining = turf.difference(turf.featureCollection([oldPoly, newPoly]));
  
        if (!remaining) {
          // Hela gamla zonen blev översprungen (100% erövrad) -> radera den!
          await deleteDoc(doc(db, COLLECTION, t.id));
        } else if (remaining.geometry.type === 'Polygon') {
          // En del återstår -> uppdatera gamla zonen med sin nya, mindre form!
          const updatedCoords = fromTurfPolygon(remaining.geometry);
          if (updatedCoords.length >= 3) {
            await setDoc(doc(db, COLLECTION, t.id), {
              ...t,
              coords: updatedCoords,
            });
          } else {
            await deleteDoc(doc(db, COLLECTION, t.id));
          }
        } else if (remaining.geometry.type === 'MultiPolygon') {
          // Om den nya rundan delade gamla zonen rakt i TVÅ separata bitar!
          await deleteDoc(doc(db, COLLECTION, t.id));
          for (let i = 0; i < remaining.geometry.coordinates.length; i++) {
            const partCoords = remaining.geometry.coordinates[i][0]
              .slice(0, -1)
              .map(([lng, lat]) => ({ latitude: lat, longitude: lng }));
  
            if (partCoords.length >= 3) {
              await setDoc(doc(db, COLLECTION, `${t.id}_part_${i}`), {
                ...t,
                id: `${t.id}_part_${i}`,
                coords: partCoords,
              });
            }
          }
        }
      } catch (err) {
        console.warn('Kunde inte klippa zon:', t.id, err);
      }
    }
  
    // Spara det NYA territoriet i Firebase
    const newId = `${ownerId}_${Date.now()}`;
    const newTerritory = {
      id: newId,
      ownerId,
      ownerName,
      name: name || 'Nytt territorium',
      points: points || 0,
      coords,
      createdAt: Date.now(),
    };
  
    await setDoc(doc(db, COLLECTION, newId), newTerritory);
  
    // Returnera uppdaterad lista på alla zoner
    return await fetchAllTerritories();
  }
  