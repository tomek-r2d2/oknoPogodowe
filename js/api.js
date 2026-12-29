import { MAX_FORECAST_DAYS, WEATHER_FIELDS } from "./config.js";
import { normalizeNearbyPlaces } from "./locations.js";

const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter"
];

export async function geocode(place) {
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search = new URLSearchParams({
      name: place,
      count: "1",
      language: "pl",
      format: "json"
    });

    const response = await fetch(url);
    if (!response.ok) throw new Error("Geocoding response failed");

    const data = await response.json();
    if (data.results?.length) return data.results[0];
  } catch (_) {
    // Try the independent OpenStreetMap geocoder below.
  }

  const fallbackUrl = new URL("https://nominatim.openstreetmap.org/search");
  fallbackUrl.search = new URLSearchParams({
    q: place,
    format: "json",
    limit: "1",
    addressdetails: "1",
    "accept-language": "pl"
  });

  const response = await fetch(fallbackUrl);
  if (!response.ok) throw new Error("Nie udało się wyszukać lokalizacji.");

  const data = await response.json();
  if (!data.length) {
    throw new Error(`Nie znaleziono lokalizacji „${place}”. Spróbuj podać nazwę pobliskiej miejscowości.`);
  }

  return {
    name: data[0].name || data[0].display_name,
    latitude: Number(data[0].lat),
    longitude: Number(data[0].lon),
    elevation: undefined,
    country: data[0].address?.country,
    admin1: data[0].address?.state
  };
}

export async function fetchForecast(point, from, to) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  const params = {
    latitude: String(point.latitude),
    longitude: String(point.longitude),
    hourly: WEATHER_FIELDS,
    daily: "sunrise,sunset",
    start_date: from,
    end_date: to,
    timezone: "Europe/Warsaw",
    wind_speed_unit: "kmh"
  };

  if (Number.isFinite(point.elevation)) params.elevation = String(point.elevation);
  url.search = new URLSearchParams(params);

  const response = await fetch(url);
  if (!response.ok) {
    if (response.status === 400) {
      throw new Error(`Prognoza nie jest dostępna dla wybranych dat. Open-Meteo udostępnia prognozę maksymalnie na ${MAX_FORECAST_DAYS} dni naprzód.`);
    }
    throw new Error("Serwis prognozy pogody jest chwilowo niedostępny. Spróbuj ponownie za chwilę.");
  }

  return response.json();
}

export async function fetchNearbyHikingPlaces(origin, radiusKm) {
  const radiusMeters = Math.round(radiusKm * 1000);
  const query = `[out:json][timeout:25];(nwr(around:${radiusMeters},${origin.latitude},${origin.longitude})[name][natural~"^(peak|hill)$"];nwr(around:${radiusMeters},${origin.latitude},${origin.longitude})[name][tourism~"^(viewpoint|alpine_hut)$"];);out center tags;`;
  const data = await fetchOverpass(query, "Nie udało się wyszukać nazwanych miejsc trekkingowych");
  return normalizeNearbyPlaces(data.elements || [], origin);
}

export async function fetchNearbyPlaceDetails(place) {
  const query = `[out:json][timeout:20];relation(around:750,${place.latitude},${place.longitude})[route=hiking]->.hiking;(way(around:5000,${place.latitude},${place.longitude})[natural=mountain_range];relation(around:5000,${place.latitude},${place.longitude})[natural=mountain_range];)->.ranges;.hiking out body center;.ranges out tags center;way(r.hiking)->.routeWays;.routeWays out geom;`;
  const data = await fetchOverpass(query, "Nie udało się pobrać informacji o szlakach OpenStreetMap");
  return data.elements || [];
}

async function fetchOverpass(query, errorMessage) {
  let lastStatus = null;

  for (const url of OVERPASS_URLS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ data: query }),
        signal: controller.signal
      });
      if (response.ok) return response.json();
      lastStatus = response.status;
    } catch (_) {
      lastStatus = null;
    } finally {
      clearTimeout(timeout);
    }
  }

  const suffix = lastStatus ? ` (ostatni serwer HTTP ${lastStatus})` : "";
  throw new Error(`${errorMessage}${suffix}. Spróbuj ponownie za chwilę lub wpisz konkretny szczyt.`);
}

export async function fetchDrivingTime(origin, destination) {
  const url = createDrivingRouteUrl(origin, destination);
  url.search = new URLSearchParams({ overview: "false" });

  const response = await fetch(url);
  if (!response.ok) throw new Error("Nie udało się obliczyć czasu dojazdu.");

  const data = await response.json();
  if (!data.routes || !data.routes.length) {
    throw new Error("Nie znaleziono trasy samochodowej dla tych lokalizacji.");
  }

  return {
    durationHours: data.routes[0].duration / 3600,
    distanceKm: data.routes[0].distance / 1000
  };
}

export async function fetchDrivingRoute(origin, destination) {
  const url = createDrivingRouteUrl(origin, destination);
  url.search = new URLSearchParams({ overview: "full", geometries: "geojson" });

  const response = await fetch(url);
  if (!response.ok) throw new Error("Nie udało się pobrać przebiegu dojazdu.");

  const data = await response.json();
  if (!data.routes || !data.routes.length || !data.routes[0].geometry?.coordinates) {
    throw new Error("Serwis tras nie zwrócił przebiegu dojazdu.");
  }

  return {
    coordinates: data.routes[0].geometry.coordinates,
    distanceKm: data.routes[0].distance / 1000,
    durationHours: data.routes[0].duration / 3600
  };
}

function createDrivingRouteUrl(origin, destination) {
  const route = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
  return new URL(`https://router.project-osrm.org/route/v1/driving/${route}`);
}
