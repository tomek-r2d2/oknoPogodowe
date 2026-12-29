export function locationLabel(location) {
  return `${location.name}${location.admin1 ? `, ${location.admin1}` : ""}`;
}

export function elevationText(elevation) {
  return Number.isFinite(elevation)
    ? `${Math.round(elevation).toLocaleString("pl-PL")} m`
    : "wysokość n/d";
}

export function normalizeNearbyPlaces(elements, origin) {
  const places = new Map();
  elements.forEach(element => {
    const name = element.tags?.name;
    const coordinates = elementCoordinates(element);
    if (!name || !coordinates) return;

    const tags = element.tags;
    const kind = tags.natural === "peak" ? "Szczyt"
      : tags.natural === "hill" ? "Wzgórze"
        : tags.tourism === "alpine_hut" ? "Schronisko"
          : tags.tourism === "viewpoint" ? "Punkt widokowy"
            : null;
    if (!kind) return;

    const key = `${name}:${coordinates.latitude.toFixed(5)}:${coordinates.longitude.toFixed(5)}`;
    if (places.has(key)) return;
    places.set(key, {
      name,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      elevation: parseElevation(tags.ele),
      mountainRange: tags.mountain_range || tags.range || null,
      kind,
      osmType: element.type,
      osmId: element.id,
      searchDistanceKm: distanceBetween(
        origin.latitude,
        origin.longitude,
        coordinates.latitude,
        coordinates.longitude
      )
    });
  });

  return Array.from(places.values())
    .sort((a, b) => a.searchDistanceKm - b.searchDistanceKm)
    .slice(0, 8);
}

export function normalizeNearbyPlaceDetails(elements, place) {
  const ranges = elements
    .filter(element => element.tags?.natural === "mountain_range" && element.tags.name)
    .map(element => ({
      name: element.tags.name,
      distanceKm: distanceToElement(place, element)
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  const hikingRoutes = elements.filter(element =>
    element.type === "relation" && element.tags?.route === "hiking"
  );
  const routeWays = new Map(
    elements
      .filter(element => element.type === "way" && Array.isArray(element.geometry))
      .map(element => [element.id, element])
  );
  const routes = hikingRoutes.map(relation => {
    const members = relation.members || [];
    const seenWays = new Set();
    const segments = [];
    let distanceKm = 0;

    members.forEach(member => {
      if (member.type !== "way" || seenWays.has(member.ref)) return;
      seenWays.add(member.ref);
      const way = routeWays.get(member.ref);
      if (!way || way.geometry.length < 2) return;
      const geometry = member.role === "backward"
        ? [...way.geometry].reverse()
        : way.geometry;
      segments.push(geometry.map(point => [point.lat, point.lon]));
      for (let index = 1; index < geometry.length; index += 1) {
        distanceKm += distanceBetween(
          geometry[index - 1].lat,
          geometry[index - 1].lon,
          geometry[index].lat,
          geometry[index].lon
        );
      }
    });

    return {
      name: relation.tags.name || relation.tags.ref || "Oznakowany szlak",
      distanceKm,
      segments,
      distanceFromPlaceKm: distanceToElement(place, relation)
    };
  }).filter(route => route.distanceKm > 0 && route.segments.length);
  routes.sort((a, b) => a.distanceFromPlaceKm - b.distanceFromPlaceKm);

  return {
    mountainRange: ranges[0]?.name || place.mountainRange || null,
    hikingRoute: routes[0] || null
  };
}

function elementCoordinates(element) {
  if (Number.isFinite(element.lat) && Number.isFinite(element.lon)) {
    return { latitude: element.lat, longitude: element.lon };
  }
  if (Number.isFinite(element.center?.lat) && Number.isFinite(element.center?.lon)) {
    return { latitude: element.center.lat, longitude: element.center.lon };
  }
  return null;
}

function parseElevation(value) {
  const match = String(value || "").trim().match(/^-?[\d.,\s]+/);
  if (!match) return undefined;
  let numeric = match[0].replace(/\s/g, "");
  const lastSeparator = Math.max(numeric.lastIndexOf(","), numeric.lastIndexOf("."));
  if (lastSeparator >= 0) {
    const decimalDigits = numeric.length - lastSeparator - 1;
    if (decimalDigits === 3) {
      numeric = numeric.replace(/[.,]/g, "");
    } else {
      numeric = `${numeric.slice(0, lastSeparator).replace(/[.,]/g, "")}.${numeric.slice(lastSeparator + 1)}`;
    }
  }
  const elevation = Number(numeric);
  return Number.isFinite(elevation) ? elevation : undefined;
}

function distanceToElement(place, element) {
  const coordinates = elementCoordinates(element);
  return coordinates
    ? distanceBetween(place.latitude, place.longitude, coordinates.latitude, coordinates.longitude)
    : Infinity;
}

function distanceBetween(lat1, lon1, lat2, lon2) {
  const radians = value => value * Math.PI / 180;
  const deltaLatitude = radians(lat2 - lat1);
  const deltaLongitude = radians(lon2 - lon1);
  const startLatitude = radians(lat1);
  const endLatitude = radians(lat2);
  const a = Math.sin(deltaLatitude / 2) ** 2
    + Math.cos(startLatitude) * Math.cos(endLatitude) * Math.sin(deltaLongitude / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
