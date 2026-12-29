import { BABIA } from "./config.js";
import { elevationText, locationLabel } from "./locations.js";
import { formatShortDay, scoreColor } from "./scoring.js";

let weatherMap;
let mapLayers = [];

export function renderMap(day, {
  selectedCoordinates,
  activeAreaSearch,
  activity,
  driveRoute
}) {
  const leaflet = window.L;
  if (!leaflet) {
    document.querySelector("#map-caption").textContent =
      "Mapa chwilowo niedostępna. Sprawdź połączenie z internetem.";
    return;
  }

  if (!weatherMap) {
    weatherMap = leaflet.map("weather-map", {
      zoomControl: true,
      scrollWheelZoom: false
    }).setView([BABIA.latitude, BABIA.longitude], 12);
    leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(weatherMap);
  }
  weatherMap.invalidateSize();

  mapLayers.forEach(layer => layer.remove());
  mapLayers = [];
  const layersToFit = [];
  const origin = day.origin;

  if (activeAreaSearch) {
    const searchCircle = leaflet.circle(
      [activeAreaSearch.center.latitude, activeAreaSearch.center.longitude],
      {
        radius: activeAreaSearch.radiusKm * 1000,
        color: "#6d8d73",
        weight: 1.5,
        dashArray: "5 5",
        fillColor: "#94b39a",
        fillOpacity: .05
      }
    ).addTo(weatherMap);
    mapLayers.push(searchCircle);
  }

  const originMarker = leaflet.circleMarker(
    [origin.latitude, origin.longitude],
    { radius: 5, color: "#fff", weight: 2, fillColor: "#556b60", fillOpacity: 1 }
  ).addTo(weatherMap);
  originMarker.bindPopup(createMapPopup(`Start · ${locationLabel(origin)}`));
  mapLayers.push(originMarker);
  layersToFit.push(originMarker);

  const hasDrivingRoute = Boolean(driveRoute?.coordinates?.length);
  let drivingRouteLayer;
  if (hasDrivingRoute) {
    drivingRouteLayer = leaflet.polyline(
      driveRoute.coordinates.map(([longitude, latitude]) => [latitude, longitude]),
      { color: "#7388a1", weight: 4, opacity: .8 }
    ).addTo(weatherMap);
    mapLayers.push(drivingRouteLayer);
  }

  if (selectedCoordinates.hikingRoute?.segments?.length) {
    selectedCoordinates.hikingRoute.segments.forEach(segment => {
      const trail = leaflet.polyline(segment, {
        color: "#567c61",
        weight: 3,
        opacity: .85,
        dashArray: "6 5"
      }).addTo(weatherMap);
      mapLayers.push(trail);
      if (!hasDrivingRoute) layersToFit.push(trail);
    });
  }

  const isBabia = selectedCoordinates.name === BABIA.name;
  const points = isBabia
    ? [
      {
        ...BABIA.trailhead,
        elevation: 1012,
        temperature: day.trailhead ? day.trailhead.temperature : day.temperature,
        cloud: day.trailhead ? day.trailhead.cloud : day.cloud,
        name: "Przełęcz Krowiarki"
      },
      {
        ...BABIA.shelter,
        temperature: day.shelter ? day.shelter.temperature : day.temperature,
        cloud: day.shelter ? day.shelter.cloud : day.cloud
      },
      { ...BABIA, temperature: day.temperature, cloud: day.cloud, name: "Diablak · 1 725 m" }
    ]
    : [{
      ...selectedCoordinates,
      temperature: day.temperature,
      cloud: day.cloud,
      name: selectedCoordinates.name
    }];

  points.forEach(point => {
    const marker = leaflet.circleMarker(
      [point.latitude, point.longitude],
      { radius: point.name === selectedCoordinates.name ? 10 : 7, color: "#fff", weight: 3, fillColor: scoreColor(day.score), fillOpacity: 1 }
    ).addTo(weatherMap);
    marker.bindPopup(createMapPopup(
      point.name,
      `${elevationText(point.elevation)} · ${Math.round(point.temperature)} °C`,
      `Zachmurzenie: ${Math.round(point.cloud)}%`
    ));
    mapLayers.push(marker);
    layersToFit.push(marker);
  });

  if (isBabia && activity === "trekking" && !selectedCoordinates.hikingRoute?.segments?.length) {
    const trail = leaflet.polyline(
      points.map(point => [point.latitude, point.longitude]),
      { color: "#567c61", weight: 3, opacity: .85, dashArray: "5 7" }
    ).addTo(weatherMap);
    mapLayers.push(trail);
    layersToFit.push(trail);
  }

  if (layersToFit.length) {
    const bounds = hasDrivingRoute
      ? drivingRouteLayer.getBounds()
      : leaflet.featureGroup(layersToFit).getBounds();
    if (hasDrivingRoute) {
      bounds.extend(originMarker.getLatLng());
      points.forEach(point => bounds.extend([point.latitude, point.longitude]));
    }
    weatherMap.fitBounds(bounds, {
      padding: [32, 32],
      maxZoom: 15
    });
  } else {
    weatherMap.setView([selectedCoordinates.latitude, selectedCoordinates.longitude], 11);
  }

  const trailName = selectedCoordinates.hikingRoute
    ? ` · pobliski szlak OSM: ${selectedCoordinates.hikingRoute.name}`
    : " · przebieg szlaku nie jest dostępny";
  document.querySelector("#map-caption").textContent = activeAreaSearch
    ? `${selectedCoordinates.kind || "Cel"}: ${selectedCoordinates.name} · dojazd autem i miejsce startowe${trailName} · ${formatShortDay(day.date)}`
    : `${selectedCoordinates.name} · prognoza punktowa · dojazd autem${activity === "trekking" ? trailName : ""} · ${formatShortDay(day.date)}`;
}

function createMapPopup(...lines) {
  const popup = document.createElement("div");
  lines.forEach((line, index) => {
    if (index) popup.append(document.createElement("br"));
    const text = document.createElement(index ? "span" : "strong");
    text.textContent = line;
    popup.append(text);
  });
  return popup;
}
