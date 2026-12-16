// RBK-03 — details card for one bike. Used by Bikes.jsx (side panel and /bikes/:bikeId).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBike } from '../api/discovery.js';
import StatusBadge from './StatusBadge.jsx';

function formatDate(value) {
  if (!value) return 'Not recorded';
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function BikeDetails({ bikeId, onClose, showStationLink = false }) {
  const [bike, setBike] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const ctrl = new AbortController();
    setBike(null);
    setError(null);
    getBike(bikeId, { signal: ctrl.signal })
      .then(setBike)
      .catch((err) => { if (err.name !== 'AbortError') setError(err); });
    return () => ctrl.abort();
  }, [bikeId]);

  return (
    <section className="card details" aria-live="polite">
      <header className="details-head">
        <h2>{bike ? bike.model : `Bike #${bikeId}`}</h2>
        {onClose && <button className="btn-ghost" onClick={onClose} aria-label="Close details">✕</button>}
      </header>

      {error && (
        <p className="state state-error">
          {error.status === 404 ? 'This bike does not exist.' : error.message}
        </p>
      )}
      {!bike && !error && <p className="state">Loading bike details…</p>}

      {bike && (
        <>
          <div className="badges">
            <StatusBadge value={bike.status} />
            <StatusBadge value={bike.condition} />
          </div>
          <dl className="spec-list">
            <dt>Bike ID</dt><dd>#{bike.bikeId}</dd>
            <dt>QR code</dt><dd><code>{bike.qrCode}</code></dd>
            <dt>Type</dt><dd>{bike.specifications.bikeType || '—'}</dd>
            <dt>Gears</dt><dd>{bike.specifications.gearCount ?? '—'}</dd>
            <dt>Last service</dt><dd>{formatDate(bike.lastMaintenance)}</dd>
            <dt>Station</dt>
            <dd>
              {bike.station
                ? (showStationLink
                    ? <Link to={`/stations/${bike.station.stationId}/bikes`}>{bike.station.name}</Link>
                    : bike.station.name)
                : 'Not docked'}
            </dd>
            <dt>Owner</dt><dd>{bike.owner?.name || '—'}</dd>
          </dl>

          {bike.isAvailable ? (
            // Hand-off to Division 3 (Unlock.jsx) — pre-fills the code entry.
            <Link className="btn btn-primary" to={`/unlock?code=${encodeURIComponent(bike.qrCode)}`}>
              Unlock this bike
            </Link>
          ) : (
            <p className="state">This bike can't be rented right now ({bike.status}).</p>
          )}
        </>
      )}
    </section>
  );
}
