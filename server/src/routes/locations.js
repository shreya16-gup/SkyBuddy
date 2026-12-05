import express from 'express';
import { requireAuth } from '../auth.js';

export function createLocationsRouter(db) {
  const router = express.Router();

  router.get('/', requireAuth, (req, res) => {
    const locations = db
      .prepare(
        `SELECT id, name, region, country, latitude, longitude, timezone, is_default as isDefault, created_at as createdAt
         FROM saved_locations
         WHERE user_id = ?
         ORDER BY is_default DESC, id DESC`
      )
      .all(req.user.id);
    res.json({ locations });
  });

  router.post('/', requireAuth, (req, res) => {
    const name = String(req.body?.name || '').trim();
    const region = String(req.body?.region || '').trim();
    const country = String(req.body?.country || '').trim();
    const latitude = Number(req.body?.latitude);
    const longitude = Number(req.body?.longitude);
    const timezone = String(req.body?.timezone || 'auto').trim();
    const isDefault = Boolean(req.body?.isDefault);

    if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({ error: 'Location name, latitude, and longitude are required.' });
    }

    // Prevent exact or same-place duplicates without blocking distinct nearby landmarks
    const existing = db
      .prepare(
        `SELECT id, name, region, country, latitude, longitude, timezone, is_default as isDefault
         FROM saved_locations
         WHERE user_id = ?
           AND (
             (ABS(latitude - ?) < 0.004 AND ABS(longitude - ?) < 0.004)
             OR (LOWER(name) = LOWER(?) AND ABS(latitude - ?) < 0.05 AND ABS(longitude - ?) < 0.05)
           )`
      )
      .get(req.user.id, latitude, longitude, name, latitude, longitude);

    if (existing) {
      if (isDefault) {
        db.prepare('UPDATE saved_locations SET is_default = 0 WHERE user_id = ?').run(req.user.id);
        db.prepare('UPDATE saved_locations SET is_default = 1 WHERE id = ?').run(existing.id);
        existing.isDefault = 1;
      }
      return res.status(200).json({ location: existing, alreadySaved: true });
    }

    const countRow = db
      .prepare('SELECT COUNT(*) as cnt FROM saved_locations WHERE user_id = ?')
      .get(req.user.id);
    const shouldBeDefault = isDefault || countRow.cnt === 0 ? 1 : 0;

    if (shouldBeDefault) {
      db.prepare('UPDATE saved_locations SET is_default = 0 WHERE user_id = ?').run(req.user.id);
    }

    const result = db
      .prepare(
        `INSERT INTO saved_locations (user_id, name, region, country, latitude, longitude, timezone, is_default, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(req.user.id, name, region, country, latitude, longitude, timezone, shouldBeDefault, new Date().toISOString());

    const created = db
      .prepare(
        `SELECT id, name, region, country, latitude, longitude, timezone, is_default as isDefault, created_at as createdAt
         FROM saved_locations WHERE id = ?`
      )
      .get(Number(result.lastInsertRowid));

    res.status(201).json({ location: created });
  });

  router.patch('/:id/default', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const target = db
      .prepare('SELECT id FROM saved_locations WHERE id = ? AND user_id = ?')
      .get(id, req.user.id);
    if (!target) {
      return res.status(404).json({ error: 'Saved location not found.' });
    }

    db.prepare('UPDATE saved_locations SET is_default = 0 WHERE user_id = ?').run(req.user.id);
    db.prepare('UPDATE saved_locations SET is_default = 1 WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  router.delete('/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const target = db
      .prepare('SELECT id, is_default FROM saved_locations WHERE id = ? AND user_id = ?')
      .get(id, req.user.id);
    if (!target) {
      return res.status(404).json({ error: 'Saved location not found.' });
    }

    db.prepare('DELETE FROM saved_locations WHERE id = ? AND user_id = ?').run(id, req.user.id);

    if (target.is_default) {
      const next = db
        .prepare('SELECT id FROM saved_locations WHERE user_id = ? ORDER BY id DESC LIMIT 1')
        .get(req.user.id);
      if (next) {
        db.prepare('UPDATE saved_locations SET is_default = 1 WHERE id = ?').run(next.id);
      }
    }

    res.json({ ok: true });
  });

  return router;
}
