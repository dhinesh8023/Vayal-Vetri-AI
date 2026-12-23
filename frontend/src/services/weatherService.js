/**
 * Real meteorological forecast integration powered by Open-Meteo (https://open-meteo.com).
 * No API key required; never fabricates weather values when offline.
 */

export const TAMIL_NADU_DISTRICTS = [
  { name: 'Dharmapuri', nameTa: 'தர்மபுரி', lat: 12.1211, lon: 78.1582 },
  { name: 'Thanjavur', nameTa: 'தஞ்சாவூர்', lat: 10.787, lon: 79.1378 },
  { name: 'Coimbatore', nameTa: 'கோயம்புத்தூர்', lat: 11.0168, lon: 76.9558 },
  { name: 'Madurai', nameTa: 'மதுரை', lat: 9.9252, lon: 78.1198 },
  { name: 'Salem', nameTa: 'சேலம்', lat: 11.6643, lon: 78.146 },
  { name: 'Erode', nameTa: 'ஈரோடு', lat: 11.341, lon: 77.7172 },
  { name: 'Tiruchirappalli', nameTa: 'திருச்சிராப்பள்ளி', lat: 10.7905, lon: 78.7047 },
  { name: 'Vellore', nameTa: 'வேலூர்', lat: 12.9165, lon: 79.1325 },
  { name: 'Villupuram', nameTa: 'விழுப்புரம்', lat: 11.9401, lon: 79.4861 },
  { name: 'Tirunelveli', nameTa: 'திருநெல்வேலி', lat: 8.7139, lon: 77.7567 },
];

export function describeWeatherCode(code, lang = 'en') {
  const map = {
    0: { en: 'Clear sky', ta: 'தெளிவான வானம்' },
    1: { en: 'Mainly clear', ta: 'பெரும்பாலும் தெளிவு' },
    2: { en: 'Partly cloudy', ta: 'பகுதி மேகமூட்டம்' },
    3: { en: 'Overcast', ta: 'முழு மேகமூட்டம்' },
    45: { en: 'Foggy', ta: 'பனிமூட்டம்' },
    48: { en: 'Rime fog', ta: 'உறைபனி மூட்டம்' },
    51: { en: 'Light drizzle', ta: 'லேசான தூறல்' },
    53: { en: 'Moderate drizzle', ta: 'மிதமான தூறல்' },
    61: { en: 'Light rain', ta: 'லேசான மழை' },
    63: { en: 'Moderate rain', ta: 'மிதமான மழை' },
    65: { en: 'Heavy rain', ta: 'கனமழை' },
    80: { en: 'Rain showers', ta: 'மழைத் தூறல்' },
    95: { en: 'Thunderstorm', ta: 'இடியுடன் மழை' },
  };
  const entry = map[code] || { en: 'Variable weather', ta: 'மாறுபடும் வானிலை' };
  return lang === 'ta' ? entry.ta : entry.en;
}

export function findDistrictCoordinates(districtName) {
  if (!districtName) return TAMIL_NADU_DISTRICTS[0];
  const normalized = districtName.trim().toLowerCase();
  return (
    TAMIL_NADU_DISTRICTS.find(
      (d) =>
        d.name.toLowerCase() === normalized ||
        normalized.includes(d.name.toLowerCase()) ||
        d.name.toLowerCase().includes(normalized)
    ) || TAMIL_NADU_DISTRICTS[0]
  );
}

/**
 * Fetches current weather and 7-day daily agricultural metrics from Open-Meteo.
 */
export async function fetchDistrictWeather(lat, lon) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max'
  );
  url.searchParams.set('timezone', 'Asia/Kolkata');

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Open-Meteo weather request failed (${res.status})`);
  }
  const data = await res.json();

  const daily = (data.daily?.time || []).map((date, idx) => ({
    date,
    weatherCode: data.daily.weather_code?.[idx] ?? 0,
    tempMax: data.daily.temperature_2m_max?.[idx] ?? null,
    tempMin: data.daily.temperature_2m_min?.[idx] ?? null,
    rainMm: data.daily.precipitation_sum?.[idx] ?? 0,
    rainProb: data.daily.precipitation_probability_max?.[idx] ?? 0,
    windMax: data.daily.wind_speed_10m_max?.[idx] ?? 0,
  }));

  return {
    source: 'Open-Meteo Live Meteorological API',
    fetchedAt: new Date().toISOString(),
    current: {
      tempC: data.current?.temperature_2m ?? null,
      humidity: data.current?.relative_humidity_2m ?? null,
      precipitationMm: data.current?.precipitation ?? 0,
      windKmh: data.current?.wind_speed_10m ?? null,
      weatherCode: data.current?.weather_code ?? 0,
      time: data.current?.time ?? null,
    },
    daily,
  };
}
