export function weatherSummary(hourly, index) {
  const code = hourly.weather_code?.[index];
  const precipitation = hourly.precipitation?.[index] ?? 0;
  const rain = hourly.rain?.[index] ?? 0;
  const showers = hourly.showers?.[index] ?? 0;
  const snowfall = hourly.snowfall?.[index] ?? 0;
  let precipitationType = "Brak opadów";

  if ([56, 57, 66, 67].includes(code)) {
    precipitationType = "Opad marznący";
  } else if (code === 95) {
    precipitationType = "Opad burzowy";
  } else if (code === 96 || code === 99) {
    precipitationType = "Opad burzowy z gradem";
  } else if (code >= 51 && code <= 55) {
    precipitationType = "Mżawka";
  } else if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    precipitationType = "Deszcz";
  } else if ((code >= 71 && code <= 77) || (code === 85 || code === 86)) {
    precipitationType = "Śnieg";
  } else if (precipitation > 0 || rain > 0 || showers > 0 || snowfall > 0) {
    precipitationType = snowfall > 0 ? "Śnieg" : "Opad";
  }

  const phenomena = [];
  if (code === 45 || code === 48) phenomena.push("Mgła");
  if (code === 95 || code === 96 || code === 99) phenomena.push("Burza");
  if (code === 96 || code === 99) phenomena.push("Grad");

  return { precipitationType, phenomena };
}
