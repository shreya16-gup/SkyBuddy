import express from 'express';
import {
  fetchWeatherBundle,
  reverseLookupLocation,
  searchLocations
} from '../weather.js';

export function createWeatherRouter() {
  const router = express.Router();

  router.get('/search', async (req, res) => {
    try {
      const q = String(req.query.q || '').trim();
      if (q.length < 2) {
        return res.json({ results: [] });
      }
      const results = await searchLocations(q);
      res.json({ results });
    } catch (err) {
      res.status(502).json({ error: err.message || 'Unable to search locations right now.' });
    }
  });

  router.get('/reverse', async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return res.status(400).json({ error: 'Valid lat and lon parameters are required.' });
    }
    const location = await reverseLookupLocation(lat, lon);
    res.json({ location });
  });

  router.get('/', async (req, res) => {
    try {
      const lat = Number(req.query.lat);
      const lon = Number(req.query.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        return res.status(400).json({ error: 'Valid lat and lon query parameters are required.' });
      }
      const bundle = await fetchWeatherBundle({
        latitude: lat,
        longitude: lon,
        name: req.query.name ? String(req.query.name) : '',
        region: req.query.region ? String(req.query.region) : '',
        country: req.query.country ? String(req.query.country) : '',
        timezone: req.query.timezone ? String(req.query.timezone) : 'auto'
      });
      res.json(bundle);
    } catch (err) {
      res.status(502).json({ error: err.message || 'Failed to fetch live weather data.' });
    }
  });

  return router;
}
