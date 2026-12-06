import { MAHARASHTRA_DISTRICTS } from '../src/lib/districts.ts';

export interface WeatherForecastResponse {
  location: {
    name: string;
    lat: number;
    lon: number;
  };
  current: {
    temperatureC: number;
    apparentTempC: number;
    humidityPercent: number;
    precipitationMm: number;
    windSpeedKmh: number;
    pressureHpa: number;
    weatherCode: number;
    soilTempC: number | null;
    soilMoisture: number | null;
  };
  advisory: {
    sprayWindow: 'favorable' | 'caution' | 'avoid';
    irrigationNeed: 'low' | 'moderate' | 'high';
    heatStressRisk: boolean;
  };
  daily: {
    date: string;
    weatherCode: number;
    tempMaxC: number;
    tempMinC: number;
    precipMm: number;
    precipProbPercent: number;
    windMaxKmh: number;
    evapotranspirationMm: number;
    uvMax: number;
  }[];
}

export async function fetchAgriculturalWeather(params: {
  districtId?: string;
  query?: string;
}): Promise<WeatherForecastResponse> {
  let targetLat = 18.5204;
  let targetLon = 73.8567;
  let locationName = 'Pune';

  if (params.query && params.query.trim().length > 0) {
    const cleanQuery = params.query.trim().slice(0, 80);
    const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
    geoUrl.searchParams.set('name', cleanQuery);
    geoUrl.searchParams.set('count', '1');
    geoUrl.searchParams.set('language', 'en');
    geoUrl.searchParams.set('format', 'json');

    const geoRes = await fetch(geoUrl.toString());
    if (!geoRes.ok) {
      throw new Error(`Geocoding service failed (${geoRes.status})`);
    }
    const geoJson = (await geoRes.json()) as {
      results?: Array<{ name: string; admin1?: string; latitude: number; longitude: number }>;
    };
    if (geoJson.results && geoJson.results.length > 0) {
      const hit = geoJson.results[0];
      targetLat = hit.latitude;
      targetLon = hit.longitude;
      locationName = hit.admin1 ? `${hit.name}, ${hit.admin1}` : hit.name;
    } else {
      throw new Error(`Location "${cleanQuery}" not found.`);
    }
  } else if (params.districtId) {
    const matched = MAHARASHTRA_DISTRICTS.find((d) => d.id === params.districtId);
    if (matched) {
      targetLat = matched.lat;
      targetLon = matched.lon;
      locationName = matched.nameEn;
    }
  }

  const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
  forecastUrl.searchParams.set('latitude', String(targetLat));
  forecastUrl.searchParams.set('longitude', String(targetLon));
  forecastUrl.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,surface_pressure'
  );
  forecastUrl.searchParams.set(
    'hourly',
    'soil_temperature_0cm,soil_moisture_0_to_1cm'
  );
  forecastUrl.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration,uv_index_max'
  );
  forecastUrl.searchParams.set('timezone', 'Asia/Kolkata');
  forecastUrl.searchParams.set('forecast_days', '7');

  const weatherRes = await fetch(forecastUrl.toString());
  if (!weatherRes.ok) {
    throw new Error(`Weather API failed (${weatherRes.status})`);
  }

  const data = (await weatherRes.json()) as {
    current: {
      temperature_2m: number;
      apparent_temperature: number;
      relative_humidity_2m: number;
      precipitation: number;
      wind_speed_10m: number;
      surface_pressure: number;
      weather_code: number;
    };
    hourly?: {
      soil_temperature_0cm?: number[];
      soil_moisture_0_to_1cm?: number[];
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_sum: number[];
      precipitation_probability_max: number[];
      wind_speed_10m_max: number[];
      et0_fao_evapotranspiration: number[];
      uv_index_max: number[];
    };
  };

  const todayPrecipProb = data.daily.precipitation_probability_max[0] ?? 0;
  const currentWind = data.current.wind_speed_10m;
  const todayEt0 = data.daily.et0_fao_evapotranspiration[0] ?? 4;
  const soilMoisture = data.hourly?.soil_moisture_0_to_1cm?.[0] ?? null;
  const soilTemp = data.hourly?.soil_temperature_0cm?.[0] ?? null;

  let sprayWindow: 'favorable' | 'caution' | 'avoid' = 'favorable';
  if (currentWind > 18 || todayPrecipProb >= 60 || data.current.precipitation > 0.5) {
    sprayWindow = 'avoid';
  } else if (currentWind > 11 || todayPrecipProb >= 30) {
    sprayWindow = 'caution';
  }

  let irrigationNeed: 'low' | 'moderate' | 'high' = 'moderate';
  if (todayPrecipProb >= 60 || (data.daily.precipitation_sum[0] ?? 0) > 8) {
    irrigationNeed = 'low';
  } else if (todayEt0 >= 5.2 || (soilMoisture !== null && soilMoisture < 0.16)) {
    irrigationNeed = 'high';
  }

  const daily = data.daily.time.map((date, idx) => ({
    date,
    weatherCode: data.daily.weather_code[idx] ?? 0,
    tempMaxC: data.daily.temperature_2m_max[idx] ?? 0,
    tempMinC: data.daily.temperature_2m_min[idx] ?? 0,
    precipMm: data.daily.precipitation_sum[idx] ?? 0,
    precipProbPercent: data.daily.precipitation_probability_max[idx] ?? 0,
    windMaxKmh: data.daily.wind_speed_10m_max[idx] ?? 0,
    evapotranspirationMm: data.daily.et0_fao_evapotranspiration[idx] ?? 0,
    uvMax: data.daily.uv_index_max[idx] ?? 0,
  }));

  return {
    location: {
      name: locationName,
      lat: targetLat,
      lon: targetLon,
    },
    current: {
      temperatureC: data.current.temperature_2m,
      apparentTempC: data.current.apparent_temperature,
      humidityPercent: data.current.relative_humidity_2m,
      precipitationMm: data.current.precipitation,
      windSpeedKmh: currentWind,
      pressureHpa: data.current.surface_pressure,
      weatherCode: data.current.weather_code,
      soilTempC: soilTemp,
      soilMoisture,
    },
    advisory: {
      sprayWindow,
      irrigationNeed,
      heatStressRisk: data.current.temperature_2m >= 38,
    },
    daily,
  };
}
