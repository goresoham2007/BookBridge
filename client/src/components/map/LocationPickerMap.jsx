import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Search, Loader2, MapPin } from 'lucide-react';
import { userApi } from '../../api/auth.api';
import { useToast } from '../../context/ToastContext';

const DEFAULT_CENTER = [18.5204, 73.8567]; // Pune default view until user picks

function createPinIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#EE5D6C;border:3px solid #FFFFFF;box-shadow:0 4px 12px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#FFFFFF;"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export default function LocationPickerMap({
  latitude,
  longitude,
  onSelectLocation,
  heightClass = 'h-60',
}) {
  const toast = useToast();
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);

  const hasCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    !Number.isNaN(latitude) &&
    !Number.isNaN(longitude);

  const handleReverseLookup = async (lat, lng) => {
    try {
      const res = await userApi.reverseGeocode(lat, lng);
      const loc = res.data?.location;
      onSelectRef.current?.({
        latitude: lat,
        longitude: lng,
        city: loc?.city || '',
        area: loc?.area || '',
        pincode: loc?.pincode || '',
        displayName: loc?.displayName || '',
      });
    } catch {
      onSelectRef.current?.({ latitude: lat, longitude: lng });
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const startLat = hasCoords ? latitude : DEFAULT_CENTER[0];
    const startLng = hasCoords ? longitude : DEFAULT_CENTER[1];

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: hasCoords ? 15 : 5,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([startLat, startLng], {
      icon: createPinIcon(),
      draggable: true,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      handleReverseLookup(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on('click', (e) => {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      marker.setLatLng([lat, lng]);
      handleReverseLookup(lat, lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !hasCoords) return;
    markerRef.current.setLatLng([latitude, longitude]);
    mapRef.current.setView([latitude, longitude], Math.max(mapRef.current.getZoom(), 14), {
      animate: true,
    });
  }, [hasCoords, latitude, longitude]);

  const handleSearchAddress = async () => {
    const clean = query.trim();
    if (clean.length < 2) {
      toast.error('Enter an address, landmark, area, or pincode');
      return;
    }
    setSearching(true);
    try {
      const res = await userApi.geocode(clean);
      const list = res.data?.results || [];
      setResults(list);
      if (list.length === 0) {
        toast.info('No exact map match found. Try clicking directly on the map!');
      }
    } catch {
      toast.error('Unable to search address right now');
    } finally {
      setSearching(false);
    }
  };

  const applySuggestion = (item) => {
    setResults([]);
    setQuery(item.displayName);
    if (mapRef.current && markerRef.current && item.latitude && item.longitude) {
      markerRef.current.setLatLng([item.latitude, item.longitude]);
      mapRef.current.setView([item.latitude, item.longitude], 15, { animate: true });
    }
    onSelectLocation?.({
      latitude: item.latitude,
      longitude: item.longitude,
      city: item.city,
      area: item.area,
      pincode: item.pincode,
      displayName: item.displayName,
    });
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapRef.current.setView([lat, lng], 16, { animate: true });
        }
        await handleReverseLookup(lat, lng);
        setLocating(false);
        toast.success('Exact GPS location pinned!');
      },
      () => {
        setLocating(false);
        toast.error('Location permission denied. Search or click on the map instead.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-3 rounded-card border border-brand-border bg-brand-shell/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-brand-ink">
          <MapPin className="h-4 w-4 text-brand-coral" />
          <span>Pin Exact Location on Map</span>
        </div>
        {hasCoords && (
          <span className="rounded-full bg-white px-3 py-0.5 text-[11px] font-bold text-brand-purple-deep border border-brand-border">
            {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchAddress();
              }
            }}
            placeholder="Search street, college, area, or pincode..."
            className="w-full rounded-full border border-brand-border bg-white pl-9 pr-4 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
          />
        </div>
        <button
          type="button"
          onClick={handleSearchAddress}
          disabled={searching}
          className="rounded-full bg-brand-purple hover:bg-brand-purple-deep text-white px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          {searching && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Find
        </button>
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="rounded-full border border-brand-coral/40 bg-white hover:bg-brand-coral hover:text-white text-brand-coral px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Crosshair className="h-3.5 w-3.5" />
          )}
          Use My GPS
        </button>
      </div>

      {results.length > 0 && (
        <div className="rounded-2xl bg-white border border-brand-border divide-y divide-brand-border max-h-44 overflow-y-auto shadow-card">
          {results.map((item, idx) => (
            <button
              key={`${item.latitude}-${item.longitude}-${idx}`}
              type="button"
              onClick={() => applySuggestion(item)}
              className="w-full text-left px-3.5 py-2 text-xs font-semibold text-brand-ink hover:bg-brand-shell transition"
            >
              {item.displayName}
            </button>
          ))}
        </div>
      )}

      <div
        ref={mapContainerRef}
        className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-brand-border bg-brand-panel`}
      />
      <p className="text-[11px] font-semibold text-brand-muted">
        Click anywhere on the map or drag the coral pin to set your exact pickup/meetup spot.
      </p>
    </div>
  );
}
