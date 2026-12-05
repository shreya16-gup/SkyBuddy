import React from 'react';
import {
  Droplets,
  Shirt,
  Sparkles,
  Sunrise,
  Sunset,
  Thermometer,
  Umbrella,
  Wind,
  Sun
} from 'lucide-react';
import WeatherIcon from './WeatherIcon.jsx';
import {
  formatClockTime,
  formatDayLabel,
  formatHourLabel,
  formatTemp,
  formatWind
} from '../utils/api.js';

export default function ForecastView({ weather, prefs, onBackToWorld }) {
  if (!weather) {
    return (
      <div className="panel-shell">
        <div className="empty-card">Loading real-time forecast data...</div>
      </div>
    );
  }

  const { current, hourly, daily, recommendations, location } = weather;
  const tempUnit = prefs?.tempUnit || 'C';
  const windUnit = prefs?.windUnit || 'kmh';

  return (
    <div className="panel-shell">
      <div className="panel-header">
        <div>
          <span className="eyebrow">Live Weather & Guidance</span>
          <h2>{location.name}</h2>
          <p className="subtle-meta">
            {[location.region, location.country].filter(Boolean).join(', ') || 'Selected location'}
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={onBackToWorld}>
          Back to World
        </button>
      </div>

      {/* Current Hero Summary */}
      <section className={`card hero-weather-card ${current.isDay === false ? "weather-night" : `weather-${current.scene || "sunny"}`}`}>
        <div className="hero-weather-main">
          <div className="hero-weather-art" aria-hidden="true"><WeatherIcon name={current.icon} size={76} strokeWidth={1.5} /></div>
          <div className="hero-temp-block">
            <span className="hero-temp">{formatTemp(current.temperature, tempUnit)}</span>
            <div>
              <div className="hero-condition">
                <WeatherIcon name={current.icon} size={22} />
                <span>{current.condition}</span>
              </div>
              <div className="subtle-meta">
                Feels like {formatTemp(current.feelsLike, tempUnit)} · H:{' '}
                {formatTemp(current.tempMax, tempUnit)} / L: {formatTemp(current.tempMin, tempUnit)}
              </div>
            </div>
          </div>
        </div>

        <div className="metrics-grid">
          <div className="metric-tile">
            <Droplets size={16} />
            <span>Humidity</span>
            <strong>{Math.round(current.humidity)}%</strong>
          </div>
          <div className="metric-tile">
            <Wind size={16} />
            <span>Wind</span>
            <strong>{formatWind(current.windSpeed, windUnit)}</strong>
          </div>
          <div className="metric-tile">
            <Sun size={16} />
            <span>UV Index</span>
            <strong>{Math.round(current.uvIndex ?? 0)}</strong>
          </div>
          <div className="metric-tile">
            <Umbrella size={16} />
            <span>Rain Chance</span>
            <strong>{Math.round(current.rainProbability ?? 0)}%</strong>
          </div>
          <div className="metric-tile">
            <Sunrise size={16} />
            <span>Sunrise</span>
            <strong>{formatClockTime(current.sunrise)}</strong>
          </div>
          <div className="metric-tile">
            <Sunset size={16} />
            <span>Sunset</span>
            <strong>{formatClockTime(current.sunset)}</strong>
          </div>
        </div>
      </section>

      {/* Smart Weather Care */}
      <section className="care-grid">
        <article className="card care-card">
          <div className="care-card-head">
            <WeatherIcon name="umbrella" size={40} />
            <h3>Umbrella Check</h3>
          </div>
          <strong>{recommendations.umbrella.title}</strong>
          <p>{recommendations.umbrella.detail}</p>
        </article>

        <article className="card care-card">
          <div className="care-card-head">
            <WeatherIcon name="shirt" size={40} />
            <h3>Outfit: {recommendations.outfit.summary}</h3>
          </div>
          <ul className="care-list">
            {recommendations.outfit.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>

        <article className="card care-card">
          <div className="care-card-head">
            <WeatherIcon name="sparkles" size={40} />
            <h3>Skincare & Sun ({recommendations.skincare.uvLevel} UV)</h3>
          </div>
          <ul className="care-list">
            {recommendations.skincare.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </article>
      </section>

      {/* Hourly Forecast */}
      <section className="card">
        <div className="section-title-row">
          <Thermometer size={17} />
          <h3>Next 24 Hours</h3>
        </div>
        <div className="hourly-strip">
          {(hourly || []).map((h, idx) => (
            <div key={h.time} className="hour-pill">
              <span className="hour-time">{formatHourLabel(h.time, idx)}</span>
              <WeatherIcon name={h.icon} size={18} />
              <strong>{formatTemp(h.temperature, tempUnit)}</strong>
              <span className="hour-rain">{Math.round(h.rainProbability ?? 0)}%</span>
            </div>
          ))}
        </div>
      </section>

      {/* 7-Day Forecast */}
      <section className="card">
        <div className="section-title-row">
          <Sun size={17} />
          <h3>7-Day Forecast</h3>
        </div>
        <div className="daily-list">
          {(daily || []).map((d, idx) => (
            <div key={d.date} className="daily-row">
              <span className="daily-name">{formatDayLabel(d.date, idx)}</span>
              <div className="daily-cond">
                <WeatherIcon name={d.icon} size={18} />
                <span>{d.condition}</span>
              </div>
              <span className="daily-rain">
                <Droplets size={13} /> {Math.round(d.rainProbabilityMax ?? 0)}%
              </span>
              <span className="daily-temps">
                <strong>{formatTemp(d.tempMax, tempUnit)}</strong>
                <span className="temp-low">{formatTemp(d.tempMin, tempUnit)}</span>
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
