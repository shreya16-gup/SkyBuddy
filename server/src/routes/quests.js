import express from 'express';
import { requireAuth } from '../auth.js';
import { calculateLevelInfo } from '../db.js';
import { fetchWeatherBundle } from '../weather.js';

function formatQuest(row) {
  return {
    id: row.id,
    questDate: row.quest_date,
    locationKey: row.location_key,
    questKey: row.quest_key,
    title: row.title,
    description: row.description,
    icon: row.icon,
    xpReward: row.xp_reward,
    completed: Boolean(row.completed),
    completedAt: row.completed_at
  };
}

export function createQuestsRouter(db) {
  const router = express.Router();

  router.get('/', requireAuth, async (req, res) => {
    try {
      const lat = Number(req.query.lat);
      const lon = Number(req.query.lon);
      const fallbackDate = new Date().toISOString().slice(0, 10);

      let questDate = String(req.query.date || fallbackDate).slice(0, 10);
      let locationKey = 'default';
      let templates = null;

      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        locationKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
        const bundle = await fetchWeatherBundle({
          latitude: lat,
          longitude: lon,
          name: req.query.name ? String(req.query.name) : ''
        });
        questDate = bundle.location.localDate || questDate;
        templates = bundle.suggestedQuests;
      }

      if (templates && templates.length > 0) {
        // Remove uncompleted quests from a previous location today so switching locations updates active quests,
        // while keeping completed quests for today intact to prevent duplicate XP farming.
        db.prepare(
          `DELETE FROM daily_quests
           WHERE user_id = ? AND quest_date = ? AND completed = 0 AND location_key != ?`
        ).run(req.user.id, questDate, locationKey);

        const insertStmt = db.prepare(
          `INSERT OR IGNORE INTO daily_quests
           (user_id, quest_date, location_key, quest_key, title, description, icon, xp_reward, completed)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
        );

        const updateUncompletedStmt = db.prepare(
          `UPDATE daily_quests
           SET title = ?, description = ?, icon = ?, location_key = ?
           WHERE user_id = ? AND quest_date = ? AND quest_key = ? AND completed = 0`
        );

        for (const q of templates) {
          insertStmt.run(
            req.user.id,
            questDate,
            locationKey,
            q.questKey,
            q.title,
            q.description,
            q.icon,
            q.xpReward
          );
          updateUncompletedStmt.run(
            q.title,
            q.description,
            q.icon,
            locationKey,
            req.user.id,
            questDate,
            q.questKey
          );
        }
      }

      const rows = db
        .prepare(
          `SELECT * FROM daily_quests
           WHERE user_id = ? AND quest_date = ?
           ORDER BY completed ASC, id ASC`
        )
        .all(req.user.id, questDate);

      const userRow = db.prepare('SELECT xp FROM users WHERE id = ?').get(req.user.id);
      const levelInfo = calculateLevelInfo(userRow?.xp ?? 0);

      res.json({
        questDate,
        quests: rows.map(formatQuest),
        progress: levelInfo
      });
    } catch (err) {
      res.status(500).json({ error: err.message || 'Unable to load daily quests.' });
    }
  });

  router.post('/:id/complete', requireAuth, (req, res) => {
    const questId = Number(req.params.id);
    if (!Number.isInteger(questId)) {
      return res.status(400).json({ error: 'Invalid quest id.' });
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const quest = db
        .prepare('SELECT * FROM daily_quests WHERE id = ? AND user_id = ?')
        .get(questId, req.user.id);

      if (!quest) {
        db.exec('ROLLBACK');
        return res.status(404).json({ error: 'Quest not found.' });
      }

      if (quest.completed) {
        const userRow = db.prepare('SELECT xp FROM users WHERE id = ?').get(req.user.id);
        db.exec('COMMIT');
        return res.json({
          quest: formatQuest(quest),
          awardedXp: 0,
          alreadyCompleted: true,
          progress: calculateLevelInfo(userRow.xp)
        });
      }

      const completedAt = new Date().toISOString();
      const updateQuest = db
        .prepare(
          `UPDATE daily_quests
           SET completed = 1, completed_at = ?
           WHERE id = ? AND user_id = ? AND completed = 0`
        )
        .run(completedAt, questId, req.user.id);

      if (updateQuest.changes === 0) {
        const userRow = db.prepare('SELECT xp FROM users WHERE id = ?').get(req.user.id);
        db.exec('COMMIT');
        return res.json({
          quest: formatQuest({ ...quest, completed: 1 }),
          awardedXp: 0,
          alreadyCompleted: true,
          progress: calculateLevelInfo(userRow.xp)
        });
      }

      const userRow = db.prepare('SELECT xp FROM users WHERE id = ?').get(req.user.id);
      const nextXp = (userRow?.xp || 0) + quest.xp_reward;
      const levelInfo = calculateLevelInfo(nextXp);

      db.prepare('UPDATE users SET xp = ?, level = ? WHERE id = ?').run(
        levelInfo.xp,
        levelInfo.level,
        req.user.id
      );

      const updatedQuest = db.prepare('SELECT * FROM daily_quests WHERE id = ?').get(questId);
      db.exec('COMMIT');

      res.json({
        quest: formatQuest(updatedQuest),
        awardedXp: quest.xp_reward,
        alreadyCompleted: false,
        progress: levelInfo
      });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      res.status(500).json({ error: err.message || 'Could not complete quest.' });
    }
  });

  return router;
}
