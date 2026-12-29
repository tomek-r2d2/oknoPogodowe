import { formatDay } from "./scoring.js";
import { weatherSummary } from "./weather.js";

export function renderChart(day, selectedCoordinates) {
  const container = document.querySelector("#forecast-chart");
  const meteoLink = document.querySelector("#meteo-link");
  const meteoUrl = new URL("https://open-meteo.com/en/docs");
  meteoUrl.search = new URLSearchParams({
    latitude: selectedCoordinates.latitude.toFixed(4),
    longitude: selectedCoordinates.longitude.toFixed(4),
    hourly: [
      "temperature_2m",
      "cloud_cover",
      "precipitation",
      "rain",
      "showers",
      "snowfall",
      "visibility",
      "weather_code",
      "wind_speed_10m",
      "wind_gusts_10m"
    ].join(","),
    timezone: "Europe/Warsaw"
  });
  meteoLink.href = meteoUrl.toString();

  const hours = day.hourly;
  const indexes = hours.time
    .map((time, index) => time.startsWith(day.date) ? index : -1)
    .filter(index => index !== -1);
  if (!indexes.length) {
    container.innerHTML = '<div class="chart-empty">Brak prognozy godzinowej dla wybranego dnia.</div>';
    return;
  }

  const namespace = "http://www.w3.org/2000/svg";
  const width = 680;
  const height = 270;
  const plot = { left: 44, right: 638, top: 24, bottom: 224 };
  const temperatures = indexes
    .map(index => hours.temperature_2m[index])
    .filter(Number.isFinite);
  const minTemperature = Math.floor((Math.min(...temperatures) - 2) / 5) * 5;
  const maxTemperature = Math.ceil((Math.max(...temperatures) + 2) / 5) * 5;
  const temperatureRange = Math.max(10, maxTemperature - minTemperature);
  const temperatureTop = minTemperature + temperatureRange;
  const x = index => plot.left
    + indexes.indexOf(index) / Math.max(1, indexes.length - 1) * (plot.right - plot.left);
  const cloudY = cloud => plot.bottom
    - Math.max(0, Math.min(100, cloud)) / 100 * (plot.bottom - plot.top);
  const temperatureY = temperature => plot.bottom
    - (temperature - minTemperature) / temperatureRange * (plot.bottom - plot.top);
  const svg = document.createElementNS(namespace, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    `${formatDay(day.date)}: godzinowa prognoza zachmurzenia i temperatury dla ${selectedCoordinates.name}`
  );

  const svgElement = (tag, attrs, text) => {
    const element = document.createElementNS(namespace, tag);
    Object.entries(attrs).forEach(([name, value]) => element.setAttribute(name, String(value)));
    if (text) element.textContent = text;
    return element;
  };
  svg.append(svgElement("title", {}, `Pogoda ${formatDay(day.date)}`));
  svg.append(svgElement(
    "desc",
    {},
    "Zachmurzenie pokazane zielonym polem na lewej osi procentowej; temperatura pomarańczową linią na prawej osi Celsjusza."
  ));

  for (let tick = 0; tick <= 4; tick += 1) {
    const percent = tick * 25;
    const y = cloudY(percent);
    const tickTemp = Math.round(temperatureTop - tick * temperatureRange / 4);
    svg.append(svgElement("line", {
      x1: plot.left,
      x2: plot.right,
      y1: y,
      y2: y,
      class: "weather-gridline"
    }));
    svg.append(svgElement("text", {
      x: plot.left - 10,
      y: y + 3,
      "text-anchor": "end",
      class: "weather-axis-label"
    }, `${percent}%`));
    svg.append(svgElement("text", {
      x: plot.right + 10,
      y: y + 3,
      "text-anchor": "start",
      class: "weather-axis-label"
    }, `${tickTemp}°`));
  }

  const cloudPoints = indexes.map(index =>
    `${x(index)},${cloudY(hours.cloud_cover[index] ?? 100)}`
  );
  const areaPoints = [
    `${x(indexes[0])},${plot.bottom}`,
    ...cloudPoints,
    `${x(indexes[indexes.length - 1])},${plot.bottom}`
  ].join(" ");
  svg.append(svgElement("polygon", { points: areaPoints, class: "weather-cloud-area" }));

  const cloudPath = indexes.map((index, point) =>
    `${point ? "L" : "M"}${x(index)},${cloudY(hours.cloud_cover[index] ?? 100)}`
  ).join(" ");
  svg.append(svgElement("path", { d: cloudPath, class: "weather-cloud-line" }));
  const temperaturePath = indexes.map((index, point) =>
    `${point ? "L" : "M"}${x(index)},${temperatureY(hours.temperature_2m[index])}`
  ).join(" ");
  svg.append(svgElement("path", { d: temperaturePath, class: "weather-temp-line" }));

  if (day.durationHours) {
    const startHour = Number(day.bestHour.slice(11, 13));
    const startMinute = Number(day.bestHour.slice(14, 16)) / 60;
    const xAtHour = hour => plot.left + hour / 23 * (plot.right - plot.left);
    svg.append(svgElement("rect", {
      x: xAtHour(startHour + startMinute),
      y: plot.top,
      width: Math.max(
        0,
        xAtHour(startHour + startMinute + day.durationHours) - xAtHour(startHour + startMinute)
      ),
      height: plot.bottom - plot.top,
      class: "weather-ride-window"
    }));
    svg.append(svgElement("path", { d: temperaturePath, class: "weather-temp-line" }));
    svg.append(svgElement("path", { d: cloudPath, class: "weather-cloud-line" }));
  }

  indexes.forEach(index => {
    const hour = Number(hours.time[index].slice(11, 13));
    if (hour % 3 !== 0) return;
    const summary = weatherSummary(hours, index);
    const gust = hours.wind_gusts_10m?.[index] ?? 0;
    const visibility = hours.visibility?.[index];
    const visibilityText = Number.isFinite(visibility)
      ? ` · widoczność ${(visibility / 1000).toFixed(1)} km`
      : "";
    const phenomenaText = summary.phenomena.length
      ? ` · ${summary.phenomena.join(", ")}`
      : "";
    const title = `${hours.time[index].slice(11, 16)} · zachmurzenie ${Math.round(hours.cloud_cover[index])}% · ${Math.round(hours.temperature_2m[index])}°C · opad ${(hours.precipitation[index] ?? 0).toFixed(1)} mm (${summary.precipitationType}) · wiatr ${Math.round(hours.wind_speed_10m[index])}, porywy ${Math.round(gust)} km/h${visibilityText}${phenomenaText}`;
    const point = svgElement("circle", {
      cx: x(index),
      cy: temperatureY(hours.temperature_2m[index]),
      r: 4,
      class: "weather-temp-point",
      tabindex: 0,
      "aria-label": title
    });
    point.append(svgElement("title", {}, title));
    svg.append(point);
  });

  [0, 6, 12, 18, 23].forEach(hour => {
    const index = indexes.find(item => Number(hours.time[item].slice(11, 13)) === hour);
    if (index == null) return;
    svg.append(svgElement("text", {
      x: x(index),
      y: plot.bottom + 22,
      "text-anchor": "middle",
      class: "weather-axis-label"
    }, `${String(hour).padStart(2, "0")}:00`));
  });

  container.replaceChildren(svg);
  document.querySelector("#chart-caption").textContent = day.durationHours
    ? `${formatDay(day.date)} · szare okno aktywności: ${day.bestHour.slice(11, 16)}–${day.routeEndTime}`
    : `${formatDay(day.date)} · prognoza dla ${selectedCoordinates.name}`;
}
