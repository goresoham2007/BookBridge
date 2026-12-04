import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, ExternalLink, MapPin } from 'lucide-react';

function calcDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function createBookPinIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#EE5D6C;border:3px solid #FFFFFF;box-shadow:0 4px 12px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#FFFFFF;"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function createUserLiveIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:20px;height:20px;border-radius:9999px;background:#7165D4;border:3px solid #FFFFFF;box-shadow:0 0 0 6px rgba(135,124,224,0.3);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);
}

export default function BookMapViewer({
  books = [],
  heightClass = 'h-80',
  enableLiveTracking = true,
  autoStartTracking = false,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const liveLayerRef = useRef(null);
  const watchIdRef = useRef(null);

  const [tracking, setTracking] = useState(autoStartTracking);
  const [userPos, setUserPos] = useState(null);
  const [geoError, setGeoError] = useState('');

  const mappableBooks = useMemo(
    () =>
      books.filter(
        (b) =>
          typeof b?.latitude === 'number' &&
          typeof b?.longitude === 'number' &&
          !Number.isNaN(b.latitude) &&
          !Number.isNaN(b.longitude)
      ),
    [books]
  );

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialCenter = mappableBooks[0]
      ? [mappableBooks[0].latitude, mappableBooks[0].longitude]
      : [19.076, 72.8777];

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: mappableBooks.length === 1 ? 14 : 6,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    liveLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      liveLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (mappableBooks.length === 0) return;

    const bounds = [];
    mappableBooks.forEach((b) => {
      const marker = L.marker([b.latitude, b.longitude], { icon: createBookPinIcon() });
      const popupHtml = `
        <div style="min-width:160px;font-family:Nunito,sans-serif;">
          <p style="font-weight:800;margin:0 0 2px;font-size:13px;">${escapeHtml(b.title)}</p>
          <p style="margin:0 0 4px;font-size:11px;color:#7A716A;">${escapeHtml(b.author || '')}</p>
          <p style="margin:0 0 6px;font-size:11px;font-weight:700;">${escapeHtml(
            b.area ? `${b.area}, ${b.city}` : b.city
          )}</p>
          <a href="/books/${encodeURIComponent(b.slug || b.id)}" style="color:#EE5D6C;font-weight:800;font-size:11px;text-decoration:none;">Open Book →</a>
        </div>
      `;
      marker.bindPopup(popupHtml);
      marker.addTo(layer);
      bounds.push([b.latitude, b.longitude]);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36] });
    }
  }, [mappableBooks]);

  useEffect(() => {
    if (!tracking) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      liveLayerRef.current?.clearLayers();
      return;
    }

    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported in this browser.');
      setTracking(false);
      return;
    }

    setGeoError('');
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setGeoError('Unable to access live GPS location.');
        setTracking(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [tracking]);

  useEffect(() => {
    const map = mapRef.current;
    const liveLayer = liveLayerRef.current;
    if (!map || !liveLayer) return;

    liveLayer.clearLayers();
    if (!userPos) return;

    L.marker([userPos.lat, userPos.lng], { icon: createUserLiveIcon() })
      .bindPopup('Your live GPS position')
      .addTo(liveLayer);

    if (mappableBooks.length === 1) {
      const target = mappableBooks[0];
      L.polyline(
        [
          [userPos.lat, userPos.lng],
          [target.latitude, target.longitude],
        ],
        { color: '#7165D4', weight: 3, dashArray: '6, 8' }
      ).addTo(liveLayer);
      map.fitBounds(
        [
          [userPos.lat, userPos.lng],
          [target.latitude, target.longitude],
        ],
        { padding: [40, 40] }
      );
    }
  }, [userPos, mappableBooks]);

  const singleTarget = mappableBooks.length === 1 ? mappableBooks[0] : null;
  const liveDistanceKm =
    singleTarget && userPos
      ? calcDistanceKm(userPos.lat, userPos.lng, singleTarget.latitude, singleTarget.longitude)
      : null;

  return (
    <div className="space-y-2.5 rounded-card border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-brand-ink dark:text-[#F5EFE7]">
          <MapPin className="h-4 w-4 text-brand-coral" />
          <span>
            {singleTarget
              ? `Pickup Location: ${singleTarget.area ? `${singleTarget.area}, ` : ''}${singleTarget.city}`
              : `${mappableBooks.length} Book${mappableBooks.length === 1 ? '' : 's'} on Map`}
          </span>
          {liveDistanceKm !== null && (
            <span className="rounded-full bg-brand-purple-soft text-brand-purple-deep px-2.5 py-0.5 text-[11px] font-extrabold">
              {liveDistanceKm < 1
                ? `${Math.round(liveDistanceKm * 1000)} m away`
                : `${liveDistanceKm.toFixed(1)} km away`}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {enableLiveTracking && (
            <button
              type="button"
              onClick={() => setTracking((prev) => !prev)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-extrabold inline-flex items-center gap-1.5 transition ${
                tracking
                  ? 'bg-brand-purple text-white shadow-card'
                  : 'bg-white dark:bg-[#211E2B] border border-brand-border text-brand-ink dark:text-white'
              }`}
            >
              <Navigation className="h-3.5 w-3.5" />
              {tracking ? 'Live Tracking On' : 'Track Live Location'}
            </button>
          )}

          {singleTarget && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${singleTarget.latitude},${singleTarget.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white px-3.5 py-1.5 text-[11px] font-extrabold inline-flex items-center gap-1"
            >
              Directions <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {geoError && <p className="text-[11px] font-bold text-brand-coral">{geoError}</p>}

      {mappableBooks.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#211E2B] border border-brand-border p-6 text-center text-xs font-semibold text-brand-muted">
          Exact map coordinates are not available for these listings yet.
        </div>
      ) : (
        <div
          ref={mapContainerRef}
          className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-brand-border bg-brand-panel`}
        />
      )}
    </div>
  );
}
