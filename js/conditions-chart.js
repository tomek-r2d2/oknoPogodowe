import { weatherSummary } from "./weather.js";

export function renderConditionsChart(day) {
  const chart = document.querySelector("#conditions-chart");
  const cards = document.querySelector("#hourly-conditions");
  const hours = day.hourly;
  const indexes = hours.time
    .map((time, index) => time.startsWith(day.date) ? index : -1)
    .filter(index => index !== -1);

  if (!indexes.length) {
    chart.innerHTML = '<div class="chart-empty">Brak danych o wietrze i opadach dla wybranego dnia.</div>';
    cards.replaceChildren();
    return;
  }

  chart.replaceChildren(renderConditionsSvg(hours, indexes, day.date));
  renderHourlyCards(cards, hours, indexes);
}

function renderConditionsSvg(hours, indexes, date) {
  const namespace = "http://www.w3.org/2000/svg";
  const width = 680;
  const height = 220;
  const plot = { left: 48, right: 620, top: 24, bottom: 160 };
  const precipitation = indexes.map(index => hours.precipitation[index] ?? 0);
  const wind = indexes.map(index => hours.wind_speed_10m[index] ?? 0);
  const gusts = indexes.map(index => hours.wind_gusts_10m[index] ?? 0);
  const maxPrecipitation = Math.max(1, ...precipitation);
  const maxWind = Math.max(10, Math.ceil(Math.max(...wind, ...gusts) / 10) * 10);
  const x = index => plot.left
    + indexes.indexOf(index) / Math.max(1, indexes.length - 1) * (plot.right - plot.left);
  const precipitationY = value => plot.bottom
    - value / maxPrecipitation * (plot.bottom - plot.top);
  const windY = value => plot.bottom
    - value / maxWind * (plot.bottom - plot.top);
  const element = (tag, attrs, text) => {
    const node = document.createElementNS(namespace, tag);
    Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, String(value)));
    if (text) node.textContent = text;
    return node;
  };
  const svg = element("svg", {
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": `Godzinowa ilość opadów, wiatr i porywy wiatru dla ${date}`
  });
  svg.append(element("title", {}, `Opady i wiatr · ${date}`));
  svg.append(element(
    "desc",
    {},
    "Słupki pokazują opady w milimetrach na lewej osi. Linie pokazują prędkość wiatru i porywy w kilometrach na godzinę na prawej osi."
  ));

  for (let tick = 0; tick <= 4; tick += 1) {
    const ratio = tick / 4;
    const y = plot.bottom - ratio * (plot.bottom - plot.top);
    const precipitationTick = (maxPrecipitation * ratio).toFixed(1);
    const windTick = Math.round(maxWind * ratio);
    svg.append(element("line", {
      x1: plot.left,
      x2: plot.right,
      y1: y,
      y2: y,
      class: "weather-gridline"
    }));
    svg.append(element("text", {
      x: plot.left - 9,
      y: y + 3,
      "text-anchor": "end",
      class: "weather-axis-label"
    }, precipitationTick));
    svg.append(element("text", {
      x: plot.right + 9,
      y: y + 3,
      "text-anchor": "start",
      class: "weather-axis-label"
    }, String(windTick)));
  }

  const barWidth = Math.max(3, (plot.right - plot.left) / indexes.length * .55);
  indexes.forEach(index => {
    const amount = hours.precipitation[index] ?? 0;
    svg.append(element("rect", {
      x: x(index) - barWidth / 2,
      y: precipitationY(amount),
      width: barWidth,
      height: plot.bottom - precipitationY(amount),
      class: "weather-precipitation-bar"
    }));
  });

  appendLine(svg, element, indexes, x, windY, wind, "weather-wind-line");
  appendLine(svg, element, indexes, x, windY, gusts, "weather-gust-line");
  indexes.forEach((index, point) => {
    if (point % 3 !== 0) return;
    const code = hours.weather_code?.[index];
    const { phenomena } = weatherSummary(hours, index);
    if (!phenomena.length) return;

    const marker = element("circle", {
      cx: x(index),
      cy: plot.top - 10,
      r: 5,
      class: code === 45 || code === 48 ? "weather-fog-marker" : "weather-storm-marker",
      "aria-label": `${hours.time[index].slice(11, 16)}: ${phenomena.join(", ")}`
    });
    marker.append(element("title", {}, phenomena.join(", ")));
    svg.append(marker);
  });

  [0, 6, 12, 18, 23].forEach(hour => {
    const index = indexes.find(item => Number(hours.time[item].slice(11, 13)) === hour);
    if (index == null) return;
    svg.append(element("text", {
      x: x(index),
      y: plot.bottom + 22,
      "text-anchor": "middle",
      class: "weather-axis-label"
    }, `${String(hour).padStart(2, "0")}:00`));
  });

  return svg;
}

function appendLine(svg, element, indexes, x, y, values, className) {
  const path = indexes.map((index, point) =>
    `${point ? "L" : "M"}${x(index)},${y(values[point])}`
  ).join(" ");
  svg.append(element("path", { d: path, class: className }));
}

function renderHourlyCards(container, hours, indexes) {
  const fragment = document.createDocumentFragment();
  indexes.forEach(index => {
    const hour = Number(hours.time[index].slice(11, 13));
    if (hour % 3 !== 0) return;

    const summary = weatherSummary(hours, index);
    const card = document.createElement("article");
    card.className = "weather-hour-card";

    const time = document.createElement("h5");
    time.textContent = hours.time[index].slice(11, 16);
    card.append(time);

    const precipitation = hours.precipitation[index] ?? 0;
    const precipitationProbability = hours.precipitation_probability[index] ?? 0;
    const snowfall = hours.snowfall?.[index] ?? 0;
    const precipitationText = document.createElement("p");
    precipitationText.textContent = snowfall > 0
      ? `${precipitation.toFixed(1)} mm · ${summary.precipitationType} (${snowfall.toFixed(1)} cm)`
      : `${precipitation.toFixed(1)} mm · ${summary.precipitationType} · ${Math.round(precipitationProbability)}%`;
    card.append(precipitationText);

    const windText = document.createElement("p");
    const speed = hours.wind_speed_10m[index] ?? 0;
    const gust = hours.wind_gusts_10m[index] ?? 0;
    windText.textContent = `Wiatr ${Math.round(speed)} km/h · porywy ${Math.round(gust)} km/h`;
    card.append(windText);

    const visibility = hours.visibility?.[index];
    if (Number.isFinite(visibility)) {
      const visibilityText = document.createElement("p");
      visibilityText.textContent = `Widoczność ${(visibility / 1000).toFixed(1)} km`;
      card.append(visibilityText);
    }

    if (summary.phenomena.length) {
      const tags = document.createElement("div");
      tags.className = "weather-condition-tags";
      summary.phenomena.forEach(phenomenon => {
        const tag = document.createElement("span");
        tag.className = phenomenon === "Mgła" ? "weather-condition-tag fog-tag" : "weather-condition-tag storm-tag";
        tag.textContent = phenomenon;
        tags.append(tag);
      });
      card.append(tags);
    }

    fragment.append(card);
  });
  container.replaceChildren(fragment);
}
