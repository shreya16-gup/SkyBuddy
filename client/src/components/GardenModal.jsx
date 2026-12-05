import React from 'react';
import WeatherIcon from './WeatherIcon.jsx';
import { Droplets, Flower2, Sparkles, X } from 'lucide-react';

export default function GardenModal({ open, weather, wateredToday, onWaterGarden, onClose }) {
  if (!open) return null;

  const scene = weather?.current?.scene || 'sunny';
  const isNight = weather?.current?.isDay === false || scene === 'night';
  const humidity = weather?.current?.humidity ?? 55;
  const temp = weather?.current?.temperature ?? 20;

  let gardenNote = 'The sage and marigolds are soaking up gentle light along the path.';
  if (scene === 'rainy' || scene === 'stormy') {
    gardenNote = 'Natural rainfall is nourishing the soil beds—the lavender leaves look freshly washed.';
  } else if (scene === 'foggy') {
    gardenNote = 'Morning mist clings softly to the flower petals, keeping the soil cool and damp.';
  } else if (isNight) {
    gardenNote = 'Evening dew is settling over the chamomile blossoms under the stars.';
  } else if (temp >= 27) {
    gardenNote = 'Warm sunshine is brightening the marigolds—a splash of water keeps the roots happy.';
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Cottage Garden">
      <div className="modal-card">
        <div className="modal-head">
          <div className="section-title-row">
            <Flower2 size={18} />
            <h3>Cottage Garden Patch</h3>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <p className="garden-story">{gardenNote}</p>

        <div className="garden-plants-grid">
          <div className="garden-plant"><WeatherIcon name="sage" size={40} />
            <strong>Wild Sage</strong>
            <span>Air humidity: {Math.round(humidity)}%</span>
          </div>
          <div className="garden-plant"><WeatherIcon name="marigold" size={40} />
            <strong>Golden Marigolds</strong>
            <span>{scene === 'sunny' ? 'Blooming brightly' : 'Resting steadily'}</span>
          </div>
          <div className="garden-plant"><WeatherIcon name="bluebell" size={40} />
            <strong>Dusty Bluebells</strong>
            <span>{scene === 'rainy' ? 'Thriving in rain' : 'Gentle sway'}</span>
          </div>
          <div className="garden-plant"><WeatherIcon name="chamomile" size={40} />
            <strong>Chamomile</strong>
            <span>{isNight ? 'Resting for the evening' : 'Enjoying daylight'}</span>
          </div>
        </div>

        <div className="modal-actions" style={{ marginTop: '1rem' }}>
          <button type="button" className="btn-primary" onClick={onWaterGarden}>
            <Droplets size={16} />
            {wateredToday ? 'Mist Garden Again (no extra XP)' : 'Tend & Water Garden (+Quest)'}
          </button>
          {wateredToday && (
            <span className="garden-done-pill">
              <Sparkles size={14} /> Today’s garden quest already completed
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
