import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/index.js';
import {
  buildRecommendations,
  generateQuestsForWeather,
  interpretAirQuality,
  interpretWmo
} from '../src/weather.js';

function startTestServer() {
  const app = createApp({ dbPath: ':memory:' });
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`
      });
    });
  });
}

test('WMO weather interpreter maps sunny, rainy, stormy, foggy, and night scenes', () => {
  assert.equal(interpretWmo(0, true).scene, 'sunny');
  assert.equal(interpretWmo(0, false).scene, 'night');
  assert.equal(interpretWmo(3, true).scene, 'cloudy');
  assert.equal(interpretWmo(45, true).scene, 'foggy');
  assert.equal(interpretWmo(63, true).scene, 'rainy');
  assert.equal(interpretWmo(95, true).scene, 'stormy');
  assert.equal(interpretWmo(73, true).scene, 'snowy');
});

test('Air quality interpreter handles real data and unavailable state without inventing values', () => {
  const unavailable = interpretAirQuality(null);
  assert.equal(unavailable.available, false);
  assert.equal(unavailable.usAqi, null);

  const good = interpretAirQuality({ us_aqi: 28, pm2_5: 6.2, pm10: 12.1 });
  assert.equal(good.available, true);
  assert.equal(good.category, 'Good');
  assert.equal(good.pollutants.pm2_5, 6.2);
});

test('Recommendations and quest generation respond accurately to rainy & high-UV weather', () => {
  const rainyRec = buildRecommendations(
    { temperature: 11, feelsLike: 9, windSpeed: 28, uvIndex: 1, humidity: 88, scene: 'rainy', isDay: true, rainProbability: 80 },
    [],
    { rainProbabilityMax: 85, uvIndexMax: 2 }
  );
  assert.equal(rainyRec.umbrella.needed, true);
  assert.equal(rainyRec.companionMood, 'umbrella');

  const sunnyQuests = generateQuestsForWeather({
    current: { feelsLike: 28, windSpeed: 8, uvIndex: 7, rainProbability: 5, scene: 'sunny', isDay: true },
    recommendations: buildRecommendations(
      { temperature: 28, feelsLike: 28, windSpeed: 8, uvIndex: 7, humidity: 45, scene: 'sunny', isDay: true, rainProbability: 5 },
      [],
      { rainProbabilityMax: 5, uvIndexMax: 7 }
    ),
    daily: [{ rainProbabilityMax: 5, uvIndexMax: 7 }]
  });
  assert.ok(sunnyQuests.some((q) => q.questKey === 'apply_sunscreen'));
});

test('Auth, Saved Locations, and Idempotent Quest XP work end-to-end', async (t) => {
  // Stub only upstream providers; local HTTP requests still exercise real routes and SQLite.
  const realFetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    if (url.hostname === 'api.open-meteo.com') return Response.json({
      timezone: 'Asia/Tokyo', current: {time: '2026-12-05T12:00', is_day: 1, weather_code: 0, temperature_2m: 24, apparent_temperature: 24, relative_humidity_2m: 50, wind_speed_10m: 8, uv_index: 5},
      hourly: {time: ['2026-12-05T12:00'], precipitation_probability: [5]},
      daily: {time: ['2026-12-05'], uv_index_max: [5], precipitation_probability_max: [5]}
    });
    if (url.hostname === 'air-quality-api.open-meteo.com') return Response.json({current: {us_aqi: 25}});
    if (url.hostname === 'geocoding-api.open-meteo.com') return Response.json({results: [{id: 1, name: 'Bengaluru', country: 'India', latitude: 12.97, longitude: 77.59}]});
    return realFetch(input, options);
  });
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Register user
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'pip_explorer',
        email: 'pip@example.com',
        password: 'password123'
      })
    });
    assert.equal(regRes.status, 201);
    const cookie = regRes.headers.get('set-cookie').split(';')[0];
    const regJson = await regRes.json();
    assert.equal(regJson.user.username, 'pip_explorer');
    assert.equal(regJson.user.xp, 0);

    // 2. Verify /me works with session cookie
    const meRes = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
    const meJson = await meRes.json();
    assert.equal(meJson.user.email, 'pip@example.com');

    // 3. Save a favourite location and list it
    const locRes = await fetch(`${baseUrl}/api/locations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        name: 'Kyoto',
        region: 'Kyoto',
        country: 'Japan',
        latitude: 35.0116,
        longitude: 135.7681,
        timezone: 'Asia/Tokyo'
      })
    });
    assert.equal(locRes.status, 201);

    const listLocRes = await fetch(`${baseUrl}/api/locations`, { headers: { Cookie: cookie } });
    const listLocJson = await listLocRes.json();
    assert.equal(listLocJson.locations.length, 1);
    assert.equal(listLocJson.locations[0].name, 'Kyoto');

    // 4. Fetch quests for Kyoto (uses deterministic upstream fixture)
    const questsRes = await fetch(`${baseUrl}/api/quests?lat=35.0116&lon=135.7681&name=Kyoto`, {
      headers: { Cookie: cookie }
    });
    assert.equal(questsRes.status, 200, "Quest weather request must succeed");
    {
      const questsJson = await questsRes.json();
      assert.ok(questsJson.quests.length >= 4);
      const firstQuest = questsJson.quests[0];

      // Complete quest once -> awards XP
      const comp1 = await fetch(`${baseUrl}/api/quests/${firstQuest.id}/complete`, {
        method: 'POST',
        headers: { Cookie: cookie }
      });
      const comp1Json = await comp1.json();
      assert.equal(comp1Json.awardedXp, firstQuest.xpReward);
      assert.equal(comp1Json.progress.xp, firstQuest.xpReward);

      // Complete same quest again -> awards 0 XP (idempotent!)
      const comp2 = await fetch(`${baseUrl}/api/quests/${firstQuest.id}/complete`, {
        method: 'POST',
        headers: { Cookie: cookie }
      });
      const comp2Json = await comp2.json();
      assert.equal(comp2Json.awardedXp, 0);
      assert.equal(comp2Json.alreadyCompleted, true);
      assert.equal(comp2Json.progress.xp, firstQuest.xpReward);
    }

    // 5. Logout clears session
    await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookie }
    });
    const afterLogout = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
    const afterJson = await afterLogout.json();
    assert.equal(afterJson.user, null);

    // 6. Search handles "City, Country" & alternate spellings
    const searchRes = await fetch(`${baseUrl}/api/weather/search?q=${encodeURIComponent('Bangaluru, india')}`);
    assert.equal(searchRes.status, 200);
    const searchJson = await searchRes.json();
    assert.ok(Array.isArray(searchJson.results));
    assert.ok(searchJson.results.length > 0, 'Expected Bengaluru results for "Bangaluru, india"');
  } finally {
    server.close();
  }
});
