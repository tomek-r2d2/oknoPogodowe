import { BABIA, BIKE_TYPES } from "./config.js";
import { elevationText, locationLabel } from "./locations.js";
import { conditionsLabel, formatDay, formatShortDay, scoreColor } from "./scoring.js";

export function renderDays(forecastByDay, onSelect) {
  const list = document.querySelector("#day-list");
  const select = document.querySelector("#map-day");
  list.replaceChildren();
  select.replaceChildren();

  const header = document.createElement("div");
  header.className = "day-table-header";
  header.setAttribute("aria-hidden", "true");
  ["DZIEŃ / OKNO", "TEMP.", "OPADY", "WIATR", "WIDOKI", "OCENA"].forEach(text => {
    const column = document.createElement("span");
    column.textContent = text;
    header.append(column);
  });
  list.append(header);

  forecastByDay.forEach(day => {
    const metrics = dayWeatherMetrics(day);
    const row = document.createElement("button");
    row.type = "button";
    row.className = "day-row";
    row.dataset.date = day.date;
    const phenomenaLabel = day.weatherPhenomena?.length
      ? ` Zjawiska: ${day.weatherPhenomena.join(", ")}.`
      : "";
    row.setAttribute(
      "aria-label",
      `${formatDay(day.date)}. Okno ${day.bestHour.slice(11, 16)}–${day.routeEndTime}. ${metrics.map(metric =>
        `${metric.label}: ${metric.value}, ${metric.detail}`
      ).join(". ")}.${phenomenaLabel} Ocena ${day.score} na 100.`
    );

    const primary = document.createElement("span");
    primary.className = "day-primary";
    const label = document.createElement("span");
    label.className = "day-label";
    label.textContent = formatShortDay(day.date);
    const window = document.createElement("span");
    window.className = "day-window";
    window.textContent = `${day.bestHour.slice(11, 16)}–${day.routeEndTime}`;
    primary.append(label, window);

    const metricGrid = document.createElement("span");
    metricGrid.className = "day-metrics";
    metrics.forEach(metric => {
      const cell = document.createElement("span");
      cell.className = `day-metric day-metric-${metric.name}`;
      const heading = document.createElement("span");
      heading.className = "day-metric-label";
      heading.textContent = metric.label;
      const value = document.createElement("strong");
      value.className = "day-metric-value";
      value.textContent = metric.value;
      const detail = document.createElement("small");
      detail.className = "day-metric-detail";
      detail.textContent = metric.detail;
      cell.append(heading, value, detail);
      metricGrid.append(cell);
    });

    const scoreCell = document.createElement("span");
    scoreCell.className = "day-score-cell";
    const score = document.createElement("span");
    score.className = "day-score";
    score.textContent = `${day.score}/100`;
    const barTrack = document.createElement("span");
    barTrack.className = "day-bar-track";
    const bar = document.createElement("span");
    bar.className = "day-bar";
    bar.style.width = `${day.score}%`;
    bar.style.background = scoreColor(day.score);
    barTrack.append(bar);
    scoreCell.append(score, barTrack);

    row.append(primary, metricGrid, scoreCell);
    if (day.weatherPhenomena?.length) {
      const phenomena = document.createElement("span");
      phenomena.className = "day-weather-alert";
      phenomena.textContent = `Zjawiska: ${day.weatherPhenomena.join(" · ")}`;
      row.append(phenomena);
    }
    row.addEventListener("click", () => onSelect(day.date));
    list.append(row);

    const option = document.createElement("option");
    option.value = day.date;
    option.textContent = formatShortDay(day.date);
    select.append(option);
  });

  select.onchange = () => onSelect(select.value);
}

function dayWeatherMetrics(day) {
  const temperature = Number.isFinite(day.temperatureMin) && Number.isFinite(day.temperatureMax)
    ? day.temperatureMin === day.temperatureMax
      ? `${Math.round(day.temperatureMin)} °C`
      : `${Math.round(day.temperatureMin)}–${Math.round(day.temperatureMax)} °C`
    : Number.isFinite(day.temperature)
      ? `${Math.round(day.temperature)} °C`
      : "—";
  const precipitationType = day.precipitationType === "Brak opadów"
    ? "bez opadów"
    : day.precipitationType || "rodzaj n/d";
  const precipitationChance = Number.isFinite(day.precipitationProbability)
    ? `${Math.round(day.precipitationProbability)}% szans`
    : "szansa n/d";
  const wind = Number.isFinite(day.wind) ? `${Math.round(day.wind)} km/h` : "—";
  const gusts = Number.isFinite(day.windGusts)
    ? `porywy ${Math.round(day.windGusts)} km/h`
    : "porywy n/d";
  const cloud = Number.isFinite(day.cloud) ? Math.round(day.cloud) : null;

  return [
    { name: "temperature", label: "Temperatura", value: temperature, detail: "w oknie aktywności" },
    {
      name: "precipitation",
      label: "Opady",
      value: Number.isFinite(day.precipitation) ? `${day.precipitation.toFixed(1)} mm` : "—",
      detail: `${precipitationChance} · ${precipitationType}`
    },
    { name: "wind", label: "Wiatr", value: wind, detail: gusts },
    {
      name: "views",
      label: "Widoki",
      value: cloud == null ? "—" : `${Math.max(0, 100 - cloud)}%`,
      detail: cloud == null ? "chmury n/d" : `chmury ${cloud}%`
    }
  ];
}

export function updateResultsHeading(location) {
  const heading = document.querySelector(".results-heading h2");
  heading.replaceChildren(document.createTextNode(`${location.name} `));
  if (!Number.isFinite(location.elevation)) return;

  const altitude = document.createElement("span");
  altitude.className = "heading-muted";
  altitude.textContent = `· ${Math.round(location.elevation).toLocaleString("pl-PL")} m`;
  heading.append(altitude);
}

export function renderSummary(day, {
  origin,
  routeHours,
  routeDistanceKm,
  driveRoute,
  selectedCoordinates,
  activeAreaSearch
}) {
  const cycling = day.rideHours != null;
  const areaSearch = Boolean(activeAreaSearch);
  const pointName = selectedCoordinates.name;
  const altitude = elevationText(selectedCoordinates.elevation);
  const windowText = `${day.bestHour.slice(11, 16)}–${day.routeEndTime}`;
  const roundTripDriveHours = day.roundTripDriveHours || 0;
  const totalDurationHours = roundTripDriveHours + day.durationHours;
  renderDestinationDetails(selectedCoordinates, {
    origin,
    routeHours,
    routeDistanceKm,
    driveRoute,
    activeAreaSearch
  });
  const activityLabel = cycling
    ? `${day.rideDistance} km · ${BIKE_TYPES[day.rideType].label}`
    : "Trekking";

  document.querySelector("#best-date").textContent = formatDay(day.date);
  document.querySelector("#forecast-place").textContent =
    locationLabel(selectedCoordinates);
  document.querySelector("#best-description").textContent =
    `${conditionsLabel(day.score, day.activity)} · ${activityLabel} · ${day.durationHours.toFixed(1)} h aktywności + ${roundTripDriveHours.toFixed(1)} h dojazdu = ${totalDurationHours.toFixed(1)} h · ${windowText}${day.daylightFit ? "" : " · okno wykracza poza dzień"}`;
  document.querySelector("#best-score").textContent = `${day.score}/100`;
  document.querySelector(".score-row span:first-child").textContent =
    areaSearch ? "Warunki w wybranym punkcie" : cycling ? "Warunki w całym oknie" : "Warunki na szczycie";
  document.querySelector("#score-fill").style.width = `${day.score}%`;
  document.querySelector(".summary-card:nth-child(2) .card-topline span:first-child").textContent =
    cycling ? "ZACHMURZENIE W OKNIE" : "SZANSA NA WIDOKI";
  document.querySelector("#view-chance").innerHTML =
    `${Math.round(Math.max(0, cycling ? day.cloud : 100 - day.cloud))}<small>%</small>`;
  document.querySelector("#view-description").textContent = cycling
    ? "Średnie zachmurzenie podczas aktywności"
    : day.cloud < 35
      ? "Niewielkie zachmurzenie w prognozie"
      : "Zachmurzenie może ograniczyć widoki";
  if (!cycling && day.shelter && day.shelter.cloud >= 65 && day.cloud <= 35) {
    document.querySelector("#view-description").textContent =
      "Możliwa inwersja — szczyt pogodniejszy niż schronisko";
  }

  document.querySelector("#summit-weather").innerHTML =
    `${Math.round(day.temperature)} °C <span>·</span> maks. wiatr ${Math.round(day.wind)} km/h`;
  document.querySelector(".summary-card:nth-child(3) .card-topline span:first-child").textContent =
    "DOJAZD · 1 STRONA";
  const altitudeTag = selectedCoordinates.name === BABIA.name
    ? `DIABLAK · ${altitude}`
    : `${pointName.toLocaleUpperCase("pl-PL")} · ${altitude}`;
  document.querySelector(".forecast-card .altitude-tag").textContent = altitudeTag;
  document.querySelector("#chart-location").textContent = altitudeTag;
  document.querySelector("#drive-time").innerHTML = "—<small> h</small>";
  document.querySelector("#drive-description").textContent = areaSearch
    ? `${selectedCoordinates.kind || "Wybrany cel"} · ${Number(selectedCoordinates.searchDistanceKm).toFixed(1)} km w linii prostej`
    : `${locationLabel(origin)} → ${selectedCoordinates.name === BABIA.name ? BABIA.trailhead.name : pointName}`;
  if (routeHours != null) {
    const totalMinutes = Math.round(routeHours * 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    document.querySelector("#drive-time").innerHTML =
      `${hours}<small> h ${String(minutes).padStart(2, "0")} min</small>`;
  }

  const target = selectedCoordinates.name === BABIA.name
    ? BABIA.trailhead
    : selectedCoordinates;
  document.querySelector("#summary-directions-link").href =
    `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${origin.latitude}%2C${origin.longitude}%3B${target.latitude}%2C${target.longitude}`;
  const cameraSearch = encodeURIComponent(`kamery online ${pointName}`);
  document.querySelectorAll(".camera-card .source-link").forEach((link, index) => {
    link.href = `https://www.google.com/search?q=${cameraSearch}`;
    link.textContent = index === 0
      ? `Znajdź kamery w ${pointName} ↗`
      : `Więcej kamer w okolicy ↗`;
  });
  document.querySelector(".safety-links .secondary-link").hidden =
    selectedCoordinates.name !== BABIA.name;

  if (day.rideHours != null || areaSearch || selectedCoordinates.name !== BABIA.name) {
    renderActivityPlan(day, {
      activityLabel,
      areaSearch,
      activeAreaSearch,
      cycling,
      origin,
      selectedCoordinates,
      routeHours,
      routeDistanceKm,
      driveRoute
    });
  } else {
    renderBabiaPlan(day, origin, routeHours, routeDistanceKm);
  }
}

function renderDestinationDetails(location, {
  origin,
  routeHours,
  routeDistanceKm,
  driveRoute,
  activeAreaSearch
}) {
  const hikingRoute = location.hikingRoute;
  const placeDistance = Number(location.searchDistanceKm);
  const routeMinutes = Number.isFinite(routeHours) ? Math.round(routeHours * 60) : null;
  const driveHoursText = Number.isFinite(routeHours)
    ? `${Math.floor(routeMinutes / 60)} h ${String(routeMinutes % 60).padStart(2, "0")} min`
    : "n/d";
  const driveDistance = Number.isFinite(routeDistanceKm)
    ? `${Math.round(routeDistanceKm)} km`
    : driveRoute && Number.isFinite(driveRoute.distanceKm)
      ? `${Math.round(driveRoute.distanceKm)} km`
      : "n/d";

  document.querySelector("#destination-name").textContent = location.name;
  document.querySelector("#destination-type").textContent =
    location.kind || (location.name === BABIA.name ? "Szczyt" : "Wpisany cel");
  document.querySelector("#destination-elevation").textContent = elevationText(location.elevation);
  document.querySelector("#destination-range").textContent = location.mountainRange || "brak danych OSM";
  document.querySelector("#destination-distance").textContent = Number.isFinite(placeDistance)
    ? `${placeDistance.toFixed(1)} km od startu · w linii prostej`
    : "cel wpisany ręcznie";
  document.querySelector("#destination-drive-time").textContent = driveHoursText;
  document.querySelector("#destination-drive-distance").textContent = driveDistance;
  document.querySelector("#destination-trail").textContent = hikingRoute
    ? `${hikingRoute.name} · ${hikingRoute.distanceKm.toFixed(1)} km`
    : "Brak zmapowanej relacji szlaku w pobliżu";
  document.querySelector("#destination-trail-note").textContent = hikingRoute
    ? "Długość całej relacji OSM; nie jest to wyznaczona trasa tej wycieczki."
    : "Długość szlaku i przebieg nie są dostępne w danych OpenStreetMap.";

  const directions = document.querySelector("#directions-link");
  const target = location.name === BABIA.name ? BABIA.trailhead : location;
  directions.href =
    `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${origin.latitude}%2C${origin.longitude}%3B${target.latitude}%2C${target.longitude}`;
  const osmLink = document.querySelector("#destination-osm-link");
  osmLink.href = location.osmType && location.osmId
    ? `https://www.openstreetmap.org/${encodeURIComponent(location.osmType)}/${location.osmId}`
    : `https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=13/${location.latitude}/${location.longitude}`;
  document.querySelector("#destination-search-range").textContent = activeAreaSearch
    ? `Wyszukano nazwane miejsca w promieniu ${activeAreaSearch.radiusKm} km.`
    : "Lokalizacja wskazana ręcznie.";
}

function renderActivityPlan(day, {
  activityLabel,
  areaSearch,
  activeAreaSearch,
  cycling,
  origin,
  selectedCoordinates,
  routeHours,
  routeDistanceKm,
  driveRoute
}) {
  document.querySelector(".route-card .section-heading h3").textContent =
    cycling ? "Szacowane okno jazdy" : "Okno na trekking";
  const detail = cycling
    ? `Szacowany czas jazdy ${day.rideHours.toFixed(1)} h przy ${BIKE_TYPES[day.rideType].speed} km/h.`
    : `${day.durationHours.toFixed(1)} h na aktywność po odjęciu dojazdu w obie strony.`;
  const warning = day.daylightFit
    ? areaSearch
      ? `Wybrano nazwane miejsce w promieniu ${activeAreaSearch.radiusKm} km. Prognoza punktowa nie zastępuje planu szlaku.`
      : "Prognoza dotyczy punktu, nie przebiegu całej trasy."
    : "Nie da się zmieścić całej aktywności w świetle dziennym. Skróć czas albo zmień dzień.";
  const placeName = selectedCoordinates.name;
  const originName = locationLabel(origin);
  const oneWayDriveHours = routeHours ?? day.roundTripDriveHours / 2;
  const oneWayDriveDistance = Number.isFinite(routeDistanceKm)
    ? routeDistanceKm
    : driveRoute?.distanceKm;
  const driveDescription = Number.isFinite(oneWayDriveHours)
    ? `Dojazd autem ok. ${formatDriveDuration(oneWayDriveHours)}${Number.isFinite(oneWayDriveDistance)
      ? ` · ${oneWayDriveDistance.toFixed(1)} km`
      : ""}. Szacunek bez bieżącego ruchu.`
    : "Czas i odległość dojazdu są niedostępne.";
  const returnStart = day.routeEndTime;
  const returnArrival = shiftClock(returnStart, oneWayDriveHours);
  const timeline = document.querySelector("#timeline");
  timeline.replaceChildren(
    createTimelineItem(
      shiftClock(day.bestHour, -oneWayDriveHours),
      `Wyjazd · ${originName} → ${placeName}`,
      `${driveDescription} Dojazd jest liczony do współrzędnych celu, niekoniecznie do parkingu lub wejścia na szlak.`
    ),
    createTimelineItem(
      day.bestHour.slice(11, 16),
      `Przyjazd i start aktywności · ${placeName}`,
      `${activityLabel} · ${detail}`
    ),
    createTimelineItem(
      returnStart,
      `Koniec aktywności · ${placeName}`,
      `${warning}`
    ),
    createTimelineItem(
      returnArrival,
      `Powrót · ${placeName} → ${originName}`,
      `${driveDescription} Powrót rozpoczyna się po zakończeniu aktywności.`,
      "end"
    )
  );
}

function renderBabiaPlan(day, origin, routeHours, routeDistanceKm) {
  document.querySelector(".route-card .section-heading h3").textContent = "Droga na szczyt";
  const originName = locationLabel(origin);
  const trailheadName = BABIA.trailhead.name;
  const driveDescription = Number.isFinite(routeHours)
    ? `Samochodem ok. ${formatDriveDuration(routeHours)}${Number.isFinite(routeDistanceKm)
      ? ` · ${routeDistanceKm.toFixed(1)} km`
      : ""}. Szacunek bez bieżącego ruchu.`
    : "Samochodem · czas dojazdu niedostępny.";
  const timeline = document.querySelector("#timeline");
  timeline.replaceChildren(
    createTimelineItem(
      shiftClock(day.bestHour, -routeHours),
      `Wyjazd · ${originName} → ${trailheadName}`,
      driveDescription
    ),
    createTimelineItem(
      "11:30",
      `Start szlakiem · ${trailheadName}`,
      "Warunki zimowe mogą wydłużyć przejście."
    ),
    createTimelineItem(
      "15:30",
      `Diablak · ${elevationText(BABIA.elevation)}`,
      "Sprawdź godzinę zachodu słońca i komunikaty GOPR.",
      "summit"
    ),
    createTimelineItem(
      "↘",
      `Powrót · ${trailheadName} → ${originName}`,
      `Najpierw zejście do przełęczy, potem dojazd autem (${driveDescription.toLocaleLowerCase("pl-PL")}).`,
      "end"
    )
  );

  if (!day.sunset) return;
  const sunset = day.sunset.slice(11, 16);
  const sunsetMinutes = Number(sunset.slice(0, 2)) * 60 + Number(sunset.slice(3, 5));
  const summitNote = document.querySelectorAll("#timeline .timeline-copy small")[2];
  summitNote.textContent = sunsetMinutes <= 16 * 60
    ? `UWAGA: zachód słońca około ${sunset}. Szczyt o 15:30 jest bardzo późno — rozważ wcześniejszy start lub krótszą trasę.`
    : `Zachód słońca około ${sunset}. Zaplanuj zejście z odpowiednim zapasem światła.`;
}

function createTimelineItem(time, title, detail, type = "regular") {
  const item = document.createElement("div");
  item.className = "timeline-item";
  const timeLabel = document.createElement("span");
  timeLabel.className = "timeline-time";
  timeLabel.textContent = time || "—";
  const dot = document.createElement("span");
  dot.className = type === "summit"
    ? "timeline-dot summit-dot"
    : type === "end"
      ? "timeline-dot end-dot"
      : "timeline-dot";
  const copy = document.createElement("span");
  copy.className = "timeline-copy";
  const heading = document.createElement("b");
  heading.textContent = title;
  const description = document.createElement("small");
  description.textContent = detail;
  copy.append(heading, description);
  item.append(timeLabel, dot, copy);
  return item;
}

function formatDriveDuration(hours) {
  const totalMinutes = Math.round(hours * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return wholeHours
    ? `${wholeHours} h ${String(minutes).padStart(2, "0")} min`
    : `${minutes} min`;
}

function shiftClock(time, hours) {
  if (!time || !Number.isFinite(hours)) return "—";
  const clock = time.includes("T") ? time.slice(11, 16) : time.slice(0, 5);
  const [hour, minute] = clock.split(":").map(Number);
  const shiftedMinutes = hour * 60 + minute + Math.round(hours * 60);
  const dayOffset = Math.floor(shiftedMinutes / 1440);
  const normalizedMinutes = (shiftedMinutes % 1440 + 1440) % 1440;
  const normalizedHour = Math.floor(normalizedMinutes / 60);
  const normalizedMinute = normalizedMinutes % 60;
  const suffix = dayOffset > 0 ? ` (+${dayOffset} d)` : dayOffset < 0 ? ` (${dayOffset} d)` : "";
  return `${String(normalizedHour).padStart(2, "0")}:${String(normalizedMinute).padStart(2, "0")}${suffix}`;
}
