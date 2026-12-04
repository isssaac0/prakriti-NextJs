'use client';
import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { STATES } from '../data/catalog';
import { useI18n } from '../i18n';

const INDIA_BOUNDS = [[5.5, 67.0], [38.0, 98.5]];
const INDIA_CENTER = [22.9734, 78.6569];

const STATE_ALIASES = {
  'nct of delhi': 'Delhi',
  'new delhi': 'Delhi',
  'jammu & kashmir': 'Jammu and Kashmir',
  'andaman & nicobar islands': 'Andaman and Nicobar Islands',
  'dadra & nagar haveli and daman & diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'pondicherry': 'Puducherry',
  'orissa': 'Odisha',
  'uttaranchal': 'Uttarakhand',
};
const STATE_MAP = new Map([...STATES.map((s) => [s.toLowerCase(), s]), ...Object.entries(STATE_ALIASES)]);
export const normalizeIndiaState = (raw) => STATE_MAP.get(String(raw || '').trim().toLowerCase()) || null;

const createPinIcon = (L) => L.divIcon({
  className: 'prk-map-pin',
  html: '<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#0F3D2A;border:3px solid #F2A93B;box-shadow:0 4px 12px rgba(0,0,0,.35);"></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function extractLocation(data) {
  const a = data?.address || {};
  if (a.country_code !== 'in') return { ok: false, error: 'Prakriti serves India only — please select a location inside India.' };
  const state = normalizeIndiaState(a.state);
  if (!state) return { ok: false, error: 'Prakriti serves India only — could not verify an Indian state for this point.' };
  const cleanDist = (v) => String(v || '').replace(/\s+District$/i, '').trim();
  const village = a.village || a.town || a.suburb || a.neighbourhood || a.hamlet || a.city_district || '';
  const city = cleanDist(a.city || a.town || a.state_district || a.county || village || state);
  const rawPin = String(a.postcode || '').replace(/\s+/g, '');
  const pin = /^[1-9]\d{5}$/.test(rawPin) ? rawPin : '';
  const line = [a.house_number, a.road, a.neighbourhood || a.suburb || a.village, a.county && a.county !== city ? a.county : ''].filter(Boolean).join(', ');
  const locality = [village && village !== city ? village : a.suburb || a.neighbourhood, city].filter(Boolean).join(', ') || city;
  return {
    ok: true,
    location: {
      village: village || city,
      city,
      state,
      pin,
      line: line || locality || city,
      locality,
      displayName: data.display_name || `${locality}, ${state}`,
    },
  };
}

export default function LocationPicker({ onSelect, initialOpen = false, label }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(initialOpen);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [picked, setPicked] = useState('');
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const leafletRef = useRef(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const placePin = (lat, lon, zoom = 13) => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;
    if (!markerRef.current) {
      markerRef.current = L.marker([lat, lon], { icon: createPinIcon(L), draggable: true }).addTo(map);
      markerRef.current.on('dragend', () => {
        const pos = markerRef.current.getLatLng();
        reverseLookup(pos.lat, pos.lng);
      });
    } else {
      markerRef.current.setLatLng([lat, lon]);
    }
    map.setView([lat, lon], Math.max(map.getZoom(), zoom));
  };

  const reverseLookup = async (lat, lon) => {
    if (lat < 5.5 || lat > 38.0 || lon < 67.0 || lon > 98.5) {
      setErr(t('Prakriti serves India only — please select a location inside India.'));
      return;
    }
    setBusy(true); setErr('');
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=en&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
      if (!r.ok) throw new Error('Map lookup unavailable');
      const data = await r.json();
      const parsed = extractLocation(data);
      if (!parsed.ok) {
        setErr(t(parsed.error));
        return;
      }
      setPicked(parsed.location.displayName);
      onSelectRef.current(parsed.location);
    } catch {
      setErr(t('Could not fetch address for this point — try searching or entering manually.'));
    } finally {
      setBusy(false);
    }
  };

  const searchIndia = async () => {
    const q = query.trim();
    if (q.length < 2) return;
    setBusy(true); setErr(''); setResults([]);
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&accept-language=en&limit=5&q=${encodeURIComponent(q)}`);
      if (!r.ok) throw new Error('Search unavailable');
      const list = await r.json();
      if (!list.length) {
        setErr(t('No Indian location found — try another city, village or PIN code.'));
      } else {
        setResults(list);
      }
    } catch {
      setErr(t('Location search unavailable — click directly on the map or enter manually.'));
    } finally {
      setBusy(false);
    }
  };

  const pickSearch = (item) => {
    const lat = parseFloat(item.lat); const lon = parseFloat(item.lon);
    setResults([]);
    const parsed = extractLocation(item);
    if (!parsed.ok) {
      setErr(t(parsed.error));
      return;
    }
    setErr('');
    setPicked(parsed.location.displayName);
    placePin(lat, lon, 14);
    onSelectRef.current(parsed.location);
  };

  const useGps = () => {
    if (!navigator.geolocation) return setErr(t('Geolocation is not supported by your browser.'));
    setBusy(true); setErr('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (!open) setOpen(true);
        setTimeout(() => placePin(latitude, longitude, 15), 100);
        reverseLookup(latitude, longitude);
      },
      () => {
        setBusy(false);
        setErr(t('Location permission denied — pick a spot on the map instead.'));
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  useEffect(() => {
    if (!open || !mapEl.current || mapRef.current) return undefined;
    let cancelled = false;
    let map = null;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !mapEl.current || mapRef.current) return;
      leafletRef.current = L;
      map = L.map(mapEl.current, {
        center: INDIA_CENTER,
        zoom: 5,
        minZoom: 4,
        maxBounds: INDIA_BOUNDS,
        maxBoundsViscosity: 0.9,
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);
      map.on('click', (e) => {
        placePin(e.latlng.lat, e.latlng.lng, 13);
        reverseLookup(e.latlng.lat, e.latlng.lng);
      });
      mapRef.current = map;
      setTimeout(() => map?.invalidateSize(), 120);
    })();
    return () => {
      cancelled = true;
      if (map) map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [open]);

  return (
    <div className="loc-picker">
      <div className="loc-bar">
        <button type="button" className={`btn-sm ${open ? 'sun' : ''}`} onClick={() => setOpen((v) => !v)}>
          🗺️ {open ? t('Hide map') : (label || t('Select location on map'))}
        </button>
        <button type="button" className="btn-sm" onClick={useGps} disabled={busy}>
          🎯 {t('Use my GPS')}
        </button>
        {busy && <span className="muted small">{t('Looking up address…')}</span>}
      </div>

      {open && (
        <div className="loc-panel">
          <div className="loc-search">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); searchIndia(); } }}
              placeholder={t('Search city, village, landmark or PIN in India…')}
            />
            <button type="button" className="btn-sm" onClick={searchIndia} disabled={busy}>
              {t('Search')}
            </button>
          </div>
          {results.length > 0 && (
            <div className="loc-results" data-lenis-prevent>
              {results.map((r) => (
                <button type="button" key={r.place_id} onClick={() => pickSearch(r)}>
                  📍 {r.display_name}
                </button>
              ))}
            </div>
          )}
          <div ref={mapEl} className="loc-map" data-lenis-prevent />
          <p className="muted tiny" style={{ marginTop: 6 }}>
            {t('Click anywhere inside India or drag the pin to auto-fill address fields. Powered by OpenStreetMap.')}
          </p>
        </div>
      )}

      {err && <p className="hint bad" role="alert" style={{ color: 'var(--chili)', fontWeight: 600 }}>⚠️ {err}</p>}
      {picked && !err && <p className="hint ok small">📍 {picked}</p>}
    </div>
  );
}
