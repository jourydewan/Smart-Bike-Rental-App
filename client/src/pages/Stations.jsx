// ============================================================
// Stations.jsx — Division 2 (RBK-01)
// Shows the campus stations nearest to the rider that have available bikes.
//   - rider location from the browser (falls back to the campus centre)
//   - server-side filters: radius (km) and how many stations to fetch (limit)
//   - client-side filters: search by name, minimum available bikes, sort order
//   - a small campus map (plain SVG, no map library)
// ============================================================
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getNearestStations } from '../api/discovery.js';
import useGeolocation from '../api/useGeolocation.js';

const RADIUS_OPTIONS = [
  { label: 'Any distance', value: '' },
  { label: 'Within 250 m', value: '0.25' },
  { label: 'Within 500 m', value: '0.5' },
  { label: 'Within 1 km', value: '1' },
  { label: 'Within 2 km', value: '2' },
];

function formatDistance(km) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(2)} km`;
}

// About 1.4 m/s walking speed ≈ 84 m per minute.
function walkingMinutes(km) {
  return Math.max(1, Math.round((km * 1000) / 84));
}

export default function Stations() {
  const { position, source, error: geoError, locate } = useGeolocation();

  // Server-side filters (changing these refetches)
  const [radius, setRadius] = useState('');
  const [limit, setLimit] = useState(10);
  // Client-side filters
  const [query, setQuery] = useState('');
  const [minBikes, setMinBikes] = useState(1);
  const [sortBy, setSortBy] = useState('distance');

  const [stations, setStations] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [hovered, setHovered] = useState(null);

  useEffect(() => {
    if (!position) return;
    const ctrl = new AbortController();
    setStatus('loading');
    setError(null);
    getNearestStations(
      { lat: position.lat, lng: position.lng, limit, radiusKm: radius ? Number(radius) : null },
      { signal: ctrl.signal }
    )
      .then((data) => { setStations(data.stations); setStatus('ready'); })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err);
        setStatus('error');
      });
    return () => ctrl.abort();
  }, [position, radius, limit, reloadKey]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = stations.filter(
      (s) => s.availableBikes >= minBikes && (!q || s.name.toLowerCase().includes(q))
    );
    if (sortBy === 'bikes') list.sort((a, b) => b.availableBikes - a.availableBikes || a.distanceKm - b.distanceKm);
    if (sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    return list; // 'distance' keeps the server order (closest first)
  }, [stations, query, minBikes, sortBy]);

  const totalBikes = visible.reduce((sum, s) => sum + s.availableBikes, 0);

  return (
    <main className="page">
      <header className="page-head">
        <div>
          <h1>Find a bike</h1>
          <p className="muted">
            {source === 'gps' && 'Showing stations near your current location.'}
            {source === 'fallback' && `${geoError} Showing stations near the campus centre.`}
            {source === 'pending' && 'Finding your location…'}
          </p>
        </div>
        <button className="btn" onClick={locate} disabled={source === 'pending'}>
          📍 Use my location
        </button>
      </header>

      <section className="card filters" aria-label="Filter stations">
        <label className="field grow">
          <span>Search stations</span>
          <input
            type="search"
            placeholder="e.g. Library"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="field">
          <span>Distance</span>
          <select value={radius} onChange={(e) => setRadius(e.target.value)}>
            {RADIUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Min. bikes</span>
          <select value={minBikes} onChange={(e) => setMinBikes(Number(e.target.value))}>
            {[1, 2, 3, 5].map((n) => <option key={n} value={n}>{n}+</option>)}
          </select>
        </label>
        <label className="field">
          <span>Sort by</span>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="distance">Nearest</option>
            <option value="bikes">Most bikes</option>
            <option value="name">Name</option>
          </select>
        </label>
        <label className="field">
          <span>Show</span>
          <select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
            {[5, 10, 20].map((n) => <option key={n} value={n}>{n} stations</option>)}
          </select>
        </label>
      </section>

      {status === 'loading' && <p className="state">Loading stations…</p>}

      {status === 'error' && (
        <div className="state state-error">
          <p>{error.status === 400 ? `Invalid search: ${error.message}` : error.message}</p>
          <button className="btn" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
        </div>
      )}

      {status === 'ready' && (
        <div className="stations-layout">
          <section aria-label="Stations list">
            <p className="muted summary">
              {visible.length} station{visible.length === 1 ? '' : 's'} · {totalBikes} bike{totalBikes === 1 ? '' : 's'} available
            </p>

            {visible.length === 0 ? (
              <div className="state">
                <p>
                  {stations.length === 0
                    ? 'No stations with available bikes nearby. Try a larger distance.'
                    : 'No stations match your filters.'}
                </p>
              </div>
            ) : (
              <ul className="station-list">
                {visible.map((s) => (
                  <li
                    key={s.stationId}
                    className={`card station ${hovered === s.stationId ? 'is-hovered' : ''}`}
                    onMouseEnter={() => setHovered(s.stationId)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <div className="station-main">
                      <h2>{s.name}</h2>
                      <p className="muted">
                        {formatDistance(s.distanceKm)} · ~{walkingMinutes(s.distanceKm)} min walk
                      </p>
                      <div
                        className="capacity"
                        role="img"
                        aria-label={`${s.availableBikes} of ${s.capacity} docks have bikes`}
                      >
                        <div
                          className="capacity-fill"
                          style={{ width: `${Math.min(100, (s.availableBikes / s.capacity) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="station-side">
                      <strong className="bike-count">{s.availableBikes}</strong>
                      <span className="muted">of {s.capacity} bikes</span>
                      <Link className="btn btn-primary" to={`/stations/${s.stationId}/bikes`}>
                        View bikes
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <CampusMap
            rider={position}
            stations={visible}
            hovered={hovered}
            onHover={setHovered}
          />
        </div>
      )}
    </main>
  );
}

// Plain-SVG map: plots the rider and stations on a flat grid scaled to fit.
// Good enough at campus scale (a few km), where the earth's curve doesn't matter.
function CampusMap({ rider, stations, hovered, onHover }) {
  const W = 320, H = 320, PAD = 28;
  const points = [rider, ...stations.map((s) => ({ lat: s.latitude, lng: s.longitude }))];
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  // Same scale on both axes so distances look right; longitude degrees shrink with latitude.
  const lngScale = Math.cos((rider.lat * Math.PI) / 180);
  const span = Math.max((maxLat - minLat), (maxLng - minLng) * lngScale, 0.002);
  const project = ({ lat, lng }) => ({
    x: PAD + (((lng - minLng) * lngScale) / span) * (W - 2 * PAD),
    y: H - PAD - ((lat - minLat) / span) * (H - 2 * PAD),
  });
  const me = project(rider);

  return (
    <aside className="card map" aria-label="Campus map">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Map of nearby stations">
        <rect width={W} height={H} rx="12" className="map-bg" />
        {stations.map((s) => {
          const p = project({ lat: s.latitude, lng: s.longitude });
          const active = hovered === s.stationId;
          return (
            <g
              key={s.stationId}
              onMouseEnter={() => onHover(s.stationId)}
              onMouseLeave={() => onHover(null)}
              className={`map-station ${active ? 'is-active' : ''}`}
            >
              <line x1={me.x} y1={me.y} x2={p.x} y2={p.y} className="map-line" />
              <circle cx={p.x} cy={p.y} r={active ? 13 : 10} />
              <text x={p.x} y={p.y + 4} textAnchor="middle" className="map-count">{s.availableBikes}</text>
              {active && <text x={p.x} y={p.y - 18} textAnchor="middle" className="map-label">{s.name}</text>}
            </g>
          );
        })}
        <circle cx={me.x} cy={me.y} r="7" className="map-me" />
        <text x={me.x} y={me.y + 22} textAnchor="middle" className="map-label">You</text>
      </svg>
      <p className="muted map-legend">Numbers show available bikes. Hover a station to highlight it.</p>
    </aside>
  );
}
