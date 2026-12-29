import { BIKE_TYPES, MAX_TREKKING_WINDOW_HOURS } from "./config.js";
import { weatherSummary } from "./weather.js";

const dateFormatter = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "long",
  year: "numeric"
});
const weekdayFormatter = new Intl.DateTimeFormat("pl-PL", { weekday: "long" });
const shortDateFormatter = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "short"
});

export function localDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function formatDay(dateString) {
  const date = localDate(dateString);
  return `${weekdayFormatter.format(date)}, ${dateFormatter.format(date)}`;
}

export function formatShortDay(dateString) {
  return shortDateFormatter.format(localDate(dateString));
}

export function scoreHour(hourly, index, activity) {
  const clouds = hourly.cloud_cover[index] ?? 100;
  const precipitation = hourly.precipitation_probability[index] ?? 100;
  const wind = hourly.wind_speed_10m[index] ?? 100;
  const temperature = hourly.apparent_temperature[index] ?? hourly.temperature_2m[index] ?? -20;
  const windScore = Math.max(0, 100 - Math.max(0, wind - 15) * 3);
  const coldScore = Math.max(0, 100 - Math.max(0, -temperature - 5) * 3);
  const weights = activity === "cycling"
    ? [0.08, 0.38, 0.34, 0.2]
    : [0.27, 0.3, 0.22, 0.21];

  return Math.round(
    (100 - clouds) * weights[0]
    + (100 - precipitation) * weights[1]
    + windScore * weights[2]
    + coldScore * weights[3]
  );
}

export function scoreDay(data, date, options) {
  const { hourly, daily } = data;
  const dailyIndex = daily.time.indexOf(date);
  const sunrise = dailyIndex >= 0 ? daily.sunrise[dailyIndex] : null;
  const sunset = dailyIndex >= 0 ? daily.sunset[dailyIndex] : null;
  const sunriseMinutes = sunrise
    ? Number(sunrise.slice(11, 13)) * 60 + Number(sunrise.slice(14, 16))
    : 7 * 60;
  const sunriseHour = Math.ceil(sunriseMinutes / 60);
  const sunsetMinutes = sunset
    ? Number(sunset.slice(11, 13)) * 60 + Number(sunset.slice(14, 16))
    : 18 * 60;
  const rideHours = options.ride
    ? options.ride.distance / BIKE_TYPES[options.ride.type].speed
    : null;
  if (rideHours != null && rideHours > options.activityHours) return null;

  const expectedTrekHours = options.babiaTrek ? MAX_TREKKING_WINDOW_HOURS : options.activityHours;
  if (expectedTrekHours > options.activityHours) return null;
  const durationHours = rideHours || expectedTrekHours;
  const durationSteps = Math.max(1, Math.ceil(durationHours));
  const indexes = hourly.time.map((time, index) => {
    if (!time.startsWith(date)) return -1;
    const hour = Number(time.slice(11, 13));
    return hour >= sunriseHour && (hour + durationHours) * 60 <= sunsetMinutes - 30
      ? index
      : -1;
  }).filter(index => index !== -1);

  const windows = indexes.map(startIndex => {
    const startHour = Number(hourly.time[startIndex].slice(11, 13));
    const window = Array.from({ length: durationSteps }, (_, step) =>
      hourly.time.findIndex(time =>
        time === `${date}T${String(startHour + step).padStart(2, "0")}:00`
      )
    );
    if (window.some(index => index < 0)) return null;

    const scores = window.map(index =>
      scoreHour(hourly, index, options.activity)
    );
    return {
      startIndex,
      window,
      score: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
    };
  }).filter(Boolean);

  const bestWindow = windows.reduce(
    (best, window) => !best || window.score > best.score ? window : best,
    null
  );
  const fallbackIndex = hourly.time.findIndex(time =>
    time.startsWith(date) && Number(time.slice(11, 13)) >= sunriseHour
  );
  const selectedWindow = bestWindow || (fallbackIndex >= 0
    ? {
      startIndex: fallbackIndex,
      window: [fallbackIndex],
      score: Math.min(
        scoreHour(hourly, fallbackIndex, options.activity),
        25
      )
    }
    : null);
  if (!selectedWindow) return null;

  const bestHour = hourly.time[selectedWindow.startIndex];
  const endMinutes = Number(bestHour.slice(11, 13)) * 60 + Math.round(durationHours * 60);
  const routeEndTime = `${String(Math.floor(endMinutes / 60) % 24).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
  const average = field => selectedWindow.window.reduce(
    (sum, index) => sum + (hourly[field][index] ?? 0),
    0
  ) / selectedWindow.window.length;
  const maximum = field => Math.max(...selectedWindow.window.map(index =>
    hourly[field]?.[index] ?? 0
  ));
  const temperatures = selectedWindow.window
    .map(index => hourly.temperature_2m[index])
    .filter(Number.isFinite);
  const weatherDetails = selectedWindow.window.map(index =>
    weatherSummary(hourly, index)
  );
  const precipitationTypes = Array.from(new Set(
    weatherDetails
      .map(details => details.precipitationType)
      .filter(type => type !== "Brak opadów")
  ));
  const weatherPhenomena = Array.from(new Set(
    weatherDetails.flatMap(details => details.phenomena)
  ));

  return {
    date,
    score: selectedWindow.score,
    bestHour,
    routeEndTime,
    durationHours,
    daylightFit: Boolean(bestWindow),
    rideHours,
    rideType: options.ride ? options.ride.type : null,
    rideDistance: options.ride ? options.ride.distance : null,
    activity: options.activity,
    activityHours: options.activityHours,
    temperature: average("temperature_2m"),
    temperatureMin: temperatures.length ? Math.min(...temperatures) : null,
    temperatureMax: temperatures.length ? Math.max(...temperatures) : null,
    apparentTemperature: average("apparent_temperature"),
    wind: maximum("wind_speed_10m"),
    windGusts: maximum("wind_gusts_10m"),
    cloud: average("cloud_cover"),
    lowCloud: hourly.cloud_cover_low ? average("cloud_cover_low") : null,
    precipitation: selectedWindow.window.reduce(
      (sum, index) => sum + (hourly.precipitation?.[index] ?? 0),
      0
    ),
    precipitationType: precipitationTypes.join(", ") || "Brak opadów",
    precipitationProbability: maximum("precipitation_probability"),
    weatherPhenomena,
    hourly,
    sunrise,
    sunset
  };
}

export function weatherAt(data, time) {
  const index = data.hourly.time.indexOf(time);
  if (index < 0) return null;

  return {
    temperature: data.hourly.temperature_2m[index],
    cloud: data.hourly.cloud_cover[index],
    lowCloud: data.hourly.cloud_cover_low ? data.hourly.cloud_cover_low[index] : null
  };
}

export function conditionsLabel(score, activity) {
  if (score >= 70) return activity === "trekking" ? "Dobre okno na widoki" : "Dobre warunki na aktywność";
  if (score >= 45) return "Warunki zmienne";
  return "Trudne warunki — rozważ zmianę planu";
}

export function scoreColor(score) {
  if (score >= 70) return "#4a9b70";
  if (score >= 45) return "#d3a444";
  return "#c26455";
}
