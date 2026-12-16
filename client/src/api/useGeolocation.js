// Gets the rider's position once. Falls back to the campus centre when location is
// unavailable/denied, so the stations list still works on desktops and in demos.
import { useCallback, useEffect, useState } from 'react';

export const CAMPUS_CENTER = { lat: 30.0296, lng: 31.4920 };

export default function useGeolocation() {
  const [state, setState] = useState({ position: null, source: 'pending', error: null });

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setState({ position: CAMPUS_CENTER, source: 'fallback', error: 'Location is not supported by this browser.' });
      return;
    }
    setState((s) => ({ ...s, source: 'pending' }));
    navigator.geolocation.getCurrentPosition(
      (pos) => setState({
        position: { lat: pos.coords.latitude, lng: pos.coords.longitude },
        source: 'gps',
        error: null,
      }),
      (err) => setState({
        position: CAMPUS_CENTER,
        source: 'fallback',
        error: err.code === err.PERMISSION_DENIED ? 'Location permission denied.' : 'Could not get your location.',
      }),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => { locate(); }, [locate]);

  return { ...state, locate };
}
