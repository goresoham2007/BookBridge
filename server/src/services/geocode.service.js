import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const NOMINATIM_HEADERS = {
  'User-Agent': 'BookBridge/1.0 (contact@bookbridge.org)',
  Accept: 'application/json',
};

function parseAddressParts(addr = {}) {
  const city =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.state_district ||
    addr.county ||
    addr.state ||
    '';
  const area =
    addr.suburb ||
    addr.neighbourhood ||
    addr.quarter ||
    addr.city_district ||
    addr.road ||
    '';
  const pincode = addr.postcode ? String(addr.postcode).replace(/\s+/g, '').slice(0, 8) : '';
  return { city, area, pincode };
}

export async function geocodeAddress(query) {
  const clean = String(query || '').trim();
  if (clean.length < 2) {
    throw new AppError('Enter at least 2 characters to search locations', 400, 'QUERY_TOO_SHORT');
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      clean
    )}&format=jsonv2&addressdetails=1&limit=5`;
    const res = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(4500),
    });

    if (res.ok) {
      const items = await res.json();
      if (Array.isArray(items) && items.length > 0) {
        return items.map((item) => {
          const { city, area, pincode } = parseAddressParts(item.address);
          return {
            displayName: item.display_name,
            city: city || clean,
            area,
            pincode,
            latitude: Number(item.lat),
            longitude: Number(item.lon),
          };
        });
      }
    }
  } catch {
    // Fall back to curated city table if Nominatim is unreachable
  }

  const dbMatches = await prisma.location.findMany({
    where: {
      isActive: true,
      OR: [
        { city: { contains: clean, mode: 'insensitive' } },
        { state: { contains: clean, mode: 'insensitive' } },
      ],
    },
    take: 5,
  });

  return dbMatches.map((loc) => ({
    displayName: `${loc.city}, ${loc.state}, ${loc.country}`,
    city: loc.city,
    area: '',
    pincode: loc.pincodePrefix || '',
    latitude: loc.latitude,
    longitude: loc.longitude,
  }));
}

export async function reverseGeocodeCoords(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (
    Number.isNaN(latitude) ||
    Number.isNaN(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new AppError('Invalid latitude or longitude', 400, 'INVALID_COORDINATES');
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}&format=jsonv2&addressdetails=1`;
    const res = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const item = await res.json();
      if (item && item.display_name) {
        const { city, area, pincode } = parseAddressParts(item.address);
        return {
          displayName: item.display_name,
          city,
          area,
          pincode,
          latitude,
          longitude,
        };
      }
    }
  } catch {
    // Return coordinates cleanly even if reverse lookup fails offline
  }

  return {
    displayName: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
    city: '',
    area: '',
    pincode: '',
    latitude,
    longitude,
  };
}
