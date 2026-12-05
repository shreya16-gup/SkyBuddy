import { samePlace } from './utils/places.js';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Compass,
  Flower2,
  Home,
  Map as MapIcon,
  MapPin,
  RefreshCw,
  ScrollText,
  Sparkles,
  Sun,
  User
} from 'lucide-react';
import VoxelWorld from './components/VoxelWorld.jsx';
import ForecastView from './components/ForecastView.jsx';
import QuestsView from './components/QuestsView.jsx';
import PlacesView from './components/PlacesView.jsx';
import MapView from './components/MapView.jsx';
import AuthModal from './components/AuthModal.jsx';
import GardenModal from './components/GardenModal.jsx';
import WeatherIcon from './components/WeatherIcon.jsx';
import { apiRequest, formatTemp } from './utils/api.js';

const DEFAULT_LOCATION = {
  name: 'London',
  region: 'England',
  country: 'United Kingdom',
  latitude: 51.5074,
  longitude: -0.1278,
  timezone: 'Europe/London'
};

const GUEST_STORAGE_KEY = 'skybuddy_guest_state_v1';

function calcLevel(xp = 0) {
  const safeXp = Math.max(0, Number(xp) || 0);
  const nextLevelXp = 120;
  const level = Math.floor(safeXp / nextLevelXp) + 1;
  const currentLevelXp = safeXp % nextLevelXp;
  return {
    xp: safeXp,
    level,
    currentLevelXp,
    nextLevelXp,
    progressPct: Math.round((currentLevelXp / nextLevelXp) * 100)
  };
}

function loadGuestState() {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveGuestState(next) {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('world');
  const [user, setUser] = useState(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  const [guestState, setGuestState] = useState(() => {
    const stored = loadGuestState();
    return (
      stored || {
        xp: 0,
        savedLocations: [DEFAULT_LOCATION],
        activeLocation: DEFAULT_LOCATION,
        questsByDate: {},
        prefs: { tempUnit: 'C', windUnit: 'kmh', companionName: 'Pip' }
      }
    );
  });

  const [activeLocation, setActiveLocation] = useState(
    () => guestState.activeLocation || DEFAULT_LOCATION
  );
  const [savedLocations, setSavedLocations] = useState([]);
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState('');

  const [quests, setQuests] = useState([]);
  const [questDate, setQuestDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [progress, setProgress] = useState(() => calcLevel(guestState.xp));

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [gardenModalOpen, setGardenModalOpen] = useState(false);
  const [companionPulse, setCompanionPulse] = useState(0);
  const [gardenPulse, setGardenPulse] = useState(0);
  const [speechIndex, setSpeechIndex] = useState(0);
  const [speechVisible, setSpeechVisible] = useState(true);
  const [toast, setToast] = useState(null);
  const [geoStatus, setGeoStatus] = useState({ loading: false, error: '' });

  const prefs = user?.preferences || guestState.prefs || { tempUnit: 'C', windUnit: 'kmh', companionName: 'Pip' };
  const companionName = prefs.companionName || 'Pip';

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  // Persist guest state
  useEffect(() => {
    saveGuestState(guestState);
  }, [guestState]);

  // Initial session check
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const me = await apiRequest('/api/auth/me');
        if (!mounted) return;
        if (me.user) {
          setUser(me.user);
          setProgress(calcLevel(me.user.xp));
          const locData = await apiRequest('/api/locations');
          if (!mounted) return;
          const locs = locData.locations || [];
          setSavedLocations(locs);
          const def = locs.find((l) => l.isDefault) || locs[0];
          if (def) setActiveLocation(def);
        } else {
          setSavedLocations(guestState.savedLocations || [DEFAULT_LOCATION]);
        }
      } catch {
        if (mounted) {
          setSavedLocations(guestState.savedLocations || [DEFAULT_LOCATION]);
        }
      } finally {
        if (mounted) setAuthLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Sync guest quests locally whenever weather updates for guest mode
  const syncGuestQuests = useCallback((weatherBundle) => {
    const dateKey = weatherBundle.location.localDate || new Date().toISOString().slice(0, 10);
    setQuestDate(dateKey);
    setGuestState((prev) => {
      const existing = prev.questsByDate?.[dateKey] || [];
      const completedMap = new Map(
        existing.filter((q) => q.completed).map((q) => [q.questKey, q])
      );
      const merged = (weatherBundle.suggestedQuests || []).map((q) => {
        const done = completedMap.get(q.questKey);
        return done
          ? done
          : {
              ...q,
              id: q.questKey,
              questDate: dateKey,
              completed: false
            };
      });
      // Include any extra completed quest from earlier location today
      existing.forEach((oldQ) => {
        if (oldQ.completed && !merged.some((m) => m.questKey === oldQ.questKey)) {
          merged.push(oldQ);
        }
      });

      const nextState = {
        ...prev,
        activeLocation: weatherBundle.location,
        questsByDate: { [dateKey]: merged }
      };
      setQuests(merged);
      setProgress(calcLevel(prev.xp));
      return nextState;
    });
  }, []);

  // Fetch real weather + sync quests when activeLocation or user changes
  const refreshWeatherAndQuests = useCallback(
    async (loc) => {
      if (!loc) return;
      setWeatherLoading(true);
      setWeatherError('');
      try {
        const params = new URLSearchParams({
          lat: String(loc.latitude),
          lon: String(loc.longitude),
          name: loc.name || '',
          region: loc.region || '',
          country: loc.country || '',
          timezone: loc.timezone || 'auto'
        });
        const bundle = await apiRequest(`/api/weather?${params.toString()}`);
        setWeather(bundle);
        setSpeechIndex(0);
        setSpeechVisible(true);

        if (user) {
          const qData = await apiRequest(
            `/api/quests?lat=${loc.latitude}&lon=${loc.longitude}&name=${encodeURIComponent(
              loc.name || ''
            )}&date=${encodeURIComponent(bundle.location.localDate || '')}`
          );
          setQuests(qData.quests || []);
          setQuestDate(qData.questDate);
          if (qData.progress) setProgress(qData.progress);
        } else {
          syncGuestQuests(bundle);
        }
      } catch (err) {
        setWeatherError(err.message || 'Unable to fetch live weather right now.');
      } finally {
        setWeatherLoading(false);
      }
    },
    [user, syncGuestQuests]
  );

  useEffect(() => {
    if (!authLoaded) return;
    refreshWeatherAndQuests(activeLocation);
  }, [authLoaded, activeLocation?.latitude, activeLocation?.longitude, user?.id]);

  // Complete a quest (idempotent)
  const handleCompleteQuest = useCallback(
    async (quest) => {
      if (!quest || quest.completed) return;

      if (user) {
        try {
          const res = await apiRequest(`/api/quests/${quest.id}/complete`, {
            method: 'POST'
          });
          setQuests((prev) => prev.map((q) => (q.id === quest.id ? res.quest : q)));
          if (res.progress) {
            setProgress(res.progress);
            setUser((u) => (u ? { ...u, xp: res.progress.xp, level: res.progress.level } : u));
          }
          if (res.awardedXp > 0) {
            setCompanionPulse((p) => p + 1);
            showToast(`Quest complete! +${res.awardedXp} XP`);
          }
        } catch (err) {
          showToast(err.message || 'Could not update quest.');
        }
      } else {
        setGuestState((prev) => {
          const dateList = prev.questsByDate?.[questDate] || [];
          const target = dateList.find((q) => q.questKey === quest.questKey);
          if (!target || target.completed) return prev;
          const nextList = dateList.map((q) =>
            q.questKey === quest.questKey ? { ...q, completed: true, completedAt: new Date().toISOString() } : q
          );
          const nextXp = (prev.xp || 0) + (target.xpReward || 25);
          const nextProg = calcLevel(nextXp);
          setQuests(nextList);
          setProgress(nextProg);
          setCompanionPulse((p) => p + 1);
          showToast(`Quest complete! +${target.xpReward} XP`);
          return {
            ...prev,
            xp: nextXp,
            questsByDate: { ...prev.questsByDate, [questDate]: nextList }
          };
        });
      }
    },
    [user, questDate, showToast]
  );

  const completeQuestByKey = useCallback(
    (questKey) => {
      const target = quests.find((q) => q.questKey === questKey && !q.completed);
      if (target) {
        handleCompleteQuest(target);
      }
    },
    [quests, handleCompleteQuest]
  );

  // Switch active location
  const handleSelectLocation = (loc, switchTab = true) => {
    setActiveLocation(loc);
    if (switchTab) setActiveTab('world');
    showToast(`Traveled to ${loc.name}`);
  };

  // Save favourite location
  const handleSaveLocation = async (loc) => {
    if (user) {
      try {
        const res = await apiRequest('/api/locations', {
          method: 'POST',
          body: JSON.stringify(loc)
        });
        const list = await apiRequest('/api/locations');
        setSavedLocations(list.locations || []);
        showToast(res.alreadySaved ? `${loc.name} is already saved` : `Saved ${loc.name}`);
      } catch (err) {
        showToast(err.message || 'Could not save place.');
      }
    } else {
      setGuestState((prev) => {
        const exists = (prev.savedLocations || []).some(
          (s) => samePlace(s, loc)
        );
        if (exists) return prev;
        const nextSaved = [loc, ...(prev.savedLocations || [])];
        setSavedLocations(nextSaved);
        showToast(`Saved ${loc.name}`);
        return { ...prev, savedLocations: nextSaved };
      });
    }
  };

  const handleDeleteLocation = async (loc) => {
    if (user && loc.id) {
      try {
        await apiRequest(`/api/locations/${loc.id}`, { method: 'DELETE' });
        const list = await apiRequest('/api/locations');
        setSavedLocations(list.locations || []);
        showToast(`Removed ${loc.name}`);
      } catch (err) {
        showToast(err.message || 'Could not remove place.');
      }
    } else {
      setGuestState((prev) => {
        const nextSaved = (prev.savedLocations || []).filter(
          (s) => !(samePlace(s, loc))
        );
        setSavedLocations(nextSaved);
        return { ...prev, savedLocations: nextSaved };
      });
    }
  };

  const handleSetDefaultLocation = async (id) => {
    if (!user) return;
    try {
      await apiRequest(`/api/locations/${id}/default`, { method: 'PATCH' });
      const list = await apiRequest('/api/locations');
      setSavedLocations(list.locations || []);
      showToast('Updated home location');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus({ loading: false, error: 'Geolocation is not supported by your browser.' });
      return;
    }
    setGeoStatus({ loading: true, error: '' });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const rev = await apiRequest(`/api/weather/reverse?lat=${latitude}&lon=${longitude}`);
          const loc = rev.location || {
            name: 'Current Location',
            latitude,
            longitude,
            timezone: 'auto'
          };
          setGeoStatus({ loading: false, error: '' });
          handleSelectLocation(loc, false);
        } catch {
          setGeoStatus({ loading: false, error: '' });
          handleSelectLocation({
            name: 'Current Location',
            latitude,
            longitude,
            timezone: 'auto'
          }, false);
        }
      },
      (err) => {
        const msg =
          err.code === 1
            ? 'Location access was denied. You can search for your city below instead.'
            : 'Unable to determine your location right now. Please try searching manually.';
        setGeoStatus({ loading: false, error: msg });
      },
      { timeout: 10000 }
    );
  };

  const handleAuthSuccess = async (loggedInUser) => {
    setUser(loggedInUser);
    setProgress(calcLevel(loggedInUser.xp));
    const locData = await apiRequest('/api/locations').catch(() => ({ locations: [] }));
    const locs = locData.locations || [];
    setSavedLocations(locs);
    if (locs.length > 0) {
      const def = locs.find((l) => l.isDefault) || locs[0];
      setActiveLocation(def);
    }
    showToast(`Welcome back, ${loggedInUser.username}!`);
  };

  const handleLogout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setSavedLocations(guestState.savedLocations || [DEFAULT_LOCATION]);
    setProgress(calcLevel(guestState.xp));
    setAuthModalOpen(false);
    showToast('Signed out — Guest mode active');
  };

  const handleUpdatePrefs = async (nextPrefs) => {
    if (user) {
      const data = await apiRequest('/api/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify(nextPrefs)
      });
      setUser(data.user);
    } else {
      setGuestState((prev) => ({ ...prev, prefs: nextPrefs }));
    }
  };

  // World Object Click Handlers
  const handleWorldInteract = useCallback(
    (type) => {
      if (type === 'cottage') {
        setActiveTab('quests');
      } else if (type === 'sky') {
        completeQuestByKey('check_forecast');
        setActiveTab('forecast');
      } else if (type === 'garden') {
        setGardenPulse((p) => p + 1);
        setGardenModalOpen(true);
      } else if (type === 'companion') {
        setCompanionPulse((p) => p + 1);
        setSpeechVisible(true);
        const msgs = weather?.recommendations?.companionMessages || ['Hello! Nice to see you today.'];
        setSpeechIndex((i) => (i + 1) % msgs.length);
      }
    },
    [weather, completeQuestByKey]
  );

  const handleOpenForecastTab = () => {
    completeQuestByKey('check_forecast');
    setActiveTab('forecast');
  };

  const handleWaterGarden = () => {
    setGardenPulse((p) => p + 1);
    completeQuestByKey('tend_garden');
    showToast('You tended the cottage garden!');
  };

  const companionMessage = useMemo(() => {
    const msgs = weather?.recommendations?.companionMessages;
    if (!msgs || msgs.length === 0) {
      return weatherLoading ? 'Checking the sky for you...' : `Tap me or explore the cottage!`;
    }
    return msgs[speechIndex % msgs.length];
  }, [weather, weatherLoading, speechIndex]);

  const uncompletedCount = quests.filter((q) => !q.completed).length;
  const gardenDoneToday = quests.some((q) => q.questKey === 'tend_garden' && q.completed);

  return (
    <div className={`app-shell tab-${activeTab} pixel-scene-${weather?.current?.isDay === false && !["rainy","stormy","snowy","foggy"].includes(weather?.current?.scene) ? "night" : (weather?.current?.scene || "sunny")}`}>
      {/* Persistent Top HUD */}
      <header className="top-hud">
        <button
          type="button"
          className="hud-pill location-pill"
          onClick={() => setActiveTab('places')}
          title="Switch or search location"
        >
          <MapPin size={15} />
          <span className="hud-loc-name">{activeLocation?.name || 'Select Place'}</span>
          {weather?.current && (
            <span className="hud-loc-cond">· {weather.current.condition}</span>
          )}
        </button>

        <div className="skybuddy-brand" aria-hidden="true"><WeatherIcon name="logo" size={32} /> SkyBuddy</div>
        <div className="hud-right-group">
          {weather?.current && (
            <button
              type="button"
              className="hud-pill temp-pill"
              onClick={handleOpenForecastTab}
              title="Open forecast"
            >
              <WeatherIcon name={weather.current.icon} size={16} />
              <strong>{formatTemp(weather.current.temperature, prefs.tempUnit)}</strong>
              <span className="hud-hi-lo">
                {formatTemp(weather.current.tempMax, prefs.tempUnit)}/
                {formatTemp(weather.current.tempMin, prefs.tempUnit)}
              </span>
            </button>
          )}

          <button
            type="button"
            className="hud-pill account-pill"
            onClick={() => setAuthModalOpen(true)}
            title="Account and preferences"
          >
            <User size={15} />
            <span>{user ? user.username : 'Guest'}</span>
            <span className="hud-lv">Lv.{progress.level}</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className={`main-stage ${activeTab === 'world' ? 'world-mode' : 'panel-mode'}`}>
        {activeTab === 'world' && (
          <div className="world-viewport">
            <VoxelWorld
              weather={weather}
              companionName={companionName}
              companionPulse={companionPulse}
              gardenPulse={gardenPulse}
              onInteract={handleWorldInteract}
            />

            {weatherError && (
              <div className="world-error-banner">
                <span>{weatherError}</span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => refreshWeatherAndQuests(activeLocation)}
                >
                  <RefreshCw size={14} /> Retry
                </button>
              </div>
            )}

            {/* Quick Interactive World Landmarks Strip */}
            <div className="world-landmarks-bar" aria-label="World interactive shortcuts">
              <button type="button" onClick={() => handleWorldInteract('cottage')}>
                <Home size={14} />
                <span>Cottage</span>
              </button>
              <button type="button" onClick={() => handleWorldInteract('companion')}>
                <Sparkles size={14} />
                <span>{companionName}</span>
              </button>
              <button type="button" onClick={() => handleWorldInteract('garden')}>
                <Flower2 size={14} />
                <span>Garden</span>
              </button>
              <button type="button" onClick={() => handleWorldInteract('sky')}>
                <Sun size={14} />
                <span>Sky</span>
              </button>
            </div>

            {/* Companion Speech Bubble */}
            {speechVisible && (
              <div className="companion-bubble" role="status">
                <div className="companion-bubble-head">
                  <strong>{companionName}</strong>
                  {weather?.recommendations?.umbrella?.needed && (
                    <span className="mini-care-tag">Pack Umbrella</span>
                  )}
                  {weather?.current?.isDay && (weather?.current?.uvIndex ?? 0) >= 3 && (
                    <span className="mini-care-tag">UV {Math.round(weather.current.uvIndex)}</span>
                  )}
                </div>
                <p>{companionMessage}</p>
                <div className="companion-bubble-actions">
                  <button type="button" onClick={() => handleWorldInteract('companion')}>
                    Wave &amp; Next Tip
                  </button>
                  <button type="button" onClick={handleOpenForecastTab}>
                    Outfit &amp; Care
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'forecast' && (
          <ForecastView
            weather={weather}
            prefs={prefs}
            onBackToWorld={() => setActiveTab('world')}
          />
        )}

        {activeTab === 'quests' && (
          <QuestsView
            quests={quests}
            progress={progress}
            questDate={questDate}
            user={user}
            locationName={activeLocation?.name || 'Your World'}
            onCompleteQuest={handleCompleteQuest}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {activeTab === 'places' && (
          <PlacesView
            activeLocation={activeLocation}
            savedLocations={savedLocations}
            user={user}
            onSelectLocation={handleSelectLocation}
            onSaveLocation={handleSaveLocation}
            onDeleteLocation={handleDeleteLocation}
            onSetDefaultLocation={handleSetDefaultLocation}
            onUseCurrentLocation={handleUseCurrentLocation}
            geoStatus={geoStatus}
          />
        )}

        {activeTab === 'map' && (
          <MapView
            activeLocation={activeLocation}
            savedLocations={savedLocations}
            weather={weather}
            prefs={prefs}
            onSwitchWorldLocation={handleSelectLocation}
          />
        )}
      </main>

      {/* Bottom Game Navigation Dock */}
      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-item ${activeTab === 'world' ? 'active' : ''}`}
          onClick={() => setActiveTab('world')}
        >
          <WeatherIcon name="compass" size={24} />
          <span>World</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'forecast' ? 'active' : ''}`}
          onClick={handleOpenForecastTab}
        >
          <WeatherIcon name="sun" size={24} />
          <span>Forecast</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'quests' ? 'active' : ''}`}
          onClick={() => setActiveTab('quests')}
        >
          <div className="nav-icon-wrap">
            <WeatherIcon name="quest" size={24} />
            {uncompletedCount > 0 && <span className="nav-badge">{uncompletedCount}</span>}
          </div>
          <span>Quests</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'places' ? 'active' : ''}`}
          onClick={() => setActiveTab('places')}
        >
          <WeatherIcon name="pin" size={24} />
          <span>Places</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => setActiveTab('map')}
        >
          <WeatherIcon name="map" size={24} />
          <span>Map</span>
        </button>
      </nav>

      {/* Modals */}
      <AuthModal
        open={authModalOpen}
        user={user}
        prefs={prefs}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
        onUpdatePrefs={handleUpdatePrefs}
      />

      <GardenModal
        open={gardenModalOpen}
        weather={weather}
        wateredToday={gardenDoneToday}
        onWaterGarden={handleWaterGarden}
        onClose={() => setGardenModalOpen(false)}
      />

      {toast && (
        <div className="toast-banner" role="status">
          <Award size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
