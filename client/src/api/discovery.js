// Division 2 — Stations & Bike Discovery API calls.
// Thin wrappers around the Sprint 2 endpoints (all require a Bearer token).
import { apiGet } from './client.js';

// RBK-01 — nearest stations with >= 1 available bike, sorted by distance.
// radiusKm is optional (null = any distance); limit is capped at 20 by the backend.
export function getNearestStations({ lat, lng, limit = 10, radiusKm = null }, opts) {
  const params = new URLSearchParams({ lat, lng, limit });
  if (radiusKm) params.set('radius', radiusKm);
  return apiGet(`/stations/nearest?${params}`, opts); // -> { origin, count, stations[] }
}

// RBK-02 — available bikes docked at one station.
export function getStationBikes(stationId, opts) {
  return apiGet(`/stations/${encodeURIComponent(stationId)}/bikes`, opts); // -> { station, count, bikes[] }
}

// RBK-03 — full details for one bike.
export async function getBike(bikeId, opts) {
  const { bike } = await apiGet(`/bikes/${encodeURIComponent(bikeId)}`, opts);
  return bike;
}
