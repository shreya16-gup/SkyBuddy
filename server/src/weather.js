const WMO_MAP = {
  0: { label: 'Clear Sky', category: 'sunny', icon: 'sun' },
  1: { label: 'Mainly Clear', category: 'sunny', icon: 'sun' },
  2: { label: 'Partly Cloudy', category: 'cloudy', icon: 'cloud-sun' },
  3: { label: 'Overcast', category: 'cloudy', icon: 'cloud' },
  45: { label: 'Foggy', category: 'foggy', icon: 'cloud-fog' },
  48: { label: 'Rime Fog', category: 'foggy', icon: 'cloud-fog' },
  51: { label: 'Light Drizzle', category: 'rainy', icon: 'cloud-drizzle' },
  53: { label: 'Drizzle', category: 'rainy', icon: 'cloud-drizzle' },
  55: { label: 'Dense Drizzle', category: 'rainy', icon: 'cloud-rain' },
  56: { label: 'Freezing Drizzle', category: 'rainy', icon: 'cloud-rain' },
  57: { label: 'Heavy Freezing Drizzle', category: 'rainy', icon: 'cloud-rain' },
  61: { label: 'Light Rain', category: 'rainy', icon: 'cloud-rain' },
  63: { label: 'Moderate Rain', category: 'rainy', icon: 'cloud-rain' },
  65: { label: 'Heavy Rain', category: 'rainy', icon: 'cloud-rain' },
  66: { label: 'Freezing Rain', category: 'rainy', icon: 'cloud-rain' },
  67: { label: 'Heavy Freezing Rain', category: 'rainy', icon: 'cloud-rain' },
  71: { label: 'Light Snow', category: 'snowy', icon: 'snowflake' },
  73: { label: 'Moderate Snow', category: 'snowy', icon: 'snowflake' },
  75: { label: 'Heavy Snow', category: 'snowy', icon: 'snowflake' },
  77: { label: 'Snow Grains', category: 'snowy', icon: 'snowflake' },
  80: { label: 'Rain Showers', category: 'rainy', icon: 'cloud-rain' },
  81: { label: 'Moderate Showers', category: 'rainy', icon: 'cloud-rain' },
  82: { label: 'Violent Showers', category: 'stormy', icon: 'cloud-lightning' },
  85: { label: 'Snow Showers', category: 'snowy', icon: 'snowflake' },
  86: { label: 'Heavy Snow Showers', category: 'snowy', icon: 'snowflake' },
  95: { label: 'Thunderstorm', category: 'stormy', icon: 'cloud-lightning' },
  96: { label: 'Storm with Hail', category: 'stormy', icon: 'cloud-lightning' },
  99: { label: 'Severe Thunderstorm', category: 'stormy', icon: 'cloud-lightning' }
};

export function interpretWmo(code, isDay = true) {
  const info = WMO_MAP[code] || { label: 'Changing Skies', category: 'cloudy', icon: 'cloud' };
  let scene = info.category;
  if (!isDay && (scene === 'sunny' || code === 2)) {
    scene = 'night';
  }
  return {
    code,
    label: !isDay && code <= 1 ? 'Clear Night' : info.label,
    category: info.category,
    scene,
    icon: !isDay && code <= 1 ? 'moon' : info.icon
  };
}

export function interpretAirQuality(aqCurrent) {
  if (!aqCurrent || (aqCurrent.us_aqi == null && aqCurrent.european_aqi == null)) {
    return {
      available: false,
      usAqi: null,
      europeanAqi: null,
      category: 'Unavailable',
      description: 'Live air-quality readings are currently unavailable for this location.',
      outdoorAdvice: 'Check local updates before strenuous outdoor activity.',
      pollutants: null
    };
  }

  const aqi = aqCurrent.us_aqi ?? aqCurrent.european_aqi;
  let category = 'Good';
  let description = 'Air is clean and fresh with low pollutant levels.';
  let outdoorAdvice = 'Great conditions for a walk, gardening, or outdoor exercise.';
  let tone = 'good';

  if (aqi > 200) {
    category = 'Very Unhealthy';
    description = 'Air quality is poor with elevated fine particulates.';
    outdoorAdvice = 'Prefer indoor cottage quests and keep windows closed.';
    tone = 'poor';
  } else if (aqi > 150) {
    category = 'Unhealthy';
    description = 'Noticeable air pollution that can affect outdoor comfort.';
    outdoorAdvice = 'Limit prolonged outdoor exertion and take breaks indoors.';
    tone = 'unhealthy';
  } else if (aqi > 100) {
    category = 'Sensitive Groups';
    description = 'Moderate-to-elevated particulates in the air.';
    outdoorAdvice = 'Gentle walks are fine; consider shorter outdoor sessions if sensitive.';
    tone = 'moderate-high';
  } else if (aqi > 50) {
    category = 'Moderate';
    description = 'Acceptable air quality with mild background particulates.';
    outdoorAdvice = 'Comfortable for most outdoor walks and errands.';
    tone = 'moderate';
  }

  return {
    available: true,
    usAqi: aqCurrent.us_aqi ?? null,
    europeanAqi: aqCurrent.european_aqi ?? null,
    category,
    tone,
    description,
    outdoorAdvice,
    pollutants: {
      pm2_5: aqCurrent.pm2_5 ?? null,
      pm10: aqCurrent.pm10 ?? null,
      ozone: aqCurrent.ozone ?? null,
      nitrogenDioxide: aqCurrent.nitrogen_dioxide ?? null,
      sulphurDioxide: aqCurrent.sulphur_dioxide ?? null,
      carbonMonoxide: aqCurrent.carbon_monoxide ?? null
    }
  };
}

export function buildRecommendations(current, hourly, todayDaily) {
  const temp = current.temperature;
  const feelsLike = current.feelsLike;
  const wind = current.windSpeed;
  const uv = current.uvIndex ?? 0;
  const humidity = current.humidity;
  const scene = current.scene;

  const next12Hours = (hourly || []).slice(0, 12);
  const maxRainProb = Math.max(
    current.rainProbability ?? 0,
    todayDaily?.rainProbabilityMax ?? 0,
    ...next12Hours.map((h) => h.rainProbability ?? 0)
  );
  const maxUvToday = Math.max(uv, todayDaily?.uvIndexMax ?? 0);

  const isRainy = scene === 'rainy' || scene === 'stormy' || maxRainProb >= 45;
  const isWindy = wind >= 24;
  const isCold = feelsLike <= 12;
  const isCool = feelsLike > 12 && feelsLike <= 18;
  const isHot = feelsLike >= 27;

  // Umbrella advice
  let umbrella;
  if (scene === 'stormy') {
    umbrella = {
      needed: true,
      title: 'Sturdy umbrella or hooded raincoat',
      detail: `Storm conditions with ${Math.round(maxRainProb)}% rain chance and ${Math.round(wind)} km/h gusts.`
    };
  } else if (scene === 'rainy' || maxRainProb >= 55) {
    umbrella = {
      needed: true,
      title: 'Pack an umbrella today',
      detail: `Up to ${Math.round(maxRainProb)}% chance of rain expected in the coming hours.`
    };
  } else if (maxRainProb >= 30) {
    umbrella = {
      needed: true,
      title: 'Keep a compact umbrella handy',
      detail: `Light passing showers are possible (${Math.round(maxRainProb)}% chance).`
    };
  } else {
    umbrella = {
      needed: false,
      title: 'No umbrella needed',
      detail: `Low rain chance (${Math.round(maxRainProb)}%) for the rest of the day.`
    };
  }

  // Outfit advice
  const outfitLayers = [];
  if (scene === 'snowy') {
    outfitLayers.push('Insulated winter coat, warm knitwear, and gloves');
    outfitLayers.push('Waterproof, grippy boots for snowy paths');
  } else if (isHot) {
    outfitLayers.push('Light, breathable cotton or linen layers');
  } else if (isCold) {
    outfitLayers.push('Warm jacket or insulated coat over a knit layer');
  } else if (isCool) {
    outfitLayers.push('Long sleeves with a light jacket or cardigan');
  } else {
    outfitLayers.push('Comfortable everyday tee or light overshirt');
  }

  if (scene === 'rainy' || scene === 'stormy') {
    outfitLayers.push('Water-resistant outer shell and closed, grippy shoes');
  } else if (scene !== 'snowy' && isWindy) {
    outfitLayers.push('Windproof outer layer to block brisk gusts');
  } else if (isHot && current.isDay) {
    outfitLayers.push('Breathable footwear and sunglasses');
  }

  const outfit = {
    summary:
      scene === 'snowy'
        ? 'Bundle up for snow'
        : isHot
        ? 'Stay cool and airy'
        : isCold
        ? 'Bundle up warmly'
        : isCool
        ? 'Cosy light layers'
        : 'Easy mild-weather layers',
    items: outfitLayers
  };

  // Skincare & Sun Protection (practical, non-medical)
  const skincareTips = [];
  if (current.isDay && maxUvToday >= 6) {
    skincareTips.push('High UV today — apply broad-spectrum sunscreen and wear a brimmed hat.');
  } else if (current.isDay && maxUvToday >= 3) {
    skincareTips.push('Moderate UV — apply sunscreen before spending time outdoors.');
  } else if (!current.isDay) {
    skincareTips.push('UV is minimal after sundown — great time for gentle evening skincare.');
  } else {
    skincareTips.push('Low UV right now — light daily SPF is still good for midday walks.');
  }

  if (humidity <= 40 || isCold || scene === 'snowy') {
    skincareTips.push('Air feels crisp or dry — apply a light moisturiser and lip balm.');
  } else if (isHot || humidity >= 75) {
    skincareTips.push('Keep a water bottle nearby and choose a lightweight, non-greasy moisturiser.');
  } else {
    skincareTips.push('Sip water regularly throughout the day to stay comfortably hydrated.');
  }

  const uvLevel = !current.isDay
    ? 'Minimal'
    : maxUvToday >= 8
    ? 'Very High'
    : maxUvToday >= 6
    ? 'High'
    : maxUvToday >= 3
    ? 'Moderate'
    : 'Low';

  const skincare = {
    uvLevel,
    tips: skincareTips
  };

  // Companion mood & messages
  const companionMessages = [];
  if (scene === 'snowy') {
    companionMessages.push('Fresh snowflakes are drifting across the meadow! Bundle up warm.');
    companionMessages.push('Watch your step on frosty paths and keep your hands cosy.');
  } else if (scene === 'rainy') {
    companionMessages.push("Don't forget your umbrella today!");
    companionMessages.push('Listen to the rain on the cottage roof.');
  } else if (scene === 'stormy') {
    companionMessages.push('Gusty skies outside! Stay cosy and carry a waterproof coat.');
    companionMessages.push('A warm drink inside the cottage sounds lovely right now.');
  } else if (scene === 'foggy') {
    companionMessages.push('Misty morning paths ahead — take your time walking.');
    companionMessages.push('The hills look mysterious in the fog today.');
  } else if (!current.isDay) {
    companionMessages.push('The stars are out over the meadow. Sleep well soon!');
    companionMessages.push('Cool evening air — bring a light layer if you step out.');
  } else if (maxUvToday >= 5) {
    companionMessages.push("It's sunny! Remember your sunscreen.");
    companionMessages.push('Golden sunlight across the garden today!');
  } else if (isCold) {
    companionMessages.push('Looks chilly. Carry a jacket.');
    companionMessages.push('Crisp air today — perfect for warm pockets and tea.');
  } else {
    companionMessages.push('Perfect weather for a little walk!');
    companionMessages.push('The garden flowers are loving this breeze.');
  }

  if (maxRainProb >= 50 && scene !== 'rainy' && scene !== 'stormy' && scene !== 'snowy') {
    companionMessages.unshift(`Rain might visit later (${Math.round(maxRainProb)}%) — pack an umbrella!`);
  }

  return {
    umbrella,
    outfit,
    skincare,
    companionMessages,
    companionMood:
      scene === 'stormy'
        ? 'cautious'
        : scene === 'rainy'
        ? 'umbrella'
        : scene === 'snowy' || isCold
        ? 'chilly'
        : !current.isDay
        ? 'sleepy'
        : scene === 'foggy'
        ? 'curious'
        : 'happy'
  };
}

export function generateQuestsForWeather(weather) {
  const { current, recommendations, daily } = weather;
  const today = daily?.[0];
  const maxRain = Math.max(current.rainProbability ?? 0, today?.rainProbabilityMax ?? 0);
  const maxUv = Math.max(current.uvIndex ?? 0, today?.uvIndexMax ?? 0);
  const feels = current.feelsLike;

  const quests = [
    {
      questKey: 'check_forecast',
      title: 'Check Today’s Sky',
      description: 'Inspect the hourly or 7-day forecast to plan your day.',
      icon: 'compass',
      xpReward: 20
    },
    {
      questKey: 'hydrate_water',
      title: feels >= 25 ? 'Extra Hydration Boost' : 'Drink Enough Water',
      description:
        feels >= 25
          ? 'Warm temperatures today — finish a full bottle of water.'
          : 'Pour a tall glass of water to keep your energy steady.',
      icon: 'droplets',
      xpReward: 25
    }
  ];

  if (maxRain >= 40 || current.scene === 'rainy' || current.scene === 'stormy') {
    quests.push({
      questKey: 'carry_umbrella',
      title: 'Pack Your Umbrella',
      description: `Rain probability is ${Math.round(maxRain)}% — keep an umbrella by the door.`,
      icon: 'umbrella',
      xpReward: 35
    });
  } else if (current.isDay && maxUv >= 3) {
    quests.push({
      questKey: 'apply_sunscreen',
      title: 'Apply Sunscreen',
      description: `UV index reaches ${Math.round(maxUv)} today — protect your skin before heading out.`,
      icon: 'sun',
      xpReward: 35
    });
  } else {
    quests.push({
      questKey: 'moisturise_care',
      title: 'Gentle Skin Care',
      description: recommendations.skincare.tips[0] || 'Keep skin comfortable with moisturiser.',
      icon: 'sparkles',
      xpReward: 30
    });
  }

  if (feels <= 15 || current.windSpeed >= 22 || current.scene === 'snowy') {
    quests.push({
      questKey: 'wear_jacket',
      title: current.scene === 'snowy' ? 'Bundle Up for Snow' : 'Layer Up Warmly',
      description:
        current.scene === 'snowy'
          ? `Snowy conditions (${Math.round(feels)}°C feels-like) — wear an insulated coat and grippy boots.`
          : `Feels like ${Math.round(feels)}°C with ${Math.round(current.windSpeed)} km/h breeze — grab a jacket.`,
      icon: current.scene === 'snowy' ? 'snowflake' : 'shirt',
      xpReward: 30
    });
  } else if (current.scene !== 'stormy' && current.scene !== 'rainy') {
    quests.push({
      questKey: 'mindful_walk',
      title: 'Take a Short Walk',
      description: 'Conditions look inviting — step outside for 10 minutes of fresh air.',
      icon: 'footprints',
      xpReward: 40
    });
  } else {
    quests.push({
      questKey: 'cozy_cottage',
      title: 'Cozy Rainy Break',
      description: 'Brew something warm and check on your garden from the window.',
      icon: 'coffee',
      xpReward: 30
    });
  }

  quests.push({
    questKey: 'tend_garden',
    title: 'Visit the Cottage Garden',
    description: 'Tap the garden in your SkyBuddy world to see how today’s weather helps it grow.',
    icon: 'flower',
    xpReward: 25
  });

  return quests;
}

export async function fetchWeatherBundle({ latitude, longitude, name, region, country, timezone }) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error('Invalid coordinates provided.');
  }

  const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
  forecastUrl.searchParams.set('latitude', lat.toFixed(4));
  forecastUrl.searchParams.set('longitude', lon.toFixed(4));
  forecastUrl.searchParams.set('timezone', timezone || 'auto');
  forecastUrl.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,wind_speed_10m,uv_index'
  );
  forecastUrl.searchParams.set(
    'hourly',
    'temperature_2m,precipitation_probability,weather_code,uv_index,is_day'
  );
  forecastUrl.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,wind_speed_10m_max'
  );
  forecastUrl.searchParams.set('forecast_days', '7');

  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', lat.toFixed(4));
  aqUrl.searchParams.set('longitude', lon.toFixed(4));
  aqUrl.searchParams.set('timezone', timezone || 'auto');
  aqUrl.searchParams.set(
    'current',
    'us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );

  const [forecastRes, aqRes] = await Promise.all([
    fetch(forecastUrl, { signal: AbortSignal.timeout(10000) }),
    fetch(aqUrl, { signal: AbortSignal.timeout(10000) }).catch(() => null)
  ]);

  if (!forecastRes.ok) {
    throw new Error(`Weather provider responded with ${forecastRes.status}`);
  }

  const forecastJson = await forecastRes.json();
  let aqJson = null;
  if (aqRes && aqRes.ok) {
    aqJson = await aqRes.json().catch(() => null);
  }

  const cur = forecastJson.current || {};
  const isDay = Boolean(cur.is_day);
  const wmo = interpretWmo(Number(cur.weather_code ?? 0), isDay);

  // Align hourly slice to current location hour
  const hourlyRaw = forecastJson.hourly || {};
  const currentHourPrefix = String(cur.time || '').slice(0, 13);
  let startIdx = (hourlyRaw.time || []).findIndex((t) => t.startsWith(currentHourPrefix));
  if (startIdx < 0) startIdx = 0;

  const hourly = (hourlyRaw.time || [])
    .slice(startIdx, startIdx + 24)
    .map((time, offset) => {
      const idx = startIdx + offset;
      const hIsDay = Boolean(hourlyRaw.is_day?.[idx] ?? 1);
      const hWmo = interpretWmo(Number(hourlyRaw.weather_code?.[idx] ?? 0), hIsDay);
      return {
        time,
        temperature: hourlyRaw.temperature_2m?.[idx] ?? null,
        rainProbability: hourlyRaw.precipitation_probability?.[idx] ?? 0,
        uvIndex: hourlyRaw.uv_index?.[idx] ?? 0,
        isDay: hIsDay,
        condition: hWmo.label,
        scene: hWmo.scene,
        icon: hWmo.icon
      };
    });

  const dailyRaw = forecastJson.daily || {};
  const daily = (dailyRaw.time || []).map((date, idx) => {
    const dWmo = interpretWmo(Number(dailyRaw.weather_code?.[idx] ?? 0), true);
    return {
      date,
      tempMax: dailyRaw.temperature_2m_max?.[idx] ?? null,
      tempMin: dailyRaw.temperature_2m_min?.[idx] ?? null,
      sunrise: dailyRaw.sunrise?.[idx] ?? null,
      sunset: dailyRaw.sunset?.[idx] ?? null,
      uvIndexMax: dailyRaw.uv_index_max?.[idx] ?? 0,
      rainProbabilityMax: dailyRaw.precipitation_probability_max?.[idx] ?? 0,
      windSpeedMax: dailyRaw.wind_speed_10m_max?.[idx] ?? 0,
      condition: dWmo.label,
      scene: dWmo.scene,
      icon: dWmo.icon
    };
  });

  const currentRainProb = hourly[0]?.rainProbability ?? daily[0]?.rainProbabilityMax ?? 0;

  const current = {
    time: cur.time || new Date().toISOString(),
    temperature: cur.temperature_2m,
    feelsLike: cur.apparent_temperature,
    humidity: cur.relative_humidity_2m,
    windSpeed: cur.wind_speed_10m,
    uvIndex: cur.uv_index ?? hourly[0]?.uvIndex ?? 0,
    cloudCover: cur.cloud_cover ?? 0,
    precipitation: cur.precipitation ?? 0,
    rainProbability: currentRainProb,
    isDay,
    weatherCode: wmo.code,
    condition: wmo.label,
    category: wmo.category,
    scene: wmo.scene,
    icon: wmo.icon,
    sunrise: daily[0]?.sunrise ?? null,
    sunset: daily[0]?.sunset ?? null,
    tempMax: daily[0]?.tempMax ?? null,
    tempMin: daily[0]?.tempMin ?? null
  };

  const airQuality = interpretAirQuality(aqJson?.current);
  const recommendations = buildRecommendations(current, hourly, daily[0]);

  const location = {
    name: name || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
    region: region || '',
    country: country || '',
    latitude: lat,
    longitude: lon,
    timezone: forecastJson.timezone || timezone || 'auto',
    localDate: String(cur.time || new Date().toISOString()).slice(0, 10)
  };

  const bundle = {
    location,
    current,
    hourly,
    daily,
    airQuality,
    recommendations,
    fetchedAt: new Date().toISOString()
  };

  bundle.suggestedQuests = generateQuestsForWeather(bundle);
  return bundle;
}

export async function searchLocations(query) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) return [];

  // Handle "City, Country" inputs since Open-Meteo geocoding expects the city name alone
  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  const cityQuery = parts[0] || trimmed;
  const qualifier = parts.slice(1).join(' ').toLowerCase();

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', cityQuery);
  url.searchParams.set('count', '10');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`Location search failed (${res.status})`);
  }
  const data = await res.json();
  let mapped = (data.results || []).map((item) => ({
    id: item.id,
    name: item.name,
    region: item.admin1 || '',
    country: item.country || '',
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone || 'auto'
  }));

  if (qualifier && mapped.length > 0) {
    const filtered = mapped.filter((m) =>
      `${m.region} ${m.country}`.toLowerCase().includes(qualifier)
    );
    if (filtered.length > 0) mapped = filtered;
  }

  if (mapped.length > 0) {
    return mapped.slice(0, 8);
  }

  // Fallback to Nominatim for alternate spellings (e.g. "Bangaluru, india") or full queries
  try {
    const nomUrl = new URL('https://nominatim.openstreetmap.org/search');
    nomUrl.searchParams.set('q', trimmed);
    nomUrl.searchParams.set('format', 'jsonv2');
    nomUrl.searchParams.set('addressdetails', '1');
    nomUrl.searchParams.set('limit', '8');
    const nomRes = await fetch(nomUrl, {
      headers: { 'User-Agent': 'SkyBuddyWeatherGame/1.0' },
      signal: AbortSignal.timeout(6000)
    });
    if (!nomRes.ok) return [];
    const nomData = await nomRes.json();
    return (nomData || []).map((item, idx) => {
      const addr = item.address || {};
      const cityName =
        addr.city || addr.town || addr.village || addr.municipality || item.name || trimmed;
      return {
        id: item.place_id || idx,
        name: cityName,
        region: addr.state || addr.region || '',
        country: addr.country || '',
        latitude: Number(item.lat),
        longitude: Number(item.lon),
        timezone: 'auto'
      };
    });
  } catch {
    return [];
  }
}

export async function reverseLookupLocation(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  const fallback = {
    name: `Spot (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
    region: '',
    country: '',
    latitude: lat,
    longitude: lon,
    timezone: 'auto'
  };

  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lon));
    url.searchParams.set('zoom', '10');

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'SkyBuddyWeatherGame/1.0'
      },
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const addr = data.address || {};
    const name = addr.city || addr.town || addr.village || addr.county || data.name || fallback.name;
    return {
      name,
      region: addr.state || addr.region || '',
      country: addr.country || '',
      latitude: lat,
      longitude: lon,
      timezone: 'auto'
    };
  } catch {
    return fallback;
  }
}
