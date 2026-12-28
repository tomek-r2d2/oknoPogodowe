const BABIA = {
  name: "Babia Góra",
  latitude: 49.5739,
  longitude: 19.5295,
  elevation: 1725,
  trailhead: { name: "Przełęcz Krowiarki", latitude: 49.5738, longitude: 19.5738 },
  shelter: { name: "Markowe Szczawiny", latitude: 49.5872, longitude: 19.5461, elevation: 1180 }
};

const WEATHER_FIELDS = [
  "temperature_2m",
  "apparent_temperature",
  "precipitation_probability",
  "precipitation",
  "wind_speed_10m",
  "cloud_cover",
  "cloud_cover_low",
  "weather_code"
].join(",");

const form = document.querySelector("#planner-form");
const statusMessage = document.querySelector("#status-message");
const submitButton = form.querySelector("button[type=submit]");
let forecastByDay = [];
let selectedCoordinates = BABIA;
let weatherMap;
let mapMarkers = [];
let routeLine;

const dateFormatter = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric" });
const weekdayFormatter = new Intl.DateTimeFormat("pl-PL", { weekday: "long" });

function localDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function dateParam(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function showStatus(message) {
  statusMessage.textContent = message;
  statusMessage.classList.add("visible");
}

function clearStatus() {
  statusMessage.textContent = "";
  statusMessage.classList.remove("visible");
}

async function geocode(place) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({ name: place, count: "1", language: "pl", format: "json" });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Nie udało się wyszukać lokalizacji.");
  const data = await response.json();
  if (!data.results || !data.results.length) throw new Error(`Nie znaleziono lokalizacji „${place}”. Spróbuj podać nazwę pobliskiej miejscowości.`);
  return data.results[0];
}

async function fetchForecast(point, from, to) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(point.latitude),
    longitude: String(point.longitude),
    elevation: String(point.elevation || 1000),
    hourly: WEATHER_FIELDS,
    daily: "sunrise,sunset",
    start_date: from,
    end_date: to,
    timezone: "Europe/Warsaw",
    wind_speed_unit: "kmh"
  });
  const response = await fetch(url);
  if (!response.ok) {
    if (response.status === 400) throw new Error("Prognoza nie jest dostępna dla wybranych dat. Open-Meteo udostępnia prognozę maksymalnie na 16 dni naprzód.");
    throw new Error("Serwis prognozy pogody jest chwilowo niedostępny. Spróbuj ponownie za chwilę.");
  }
  return response.json();
}

function scoreHour(hourly, index, activity) {
  const clouds = hourly.cloud_cover[index] ?? 100;
  const precipitation = hourly.precipitation_probability[index] ?? 100;
  const wind = hourly.wind_speed_10m[index] ?? 100;
  const temperature = hourly.apparent_temperature[index] ?? hourly.temperature_2m[index] ?? -20;
  const windScore = Math.max(0, 100 - Math.max(0, wind - 15) * 3);
  const coldScore = Math.max(0, 100 - Math.max(0, -temperature - 5) * 3);
  const weights = activity === "cycling"
    ? [0.1, 0.45, 0.35, 0.1]
    : activity === "trekking"
      ? [0.25, 0.35, 0.25, 0.15]
      : [0.42, 0.32, 0.18, 0.08];
  return Math.round((100 - clouds) * weights[0] + (100 - precipitation) * weights[1] + windScore * weights[2] + coldScore * weights[3]);
}

function scoreDay(data, date, activity) {
  const hourly = data.hourly;
  const indexes = hourly.time.map((time, index) => time.startsWith(date) && Number(time.slice(11, 13)) >= 8 && Number(time.slice(11, 13)) <= 16 ? index : -1).filter(index => index !== -1);
  if (!indexes.length) return null;
  const scores = indexes.map(index => scoreHour(hourly, index, activity));
  const bestIndex = indexes[scores.indexOf(Math.max(...scores))];
  const averageScore = Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  const dailyIndex = data.daily.time.indexOf(date);
  return {
    date,
    score: averageScore,
    bestHour: hourly.time[bestIndex],
    temperature: hourly.temperature_2m[bestIndex],
    apparentTemperature: hourly.apparent_temperature[bestIndex],
    wind: hourly.wind_speed_10m[bestIndex],
    cloud: hourly.cloud_cover[bestIndex],
    lowCloud: hourly.cloud_cover_low ? hourly.cloud_cover_low[bestIndex] : null,
    precipitationProbability: hourly.precipitation_probability[bestIndex],
    hourly,
    sunrise: dailyIndex >= 0 ? data.daily.sunrise[dailyIndex] : null,
    sunset: dailyIndex >= 0 ? data.daily.sunset[dailyIndex] : null
  };
}

function weatherAt(data, time) {
  const index = data.hourly.time.indexOf(time);
  if (index < 0) return null;
  return {
    temperature: data.hourly.temperature_2m[index],
    cloud: data.hourly.cloud_cover[index],
    lowCloud: data.hourly.cloud_cover_low ? data.hourly.cloud_cover_low[index] : null
  };
}

function formatDay(date) {
  return `${weekdayFormatter.format(localDate(date))}, ${dateFormatter.format(localDate(date))}`;
}

function formatShortDay(date) {
  return new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short" }).format(localDate(date));
}

function conditionsLabel(score) {
  if (score >= 70) return "Dobre okno na widoki";
  if (score >= 45) return "Warunki zmienne";
  return "Trudne warunki — rozważ zmianę planu";
}

function scoreColor(score) {
  if (score >= 70) return "#4a9b70";
  if (score >= 45) return "#d3a444";
  return "#c26455";
}

function setActiveDay(date) {
  const day = forecastByDay.find(item => item.date === date);
  if (!day) return;
  document.querySelector("#map-day").value = date;
  document.querySelectorAll(".day-row").forEach(row => row.classList.toggle("selected", row.dataset.date === date));
  renderChart(day);
  renderMap(day);
}

function renderDays() {
  const list = document.querySelector("#day-list");
  const select = document.querySelector("#map-day");
  list.replaceChildren();
  select.replaceChildren();
  forecastByDay.forEach(day => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "day-row";
    row.dataset.date = day.date;
    row.innerHTML = `<span class="day-label">${formatShortDay(day.date)}</span><span class="day-bar-track"><span class="day-bar" style="display:block;width:${day.score}%;background:${scoreColor(day.score)}"></span></span><span class="day-score">${day.score}/100</span>`;
    row.addEventListener("click", () => setActiveDay(day.date));
    list.append(row);
    const option = document.createElement("option");
    option.value = day.date;
    option.textContent = formatShortDay(day.date);
    select.append(option);
  });
  select.onchange = () => setActiveDay(select.value);
}

function renderSummary(day, forecast) {
  document.querySelector("#best-date").textContent = formatDay(day.date);
  document.querySelector("#best-description").textContent = `${conditionsLabel(day.score)} · najlepsza pora około ${day.bestHour.slice(11, 16)}`;
  document.querySelector("#best-score").textContent = `${day.score}/100`;
  document.querySelector("#score-fill").style.width = `${day.score}%`;
  document.querySelector("#view-chance").innerHTML = `${Math.max(0, 100 - day.cloud)}<small>%</small>`;
  document.querySelector("#view-description").textContent = day.cloud < 35 ? "Niewielkie zachmurzenie w prognozie" : "Zachmurzenie może ograniczyć widoki";
  if (day.shelter && day.shelter.cloud >= 65 && day.cloud <= 35) {
    document.querySelector("#view-description").textContent = "Możliwa inwersja — szczyt pogodniejszy niż schronisko";
  }
  document.querySelector("#summit-weather").innerHTML = `${Math.round(day.temperature)} °C <span>·</span> wiatr ${Math.round(day.wind)} km/h`;
  const originName = document.querySelector("#origin").value.trim();
  const destinationName = selectedCoordinates.name;
  document.querySelector("#drive-description").textContent = `${originName} → ${destinationName === BABIA.name ? BABIA.trailhead.name : destinationName}`;
  document.querySelector(".summary-card:nth-child(3) .card-topline span:first-child").textContent = document.querySelector("#activity").value === "cycling" ? "DOJAZD DO STARTU" : "DOJAZD DO SZLAKU";
  document.querySelector(".altitude-tag").textContent = `${destinationName === BABIA.name ? "DIABLAK" : destinationName.toLocaleUpperCase("pl-PL")} · ${selectedCoordinates.elevation.toLocaleString("pl-PL")} m`;
  document.querySelector("#drive-time").innerHTML = "—<small> h</small>";
  if (forecast.routeHours != null) {
    const hours = Math.floor(forecast.routeHours);
    const minutes = Math.round((forecast.routeHours - hours) * 60);
    document.querySelector("#drive-time").innerHTML = `${hours}<small> h ${String(minutes).padStart(2, "0")} min</small>`;
  }
  const target = destinationName === BABIA.name ? BABIA.trailhead : selectedCoordinates;
  document.querySelector("#directions-link").href = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${forecast.origin.latitude}%2C${forecast.origin.longitude}%3B${target.latitude}%2C${target.longitude}`;
  const cameraSearch = encodeURIComponent(`kamery online ${destinationName}`);
  document.querySelectorAll(".camera-card .source-link").forEach((link, index) => {
    link.href = `https://www.google.com/search?q=${cameraSearch}`;
    link.textContent = index === 0 ? `Znajdź kamery w ${destinationName} ↗` : `Więcej kamer w okolicy ↗`;
  });
  document.querySelector(".safety-links .secondary-link").hidden = destinationName !== BABIA.name;
  if (destinationName !== BABIA.name || document.querySelector("#activity").value === "cycling") {
    document.querySelector(".route-card .section-heading h3").textContent = destinationName !== BABIA.name ? "Plan dojścia" : "Trasa rowerowa";
    document.querySelector("#timeline").innerHTML = '<div class="chart-empty">Dla wybranej aktywności lub lokalizacji nie mamy zweryfikowanej trasy i czasów przejścia. Sprawdź mapę i oficjalne informacje lokalne.</div>';
  } else {
    document.querySelector(".route-card .section-heading h3").textContent = "Droga na szczyt";
    document.querySelector("#timeline").innerHTML = '<div class="timeline-item"><span class="timeline-time">09:00</span><span class="timeline-dot"></span><span class="timeline-copy"><b>Kraków → Krowiarki</b><small>Samochodem · czas dojazdu zależny od ruchu</small></span></div><div class="timeline-item"><span class="timeline-time">11:30</span><span class="timeline-dot"></span><span class="timeline-copy"><b>Start szlakiem z przełęczy</b><small>Warunki zimowe mogą wydłużyć przejście</small></span></div><div class="timeline-item"><span class="timeline-time">15:30</span><span class="timeline-dot summit-dot"></span><span class="timeline-copy"><b>Diablak · 1 725 m</b><small id="sunset-note">Sprawdź godzinę zachodu słońca i komunikaty GOPR.</small></span></div><div class="timeline-item"><span class="timeline-time">↘</span><span class="timeline-dot end-dot"></span><span class="timeline-copy"><b>Powrót do Krowiarek</b><small>Po zmroku tylko z odpowiednim sprzętem i doświadczeniem.</small></span></div>';
    document.querySelector("#timeline .timeline-copy b").textContent = `${originName} → Krowiarki`;
    if (day.sunset) {
      const sunset = day.sunset.slice(11, 16);
      const sunsetMinutes = Number(sunset.slice(0, 2)) * 60 + Number(sunset.slice(3, 5));
      document.querySelector("#sunset-note").textContent = sunsetMinutes <= 16 * 60
        ? `UWAGA: zachód słońca około ${sunset}. Szczyt o 15:30 jest bardzo późno — rozważ wcześniejszy start lub krótszą trasę.`
        : `Zachód słońca około ${sunset}. Zaplanuj zejście z odpowiednim zapasem światła.`;
    }
  }
}

function renderChart(day) {
  const container = document.querySelector("#forecast-chart");
  const hours = day.hourly;
  const indexes = hours.time.map((time, index) => time.startsWith(day.date) && [8, 10, 12, 14, 16].includes(Number(time.slice(11, 13))) ? index : -1).filter(index => index !== -1);
  if (!indexes.length) {
    container.innerHTML = '<div class="chart-empty">Brak prognozy godzinowej dla wybranego dnia.</div>';
    return;
  }
  container.innerHTML = indexes.map(index => {
    const cloud = Math.max(0, Math.min(100, hours.cloud_cover[index] ?? 100));
    const temp = hours.temperature_2m[index];
    const marker = Math.max(2, Math.min(96, ((temp + 20) / 50) * 100));
    return `<div class="chart-row"><span class="chart-time">${hours.time[index].slice(11, 16)}</span><span class="chart-track"><span class="cloud-bar" style="width:${cloud}%"></span><span class="temp-dot-marker" style="left:${marker}%"></span></span><span class="chart-reading">${Math.round(temp)}°</span></div>`;
  }).join("");
}

function initMap() {
  if (!window.L || weatherMap) return;
  weatherMap = L.map("weather-map", { zoomControl: true, scrollWheelZoom: false }).setView([BABIA.latitude, BABIA.longitude], 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(weatherMap);
}

function renderMap(day) {
  initMap();
  if (!weatherMap) {
    document.querySelector("#map-caption").textContent = "Mapa chwilowo niedostępna. Sprawdź połączenie z internetem.";
    return;
  }
  mapMarkers.forEach(marker => marker.remove());
  mapMarkers = [];
  if (routeLine) routeLine.remove();

  const isBabia = selectedCoordinates.name === BABIA.name;
  const points = isBabia
    ? [
      { ...BABIA.trailhead, elevation: 1012, temperature: day.trailhead ? day.trailhead.temperature : day.temperature, cloud: day.trailhead ? day.trailhead.cloud : day.cloud, name: "Przełęcz Krowiarki" },
      { ...BABIA.shelter, temperature: day.shelter ? day.shelter.temperature : day.temperature, cloud: day.shelter ? day.shelter.cloud : day.cloud },
      { ...BABIA, temperature: day.temperature, cloud: day.cloud, name: "Diablak · 1 725 m" }
    ]
    : [{ ...selectedCoordinates, temperature: day.temperature, cloud: day.cloud, name: selectedCoordinates.name }];

  points.forEach(point => {
    const color = scoreColor(Math.max(0, 100 - point.cloud));
    const marker = L.circleMarker([point.latitude, point.longitude], { radius: 9, color: "#fff", weight: 3, fillColor: color, fillOpacity: 1 }).addTo(weatherMap);
    marker.bindPopup(`<b>${point.name}</b><br>${point.elevation || "—"} m · ${Math.round(point.temperature)} °C<br>Zachmurzenie: ${Math.round(point.cloud)}%`);
    mapMarkers.push(marker);
  });
  if (isBabia) {
    routeLine = L.polyline(points.map(point => [point.latitude, point.longitude]), { color: "#567c61", weight: 3, opacity: .85, dashArray: "5 7" }).addTo(weatherMap);
    weatherMap.fitBounds(routeLine.getBounds(), { padding: [30, 30] });
    document.querySelector("#map-caption").textContent = `Przełęcz Krowiarki → Markowe Szczawiny → Diablak · prognoza: ${formatShortDay(day.date)}`;
  } else {
    weatherMap.setView([selectedCoordinates.latitude, selectedCoordinates.longitude], 10);
    document.querySelector("#map-caption").textContent = `Prognoza dla ${selectedCoordinates.name} · trasa piesza nie jest jeszcze dostępna dla tej lokalizacji.`;
  }
}

async function fetchDrivingTime(origin, destination) {
  const url = new URL(`https://router.project-osrm.org/route/v1/driving/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`);
  url.search = new URLSearchParams({ overview: "false" });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Nie udało się obliczyć czasu dojazdu.");
  const data = await response.json();
  if (!data.routes || !data.routes.length) throw new Error("Nie znaleziono trasy samochodowej dla tych lokalizacji.");
  return data.routes[0].duration / 3600;
}

async function planTrip(event) {
  event.preventDefault();
  clearStatus();
  const from = document.querySelector("#date-from").value;
  const to = document.querySelector("#date-to").value;
  if (!from || !to || from > to) {
    showStatus("Wybierz prawidłowy zakres dat — data początkowa nie może być późniejsza niż końcowa.");
    return;
  }
  const first = localDate(from);
  const last = localDate(to);
  const days = Math.round((last - first) / 86400000) + 1;
  if (days > 16) {
    showStatus("Wybierz zakres do 16 dni — taki horyzont prognozy udostępnia bezpłatny serwis pogodowy.");
    return;
  }

  const originName = document.querySelector("#origin").value.trim();
  const destinationName = document.querySelector("#destination").value.trim();
  if (!originName || !destinationName) {
    showStatus("Wpisz miejsce wyjazdu i cel podróży.");
    return;
  }
  submitButton.disabled = true;
  submitButton.querySelector("span:first-child").textContent = "Szukam…";
  document.querySelector("#best-date").textContent = "Szukam prognozy…";
  try {
    const destination = destinationName.toLocaleLowerCase("pl-PL").includes("babia") ? BABIA : await geocode(destinationName);
    selectedCoordinates = destination.name === BABIA.name
      ? BABIA
      : { ...destination, name: `${destination.name}${destination.admin1 ? `, ${destination.admin1}` : ""}`, elevation: destination.elevation || 1000 };
    const origin = await geocode(originName);
    const forecastPoints = selectedCoordinates.name === BABIA.name ? [BABIA, BABIA.shelter, BABIA.trailhead] : [selectedCoordinates];
    const forecastData = await Promise.all(forecastPoints.map(point => fetchForecast(point, from, to)));
    let routeHours = null;
    try {
      const driveDestination = selectedCoordinates.name === BABIA.name ? BABIA.trailhead : selectedCoordinates;
      routeHours = await fetchDrivingTime(origin, driveDestination);
    } catch (routeError) {
      showStatus(`${routeError.message} Prognoza pogody jest dostępna.`);
    }

    const activity = document.querySelector("#activity").value;
    forecastByDay = forecastData[0].daily.time.map(date => {
      const summit = scoreDay(forecastData[0], date, activity);
      if (summit && forecastData[1]) summit.shelter = weatherAt(forecastData[1], summit.bestHour);
      if (summit && forecastData[2]) summit.trailhead = weatherAt(forecastData[2], summit.bestHour);
      return summit;
    }).filter(Boolean);
    if (!forecastByDay.length) throw new Error("Brak prognozy dla wybranego zakresu dat.");
    const bestDay = forecastByDay.reduce((best, day) => day.score > best.score ? day : best, forecastByDay[0]);
    document.querySelector("#period-label").textContent = `${formatShortDay(from)} — ${formatShortDay(to)} ${localDate(to).getFullYear()}`;
    const heading = document.querySelector(".results-heading h2");
    heading.replaceChildren(document.createTextNode(`${selectedCoordinates.name} `));
    const altitude = document.createElement("span");
    altitude.className = "heading-muted";
    altitude.textContent = `· ${selectedCoordinates.elevation.toLocaleString("pl-PL")} m`;
    heading.append(altitude);
    renderDays();
    renderSummary(bestDay, { routeHours, origin });
    renderMap(bestDay);
    setActiveDay(bestDay.date);
  } catch (error) {
    showStatus(error.message || "Nie udało się pobrać prognozy. Sprawdź połączenie i spróbuj ponownie.");
  } finally {
    submitButton.disabled = false;
    submitButton.querySelector("span:first-child").textContent = "Szukaj okna";
  }
}

form.addEventListener("submit", planTrip);

initMap();
planTrip(new Event("submit"));
