// src/hexGrid.js
import { latLngToCell, cellToBoundary, gridDisk, cellToParent } from 'h3-js';

export const DISTRICT_RES = 8; // Stora territorier (~460 m radie)
export const STEP_RES = 10;    // Små fotstegsrutor (~65 m radie)
export const REQUIRED_STEPS = 5; // Antal smårutor som krävs för att ta över ett distrikt

// Hämtar ID för det stora distriktet på en given koordinat
export function getDistrictId(coord) {
  return latLngToCell(coord.latitude, coord.longitude, DISTRICT_RES);
}

// Hämtar ID för den lilla smårutan på en given koordinat
export function getStepId(coord) {
  return latLngToCell(coord.latitude, coord.longitude, STEP_RES);
}

// Hittar vilket stort distrikt en småruta tillhör
export function getParentDistrict(stepId) {
  return cellToParent(stepId, DISTRICT_RES);
}

// Hämtar alla stora distrikt runt en startpunkt (ringRadius = 2 ger 19 distrikt runt dig)
export function getNearbyDistricts(centerCoord, ringRadius = 2) {
  const centerHex = getDistrictId(centerCoord);
  return gridDisk(centerHex, ringRadius);
}

// Konverterar ett H3-ID till hörnkoordinater för <Polygon> i react-native-maps
export function getHexPolygonCoords(h3Index) {
  const boundary = cellToBoundary(h3Index); // Returnerar [[lat, lng], ...]
  return boundary.map(([lat, lng]) => ({
    latitude: lat,
    longitude: lng,
  }));
}
