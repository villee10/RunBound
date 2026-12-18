// mockRoute.js
export const MOCK_ROUTE = [
    { latitude: 56.1589, longitude: 13.7668 },
    { latitude: 56.1595, longitude: 13.7675 },
    { latitude: 56.1602, longitude: 13.7685 },
    { latitude: 56.1608, longitude: 13.7692 },
    { latitude: 56.1612, longitude: 13.7680 },
    { latitude: 56.1615, longitude: 13.7665 },
    { latitude: 56.1610, longitude: 13.7650 },
    { latitude: 56.1601, longitude: 13.7648 },
    { latitude: 56.1593, longitude: 13.7655 },
    { latitude: 56.1589, longitude: 13.7668 }, // Tillbaka vid start
  ];
  
  // Hjälpfunktion för att räkna ut exakt avstånd i km mellan två GPS-punkter (Haversine)
  export function getDistanceKm(coord1, coord2) {
    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371; // Jordens radie i km
    const dLat = toRad(coord2.latitude - coord1.latitude);
    const dLon = toRad(coord2.longitude - coord1.longitude);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(coord1.latitude)) *
        Math.cos(toRad(coord2.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
  
  

  // Territorier längs rutten (radie i meter)
export const TERRITORIES = [
    {
      id: 't1',
      name: 'Stortorget',
      center: { latitude: 56.1595, longitude: 13.7675 },
      radius: 60, // meter
      points: 150,
    },
    {
      id: 't2',
      name: 'Stadsparken',
      center: { latitude: 56.1612, longitude: 13.7680 },
      radius: 75,
      points: 200,
    },
    {
      id: 't3',
      name: 'Järnvägsgatan',
      center: { latitude: 56.1601, longitude: 13.7648 },
      radius: 65,
      points: 175,
    },
  ];
  
  // Kollar om en koordinat är innanför ett territoriums radie
  export function isInsideTerritory(userCoord, territory) {
    const distanceInKm = getDistanceKm(userCoord, territory.center);
    const distanceInMeters = distanceInKm * 1000;
    return distanceInMeters <= territory.radius;
  }
  