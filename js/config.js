export const BABIA = {
  name: "Babia Góra",
  latitude: 49.5739,
  longitude: 19.5295,
  elevation: 1725,
  trailhead: {
    name: "Przełęcz Krowiarki",
    latitude: 49.5738,
    longitude: 19.5738
  },
  shelter: {
    name: "Markowe Szczawiny",
    latitude: 49.5872,
    longitude: 19.5461,
    elevation: 1180
  }
};

export const WEATHER_FIELDS = [
  "temperature_2m",
  "apparent_temperature",
  "precipitation_probability",
  "precipitation",
  "rain",
  "showers",
  "snowfall",
  "visibility",
  "wind_speed_10m",
  "wind_gusts_10m",
  "cloud_cover",
  "cloud_cover_low",
  "weather_code"
].join(",");

export const DEFAULT_SEARCH_RADIUS_KM = 25;
export const MAX_FORECAST_DAYS = 16;
export const MAX_TREKKING_WINDOW_HOURS = 6;

export const BIKE_TYPES = {
  gravel: { label: "gravel", speed: 16 },
  road: { label: "szosowy", speed: 22 },
  mtb: { label: "MTB", speed: 12 },
  ebike: { label: "e-bike", speed: 20 }
};
