// ============================================================
// Bikes.jsx — Division 2 (RBK-02, RBK-03)
// Two routes use this page:
//   /stations/:stationId/bikes  -> available bikes at a station, with filters.
//                                  Selecting one opens its details (?bike=ID keeps it in the URL).
//   /bikes/:bikeId              -> details of a single bike (e.g. from a shared link).
// ============================================================
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getStationBikes } from '../api/discovery.js';
import BikeDetails from '../components/BikeDetails.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function Bikes() {
  const { stationId, bikeId } = useParams();

  if (bikeId) {
    return (
      <main className="page page-narrow">
        <Link to="/stations" className="back">← All stations</Link>
        <BikeDetails bikeId={bikeId} showStationLink />
      </main>
    );
  }
  return <StationBikes stationId={stationId} />;
}

function StationBikes({ stationId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('bike');

  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState('');
  const [type, setType] = useState('All');
  const [condition, setCondition] = useState('All');

  useEffect(() => {
    const ctrl = new AbortController();
    setData(null);
    setError(null);
    getStationBikes(stationId, { signal: ctrl.signal })
      .then(setData)
      .catch((err) => { if (err.name !== 'AbortError') setError(err); });
    return () => ctrl.abort();
  }, [stationId, reloadKey]);

  const bikes = data?.bikes ?? [];
  // Build filter options from the bikes actually present at this station.
  const types = useMemo(() => ['All', ...new Set(bikes.map((b) => b.bikeType).filter(Boolean))], [bikes]);
  const conditions = useMemo(() => ['All', ...new Set(bikes.map((b) => b.condition).filter(Boolean))], [bikes]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bikes.filter((b) =>
      (type === 'All' || b.bikeType === type) &&
      (condition === 'All' || b.condition === condition) &&
      (!q || b.model.toLowerCase().includes(q) || String(b.bikeId).includes(q))
    );
  }, [bikes, query, type, condition]);

  const select = (id) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('bike', id); else next.delete('bike');
    setSearchParams(next, { replace: true });
  };

  if (error) {
    return (
      <main className="page">
        <Link to="/stations" className="back">← All stations</Link>
        <div className="state state-error">
          <p>
            {error.status === 404 && 'This station does not exist.'}
            {error.status === 400 && 'That is not a valid station link.'}
            {error.status !== 404 && error.status !== 400 && error.message}
          </p>
          {error.status !== 404 && error.status !== 400 && (
            <button className="btn" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
          )}
        </div>
      </main>
    );
  }

  if (!data) {
    return <main className="page"><p className="state">Loading bikes…</p></main>;
  }

  return (
    <main className="page">
      <Link to="/stations" className="back">← All stations</Link>
      <header className="page-head">
        <div>
          <h1>{data.station.name}</h1>
          <p className="muted">
            {data.count} of {data.station.capacity} bikes available
          </p>
        </div>
      </header>

      {data.count === 0 ? (
        <div className="state">
          <p>No bikes are available at this station right now. Try another station.</p>
          <Link className="btn" to="/stations">Find another station</Link>
        </div>
      ) : (
        <>
          <section className="card filters" aria-label="Filter bikes">
            <label className="field grow">
              <span>Search</span>
              <input
                type="search"
                placeholder="Model or bike ID"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Type</span>
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {types.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Condition</span>
              <select value={condition} onChange={(e) => setCondition(e.target.value)}>
                {conditions.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </section>

          <div className={`bikes-layout ${selectedId ? 'has-details' : ''}`}>
            {visible.length === 0 ? (
              <p className="state">No bikes match your filters.</p>
            ) : (
              <ul className="bike-grid">
                {visible.map((b) => (
                  <li key={b.bikeId}>
                    <button
                      className={`card bike ${String(b.bikeId) === selectedId ? 'is-selected' : ''}`}
                      onClick={() => select(b.bikeId)}
                      aria-pressed={String(b.bikeId) === selectedId}
                    >
                      <span className="bike-icon" aria-hidden="true">{b.bikeType === 'Electric' ? '⚡' : '🚲'}</span>
                      <span className="bike-model">{b.model}</span>
                      <span className="muted">
                        #{b.bikeId} · {b.bikeType || 'Standard'}{b.gearCount ? ` · ${b.gearCount} gears` : ''}
                      </span>
                      <span className="badges">
                        <StatusBadge value={b.status} />
                        <StatusBadge value={b.condition} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {selectedId && <BikeDetails bikeId={selectedId} onClose={() => select(null)} />}
          </div>
        </>
      )}
    </main>
  );
}
