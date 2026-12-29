import {
  BABIA,
  BIKE_TYPES,
  DEFAULT_SEARCH_RADIUS_KM,
  MAX_FORECAST_DAYS,
  MAX_TREKKING_WINDOW_HOURS
} from "./js/config.js";
import {
  fetchDrivingRoute,
  fetchDrivingTime,
  fetchForecast,
  fetchNearbyHikingPlaces,
  fetchNearbyPlaceDetails,
  geocode
} from "./js/api.js";
import { locationLabel, normalizeNearbyPlaceDetails } from "./js/locations.js";
import {
  findMountainDestination,
  findMountainSuggestions
} from "./js/mountain-destinations.js";
import { formatShortDay, localDate, scoreDay, weatherAt } from "./js/scoring.js";
import { renderMap } from "./js/map.js";
import { renderChart } from "./js/chart.js";
import { renderConditionsChart } from "./js/conditions-chart.js";
import { renderDays, renderSummary, updateResultsHeading } from "./js/ui.js";
import { initThemeToggle } from "./js/theme.js";

const form = document.querySelector("#planner-form");
const statusMessage = document.querySelector("#status-message");
const submitButton = form.querySelector("button[type=submit]");
const activitySelect = document.querySelector("#activity");
const bikeOptions = document.querySelector("#bike-options");
const nearbyOptions = document.querySelector("#nearby-options");
const destinationInput = document.querySelector("#destination");
const destinationSuggestions = document.querySelector("#destination-suggestions");
const destinationSelectionNote = document.querySelector("#destination-selection");
const bikeTypeSelect = document.querySelector("#bike-type");
const bikeDistanceInput = document.querySelector("#bike-distance");
const durationInput = document.querySelector("#duration-hours");
const radiusInput = document.querySelector("#search-radius");
const dateFromInput = document.querySelector("#date-from");
const dateToInput = document.querySelector("#date-to");

let forecastByDay = [];
let selectedCoordinates = BABIA;
let activeAreaSearch = null;
let activeDriveRoute = null;
let mountainSuggestions = [];
let activeMountainSuggestion = -1;
let selectedMountain = null;
let destinationBlurTimer;

function showStatus(message) {
  statusMessage.textContent = message;
  statusMessage.classList.add("visible");
}

function clearStatus() {
  statusMessage.textContent = "";
  statusMessage.classList.remove("visible");
}

function getLastForecastDate() {
  const date = new Date();
  date.setDate(date.getDate() + MAX_FORECAST_DAYS);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function updateForecastDateLimits() {
  const lastForecastDate = getLastForecastDate();
  dateFromInput.max = lastForecastDate;
  dateToInput.max = lastForecastDate;

  if (dateFromInput.value > lastForecastDate) {
    dateFromInput.value = lastForecastDate;
  }
  dateToInput.min = dateFromInput.value;
  if (dateToInput.value > lastForecastDate) {
    dateToInput.value = lastForecastDate;
  } else if (dateToInput.value < dateFromInput.value) {
    dateToInput.value = dateFromInput.value;
  }
}

function setActiveDay(date) {
  const day = forecastByDay.find(item => item.date === date);
  if (!day) return;

  selectedCoordinates = day.location;
  document.querySelector("#map-day").value = date;
  document.querySelectorAll(".day-row").forEach(row => {
    row.classList.toggle("selected", row.dataset.date === date);
  });
  updateResultsHeading(selectedCoordinates);
  renderSummary(day, {
    origin: day.origin,
    routeHours: day.oneWayDriveHours,
    routeDistanceKm: day.oneWayDriveDistanceKm,
    driveRoute: activeDriveRoute,
    selectedCoordinates,
    activeAreaSearch
  });
  renderChart(day, selectedCoordinates);
  renderConditionsChart(day);
  renderMap(day, {
    selectedCoordinates,
    activeAreaSearch,
    activity: activitySelect.value,
    driveRoute: activeDriveRoute
  });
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
  if (to > getLastForecastDate()) {
    showStatus(`Prognoza jest dostępna maksymalnie na ${MAX_FORECAST_DAYS} dni naprzód.`);
    return;
  }
  const first = localDate(from);
  const last = localDate(to);
  const days = Math.round((last - first) / 86400000) + 1;
  if (days > MAX_FORECAST_DAYS) {
    showStatus(`Wybierz zakres do ${MAX_FORECAST_DAYS} dni — taki horyzont prognozy udostępnia bezpłatny serwis pogodowy.`);
    return;
  }

  const originName = document.querySelector("#origin").value.trim();
  const typedDestination = destinationInput.value.trim();
  const mountainDestination = selectedMountain || findMountainDestination(typedDestination);
  const destinationName = mountainDestination
    ? mountainDestination.searchName
    : typedDestination;
  const placeMode = destinationName ? "exact" : "nearby";
  const activity = activitySelect.value;
  const timeBudget = Number(durationInput.value);
  const radiusKm = radiusInput.value.trim()
    ? Number(radiusInput.value)
    : DEFAULT_SEARCH_RADIUS_KM;
  if (!originName) {
    showStatus("Wpisz miejsce startowe.");
    return;
  }

  const ride = activity === "cycling"
    ? { type: bikeTypeSelect.value, distance: Number(bikeDistanceInput.value) }
    : null;
  if (ride && (!Number.isFinite(ride.distance) || ride.distance < 1 || ride.distance > 200)) {
    showStatus("Podaj dystans rowerowy od 1 do 200 km.");
    return;
  }
  if (!Number.isFinite(timeBudget) || timeBudget < .5 || timeBudget > 12) {
    showStatus("Podaj limit czasu od 0,5 do 12 godzin.");
    return;
  }
  if (placeMode === "nearby" && (!Number.isFinite(radiusKm) || radiusKm < 1 || radiusKm > 100)) {
    showStatus("Podaj promień wyszukiwania od 1 do 100 km.");
    return;
  }

  document.querySelector("#results").hidden = true;
  submitButton.disabled = true;
  submitButton.querySelector("span:first-child").textContent = "Szukam…";
  document.querySelector("#best-date").textContent = "Szukam prognozy…";

  try {
    const origin = await geocode(originName);
    const destination = placeMode === "exact"
      ? destinationName.toLocaleLowerCase("pl-PL").includes("babia")
        ? BABIA
        : await geocode(destinationName)
      : null;
    const isBabia = placeMode === "exact" && destination.name === BABIA.name;
    const candidates = placeMode === "nearby"
      ? await fetchNearbyHikingPlaces(origin, radiusKm)
      : [{
        ...destination,
        name: destination.name === BABIA.name ? BABIA.name : locationLabel(destination),
        elevation: Number.isFinite(destination.elevation)
          ? destination.elevation
          : mountainDestination?.elevation,
        searchDistanceKm: 0,
        kind: mountainDestination ? "Szczyt pasma" : "Wpisany cel",
        mountainRange: mountainDestination?.range || null
      }];
    if (!candidates.length) {
      throw new Error("Nie znaleziono nazwanych szczytów, wzgórz, schronisk ani punktów widokowych w tym zasięgu. Zwiększ promień wyszukiwania lub wpisz cel ręcznie.");
    }

    const forecastResults = await Promise.allSettled(
      candidates.map(point => fetchForecast(point, from, to))
    );
    const forecastData = forecastResults.map(result =>
      result.status === "fulfilled" ? result.value : null
    );
    const extraBabiaData = isBabia
      ? await Promise.all([BABIA.shelter, BABIA.trailhead].map(point => fetchForecast(point, from, to)))
      : [];
    const routeResults = await Promise.allSettled(
      candidates.map(point => fetchDrivingTime(origin, isBabia ? BABIA.trailhead : point))
    );
    const usableIndexes = routeResults
      .map((result, index) =>
        result.status === "fulfilled" && forecastData[index] ? index : -1
      )
      .filter(index => index >= 0);
    if (!usableIndexes.length) {
      const forecastFailures = forecastResults.filter(result => result.status === "rejected").length;
      if (forecastFailures === candidates.length) {
        throw new Error("Nie udało się pobrać prognozy dla znalezionych miejsc. Serwis może być chwilowo niedostępny lub ograniczać liczbę zapytań.");
      }
      throw new Error("Nie udało się wyznaczyć dojazdu i prognozy dla żadnego miejsca. Sprawdź miejsce startowe i spróbuj ponownie.");
    }
    const skippedCount = candidates.length - usableIndexes.length;
    if (skippedCount) {
      showStatus(`${skippedCount} miejsc pominięto z powodu niedostępnej prognozy lub trasy dojazdu.`);
    }

    const optionsFor = index => {
      const oneWayDriveHours = routeResults[index].value.durationHours;
      const availableActivityHours = timeBudget - oneWayDriveHours * 2;
      const activityHours = activity === "trekking"
        ? Math.min(availableActivityHours, MAX_TREKKING_WINDOW_HOURS)
        : availableActivityHours;
      return {
        activity,
        activityHours,
        babiaTrek: activity === "trekking" && candidates[index].name === BABIA.name,
        ride
      };
    };
    const forecastLocations = usableIndexes.map(index => ({
      index,
      location: {
        ...candidates[index],
        elevation: Number.isFinite(forecastData[index].elevation)
          ? forecastData[index].elevation
          : candidates[index].elevation
      },
      route: routeResults[index].value,
      data: forecastData[index]
    })).filter(candidate =>
      candidate.route.durationHours * 2 < timeBudget - .5
      && (!ride || ride.distance / BIKE_TYPES[ride.type].speed <= timeBudget - candidate.route.durationHours * 2)
    );
    if (!forecastLocations.length) {
      throw new Error("Limit czasu nie wystarcza na dojazd w obie strony i wybraną aktywność. Zwiększ czas albo zmień miejsce lub dystans.");
    }

    const babiaExtras = isBabia ? extraBabiaData : [];
    const dates = forecastData[usableIndexes[0]].daily.time;
    const candidatePlans = forecastLocations.map(candidate => ({
      ...candidate,
      days: dates.map(date => {
        const day = scoreDay(candidate.data, date, optionsFor(candidate.index));
        if (!day) return null;
        day.location = candidate.location;
        day.origin = origin;
        day.oneWayDriveHours = candidate.route.durationHours;
        day.oneWayDriveDistanceKm = candidate.route.distanceKm;
        day.roundTripDriveHours = candidate.route.durationHours * 2;
        day.totalDurationHours = day.durationHours + day.roundTripDriveHours;
        if (isBabia) {
          day.shelter = weatherAt(babiaExtras[0], day.bestHour);
          day.trailhead = weatherAt(babiaExtras[1], day.bestHour);
        }
        return day;
      }).filter(Boolean)
    }));
    let bestPlan = null;
    candidatePlans.forEach(plan => {
      plan.days.forEach(day => {
        if (placeMode === "nearby" && !day.daylightFit) return;
        if (!bestPlan || day.score > bestPlan.day.score
          || (day.score === bestPlan.day.score
            && plan.route.durationHours < bestPlan.candidate.route.durationHours)) {
          bestPlan = { candidate: plan, day };
        }
      });
    });

    if (!bestPlan) {
      if (isBabia && activity === "trekking") {
        throw new Error("Limit czasu nie wystarcza na około 6 godzin przykładowej trasy na Babią Górę po odjęciu dojazdu. Zwiększ limit albo wybierz inny cel.");
      }
      throw new Error(placeMode === "nearby"
        ? "Nie znaleziono miejsca z pogodowym oknem, które mieści się w limicie czasu i świetle dziennym."
        : "Nie znaleziono całego okna aktywności mieszczącego się w limicie czasu i świetle dziennym.");
    }

    forecastByDay = bestPlan.candidate.days;
    const bestDay = bestPlan.day;
    selectedCoordinates = bestDay.location;
    activeAreaSearch = placeMode === "nearby" ? { center: origin, radiusKm } : null;
    activeDriveRoute = null;

    const warnings = [];
    const routeTarget = isBabia ? BABIA.trailhead : selectedCoordinates;
    const enrichment = await Promise.allSettled([
      fetchDrivingRoute(origin, routeTarget),
      fetchNearbyPlaceDetails(selectedCoordinates)
    ]);
    if (enrichment[0].status === "fulfilled") {
      activeDriveRoute = enrichment[0].value;
    } else {
      warnings.push(`Nie udało się pobrać geometrii dojazdu: ${enrichment[0].reason.message}`);
    }
    if (enrichment[1].status === "fulfilled") {
      Object.assign(selectedCoordinates, normalizeNearbyPlaceDetails(enrichment[1].value, selectedCoordinates));
    } else {
      warnings.push(`Nie udało się pobrać danych o szlakach: ${enrichment[1].reason.message}`);
    }
    if (warnings.length) showStatus(warnings.join(" "));

    document.querySelector("#period-label").textContent =
      `${formatShortDay(from)} — ${formatShortDay(to)} ${localDate(to).getFullYear()}`;
    document.querySelector("#results").hidden = false;
    renderDays(forecastByDay, setActiveDay);
    setActiveDay(bestDay.date);
  } catch (error) {
    showStatus(error.message || "Nie udało się pobrać prognozy. Sprawdź połączenie i spróbuj ponownie.");
  } finally {
    submitButton.disabled = false;
    submitButton.querySelector("span:first-child").textContent = "Szukaj okna";
  }
}

function updateActivityFields() {
  const cycling = activitySelect.value === "cycling";
  bikeOptions.hidden = !cycling;
  bikeTypeSelect.disabled = !cycling;
  bikeDistanceInput.disabled = !cycling;
  bikeDistanceInput.required = cycling;
}

function updateDestinationFields() {
  const nearby = !destinationInput.value.trim();
  nearbyOptions.hidden = !nearby;
  radiusInput.disabled = !nearby;
  radiusInput.required = false;
}

function renderDestinationSuggestions(query) {
  mountainSuggestions = findMountainSuggestions(query);
  activeMountainSuggestion = -1;
  destinationSuggestions.replaceChildren();

  if (!mountainSuggestions.length) {
    hideDestinationSuggestions();
    return;
  }

  mountainSuggestions.forEach((destination, index) => {
    const option = document.createElement("button");
    option.type = "button";
    option.id = `destination-option-${index}`;
    option.className = "destination-suggestion";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");

    const copy = document.createElement("span");
    copy.className = "destination-suggestion-copy";
    const range = document.createElement("span");
    range.className = "destination-suggestion-range";
    range.textContent = destination.group === destination.range
      ? destination.range
      : `${destination.group} · ${destination.range}`;
    const peak = document.createElement("strong");
    peak.className = "destination-suggestion-peak";
    peak.textContent = destination.peak;
    copy.append(range, peak);
    if (destination.note) {
      const note = document.createElement("span");
      note.className = "destination-suggestion-range";
      note.textContent = destination.note;
      copy.append(note);
    }

    const elevation = document.createElement("span");
    elevation.className = "destination-suggestion-elevation";
    if (Number.isFinite(destination.elevation)) {
      elevation.textContent = `${Math.round(destination.elevation).toLocaleString("pl-PL")} m`;
      option.append(copy, elevation);
    } else {
      option.append(copy);
    }
    option.addEventListener("mousedown", event => event.preventDefault());
    option.addEventListener("click", () => selectMountainDestination(destination));
    destinationSuggestions.append(option);
  });

  destinationSuggestions.hidden = false;
  destinationInput.setAttribute("aria-expanded", "true");
}

function selectMountainDestination(destination) {
  selectedMountain = destination;
  destinationInput.value = destination.peak;
  const elevationText = Number.isFinite(destination.elevation)
    ? ` · ${Math.round(destination.elevation).toLocaleString("pl-PL")} m`
    : "";
  destinationSelectionNote.textContent =
    `${destination.range} · szczyt: ${destination.peak}${elevationText}${destination.note ? ` · ${destination.note}` : ""}`;
  destinationSelectionNote.hidden = false;
  updateDestinationFields();
  hideDestinationSuggestions();
}

function setActiveMountainSuggestion(index) {
  activeMountainSuggestion = index;
  const options = destinationSuggestions.querySelectorAll('[role="option"]');
  options.forEach((option, optionIndex) => {
    const active = optionIndex === activeMountainSuggestion;
    option.setAttribute("aria-selected", String(active));
    if (active) {
      destinationInput.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({ block: "nearest" });
    }
  });
}

function hideDestinationSuggestions() {
  destinationSuggestions.hidden = true;
  destinationInput.setAttribute("aria-expanded", "false");
  destinationInput.removeAttribute("aria-activedescendant");
}

form.addEventListener("submit", planTrip);
dateFromInput.addEventListener("change", updateForecastDateLimits);
activitySelect.addEventListener("change", updateActivityFields);
destinationInput.addEventListener("input", () => {
  selectedMountain = null;
  destinationSelectionNote.hidden = true;
  updateDestinationFields();
  renderDestinationSuggestions(destinationInput.value.trim());
});
destinationInput.addEventListener("keydown", event => {
  if (destinationSuggestions.hidden || !mountainSuggestions.length) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    const current = activeMountainSuggestion;
    const next = current < 0
      ? direction > 0 ? 0 : mountainSuggestions.length - 1
      : (current + direction + mountainSuggestions.length) % mountainSuggestions.length;
    setActiveMountainSuggestion(next);
  } else if (event.key === "Enter" && activeMountainSuggestion >= 0) {
    event.preventDefault();
    selectMountainDestination(mountainSuggestions[activeMountainSuggestion]);
  } else if (event.key === "Escape") {
    hideDestinationSuggestions();
  }
});
destinationInput.addEventListener("blur", () => {
  window.clearTimeout(destinationBlurTimer);
  destinationBlurTimer = window.setTimeout(hideDestinationSuggestions, 120);
});
destinationInput.addEventListener("focus", () => {
  window.clearTimeout(destinationBlurTimer);
  renderDestinationSuggestions(destinationInput.value.trim());
});
updateActivityFields();
updateDestinationFields();
updateForecastDateLimits();
initThemeToggle();
planTrip(new Event("submit"));
