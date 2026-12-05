import { samePlace } from '../utils/places.js';
import React, { useState } from 'react';
import { Bookmark, Check, LocateFixed, MapPin, Search, Star, Trash2 } from 'lucide-react';
import { apiRequest } from '../utils/api.js';

export default function PlacesView({
  activeLocation,
  savedLocations,
  user,
  onSelectLocation,
  onSaveLocation,
  onDeleteLocation,
  onSetDefaultLocation,
  onUseCurrentLocation,
  geoStatus
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchError('Enter at least 2 characters to search.');
      return;
    }
    setSearching(true);
    setSearchError('');
    try {
      const data = await apiRequest(`/api/weather/search?q=${encodeURIComponent(trimmed)}`);
      setResults(data.results || []);
      if (!data.results?.length) {
        setSearchError('No matching cities or towns found.');
      }
    } catch (err) {
      setSearchError(err.message || 'Search failed.');
    } finally {
      setSearching(false);
    }
  };

  const isSaved = (loc) =>
    savedLocations.some(
      (s) => samePlace(s, loc)
    );

  const isActive = (loc) =>
    activeLocation &&
    samePlace(activeLocation, loc);

  return (
    <div className="panel-shell">
      <div className="panel-header">
        <div>
          <span className="eyebrow">World Compass</span>
          <h2>Places & Saved Spots</h2>
          <p className="subtle-meta">
            Switch locations to transform your voxel world, weather, quests, and recommendations.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={onUseCurrentLocation}
          disabled={geoStatus.loading}
        >
          <LocateFixed size={16} />
          {geoStatus.loading ? 'Locating...' : 'Use My Location'}
        </button>
      </div>

      {geoStatus.error && (
        <div className="alert-banner warning" role="alert">
          {geoStatus.error}
        </div>
      )}

      {/* Search Bar */}
      <form className="card search-card" onSubmit={handleSearch}>
        <div className="search-input-row">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city, town, or village (e.g. Kyoto, Bergen, Portland)..."
            aria-label="Search for a city or place"
          />
          <button type="submit" className="btn-primary" disabled={searching}>
            {searching ? 'Searching...' : 'Search'}
          </button>
        </div>
        {searchError && <p className="field-error">{searchError}</p>}

        {results.length > 0 && (
          <div className="search-results-list">
            {results.map((place) => {
              const saved = isSaved(place);
              return (
                <div key={`${place.id}-${place.latitude}`} className="place-row">
                  <button
                    type="button"
                    className="place-select-btn"
                    onClick={() => onSelectLocation(place)}
                  >
                    <MapPin size={16} />
                    <div>
                      <strong>{place.name}</strong>
                      <span>{[place.region, place.country].filter(Boolean).join(', ')}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="btn-icon-pill"
                    onClick={() => onSaveLocation(place)}
                    disabled={saved}
                    title={saved ? 'Already saved' : 'Save favourite'}
                  >
                    {saved ? <Check size={15} /> : <Bookmark size={15} />}
                    <span>{saved ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </form>

      {/* Saved Locations */}
      <section className="card">
        <div className="section-title-row">
          <Star size={17} />
          <h3>Saved Favourites</h3>
          <span className="pill-count">{savedLocations.length}</span>
        </div>

        {!user && (
          <p className="subtle-meta" style={{ marginBottom: '0.75rem' }}>
            Guest favourites are stored in this browser. Sign in to sync saved places to your account.
          </p>
        )}

        {savedLocations.length === 0 ? (
          <p className="subtle-meta">
            No saved places yet. Search above and press Save to bookmark your favourite spots.
          </p>
        ) : (
          <div className="saved-list">
            {savedLocations.map((loc) => {
              const active = isActive(loc);
              return (
                <div key={loc.id || `${loc.latitude}-${loc.longitude}`} className={`place-row ${active ? 'active' : ''}`}>
                  <button
                    type="button"
                    className="place-select-btn"
                    onClick={() => onSelectLocation(loc)}
                  >
                    <MapPin size={16} />
                    <div>
                      <strong>
                        {loc.name} {active && <span className="active-tag">Active</span>}
                      </strong>
                      <span>
                        {[loc.region, loc.country].filter(Boolean).join(', ') ||
                          `${Number(loc.latitude).toFixed(2)}, ${Number(loc.longitude).toFixed(2)}`}
                      </span>
                    </div>
                  </button>
                  <div className="place-actions">
                    {user && loc.id && !loc.isDefault && (
                      <button
                        type="button"
                        className="btn-ghost-sm"
                        onClick={() => onSetDefaultLocation(loc.id)}
                        title="Set as home location"
                      >
                        Set Home
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-icon-danger"
                      onClick={() => onDeleteLocation(loc)}
                      aria-label={`Remove ${loc.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
