import React, { useState } from 'react';
import { Award, Check, Clock, Sparkles } from 'lucide-react';
import WeatherIcon from './WeatherIcon.jsx';

export default function QuestsView({
  quests,
  progress,
  questDate,
  user,
  locationName,
  onCompleteQuest,
  onOpenAuth
}) {
  const [justCompletedId, setJustCompletedId] = useState(null);

  const completedCount = quests.filter((q) => q.completed).length;
  const totalCount = quests.length;
  const dailyPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleToggle = async (quest) => {
    if (quest.completed) return;
    setJustCompletedId(quest.id);
    await onCompleteQuest(quest);
    setTimeout(() => setJustCompletedId(null), 900);
  };

  return (
    <div className="panel-shell">
      <div className="panel-header">
        <div>
          <span className="eyebrow">Cottage Noticeboard</span>
          <h2>Daily Quests</h2>
          <p className="subtle-meta">
            Tailored to today’s weather in {locationName} · Resets daily ({questDate})
          </p>
        </div>
        {!user && (
          <button type="button" className="btn-primary" onClick={onOpenAuth}>
            Sign In to Sync XP
          </button>
        )}
      </div>

      {/* Companion Level & XP Card */}
      <section className="card xp-overview-card">
        <div className="xp-level-badge">
          <Award size={24} />
          <div>
            <span>Explorer Level</span>
            <strong>Level {progress.level}</strong>
          </div>
        </div>
        <div className="xp-bars">
          <div className="xp-row-label">
            <span>Total XP: {progress.xp}</span>
            <span>
              {progress.currentLevelXp} / {progress.nextLevelXp} XP to Level {progress.level + 1}
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress.progressPct}%` }} />
          </div>

          <div className="xp-row-label" style={{ marginTop: '0.65rem' }}>
            <span>Today’s Quests</span>
            <span>
              {completedCount} of {totalCount} complete ({dailyPct}%)
            </span>
          </div>
          <div className="progress-track secondary">
            <div className="progress-fill sage" style={{ width: `${dailyPct}%` }} />
          </div>
        </div>
      </section>

      {/* Quest List */}
      <section className="quests-list">
        {quests.map((q) => {
          const isCelebrating = justCompletedId === q.id;
          return (
            <button
              key={q.id || q.questKey}
              type="button"
              onClick={() => handleToggle(q)}
              disabled={q.completed}
              className={`quest-card ${q.completed ? 'completed' : ''} ${
                isCelebrating ? 'celebrate' : ''
              }`}
            >
              <div className="quest-checkbox" aria-hidden="true">
                {q.completed ? <Check size={16} strokeWidth={3} /> : null}
              </div>
              <div className="quest-icon-badge">
                <WeatherIcon name={q.icon} size={20} />
              </div>
              <div className="quest-body">
                <div className="quest-title-row">
                  <strong>{q.title}</strong>
                  <span className="xp-chip">
                    <Sparkles size={12} /> +{q.xpReward} XP
                  </span>
                </div>
                <p>{q.description}</p>
              </div>
            </button>
          );
        })}
      </section>

      <div className="card subtle-note">
        <Clock size={16} />
        <span>
          {user
            ? 'Your XP and daily completion progress are saved securely to your SkyBuddy account.'
            : 'Guest mode saves today’s quests in this browser. Create an account anytime to keep progress across devices.'}
        </span>
      </div>
    </div>
  );
}
