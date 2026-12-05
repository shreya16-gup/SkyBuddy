import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Leaf, MapPin, Wind } from 'lucide-react';
import { apiRequest, formatTemp, formatWind } from '../utils/api.js';
import WeatherIcon from './WeatherIcon.jsx';

export default function MapView({ activeLocation, savedLocations, weather, prefs, onSwitchWorldLocation }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);

  const [inspectedBundle, setInspectedBundle] = useState(weather);
  const [loadingSpot, setLoadingSpot] = useState(false);
  const [spotError, setSpotError] = useState('');

  useEffect(() => {
    setInspectedBundle(weather);
  }, [weather]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const startLat = activeLocation?.latitude ?? 51.5074;
    const startLon = activeLocation?.longitude ?? -0.1278;

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLon],
      zoom: 8,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    map.on('click', async (e) => {
      const { lat, lng } = e.latlng;
      setLoadingSpot(true);
      setSpotError('');
      try {
        const rev = await apiRequest(
          `/api/weather/reverse?lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}`
        ).catch(() => ({
          location: { name: `Map Spot (${lat.toFixed(2)}, ${lng.toFixed(2)})`, latitude: lat, longitude: lng }
        }));
        const loc = rev.location || {};
        const bundle = await apiRequest(
          `/api/weather?lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}&name=${encodeURIComponent(
            loc.name || ''
          )}&region=${encodeURIComponent(loc.region || '')}&country=${encodeURIComponent(loc.country || '')}`
        );
        setInspectedBundle(bundle);
      } catch (err) {
        setSpotError(err.message || 'Could not load weather for that map point.');
      } finally {
        setLoadingSpot(false);
      }
    });

    setTimeout(() => map.invalidateSize(), 200);

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Update markers & center when active/saved/inspected changes
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const addMarker = (loc, variant) => {
      const isPin = variant === 'inspected';
      const color = variant === 'active' ? '#5e6e48' : isPin ? '#d9a441' : '#6c8599';
      const marker = L.circleMarker([loc.latitude, loc.longitude], {
        radius: isPin ? 10 : 8,
        fillColor: color,
        color: '#fbf8f2',
        weight: 2.5,
        fillOpacity: 0.92
      });
      marker.bindTooltip(loc.name || 'Location', { direction: 'top', offset: [0, -6] });
      marker.on('click', async (ev) => {
        L.DomEvent.stopPropagation(ev);
        setLoadingSpot(true);
        setSpotError('');
        try {
          const bundle = await apiRequest(
            `/api/weather?lat=${loc.latitude}&lon=${loc.longitude}&name=${encodeURIComponent(
              loc.name || ''
            )}&region=${encodeURIComponent(loc.region || '')}&country=${encodeURIComponent(loc.country || '')}`
          );
          setInspectedBundle(bundle);
        } catch (err) {
          setSpotError(err.message || 'Could not load marker weather.');
        } finally {
          setLoadingSpot(false);
        }
      });
      marker.addTo(layer);
    };

    (savedLocations || []).forEach((loc) => addMarker(loc, 'saved'));
    if (activeLocation) addMarker(activeLocation, 'active');
    if (inspectedBundle?.location) addMarker(inspectedBundle.location, 'inspected');
  }, [activeLocation, savedLocations, inspectedBundle]);

  useEffect(() => {
    if (mapRef.current && activeLocation) {
      mapRef.current.panTo([activeLocation.latitude, activeLocation.longitude]);
    }
  }, [activeLocation?.latitude, activeLocation?.longitude]);

  const tempUnit = prefs?.tempUnit || 'C';
  const windUnit = prefs?.windUnit || 'kmh';
  const aq = inspectedBundle?.airQuality;
  const cur = inspectedBundle?.current;
  const loc = inspectedBundle?.location;

  return (
    <div className="panel-shell">
      <div className="panel-header">
        <div>
          <span className="eyebrow">Atlas & Air Quality</span>
          <h2>Interactive Weather Map</h2>
          <p className="subtle-meta">
            Tap any marker or click anywhere on the map to check live weather and real air quality.
          </p>
        </div>
      </div>

      <div className="map-layout">
        <div className="card map-frame-card">
          <div ref={mapContainerRef} className="leaflet-map-box" />
        </div>

        <div className="map-inspector-col">
          {loadingSpot && <div className="card">Fetching real weather & AQI...</div>}
          {spotError && <div className="alert-banner warning">{spotError}</div>}

          {inspectedBundle && cur && loc && (
            <>
              <section className="card">
                <div className="inspector-head">
                  <div>
                    <span className="eyebrow">Selected Map Spot</span>
                    <h3>{loc.name}</h3>
                    <p className="subtle-meta">
                      {[loc.region, loc.country].filter(Boolean).join(', ') ||
                        `${loc.latitude.toFixed(2)}°, ${loc.longitude.toFixed(2)}°`}
                    </p>
                  </div>
                  <div className="inspector-temp">
                    <WeatherIcon name={cur.icon} size={22} />
                    <strong>{formatTemp(cur.temperature, tempUnit)}</strong>
                  </div>
                </div>

                <div className="inspector-stats">
                  <span>{cur.condition}</span>
                  <span>
                    <Wind size={14} /> {formatWind(cur.windSpeed, windUnit)}
                  </span>
                  <span>Rain: {Math.round(cur.rainProbability ?? 0)}%</span>
                </div>

                <button
                  type="button"
                  className="btn-primary full-width"
                  style={{ marginTop: '0.85rem' }}
                  onClick={() => onSwitchWorldLocation(loc)}
                >
                  <MapPin size={16} /> Move SkyBuddy World Here
                </button>
              </section>

              <section className="card">
                <div className="section-title-row">
                  <Leaf size={17} />
                  <h3>Air Quality (Live)</h3>
                </div>

                {aq?.available ? (
                  <>
                    <div className={`aqi-badge ${aq.tone || 'good'}`}>
                      <strong>{aq.usAqi ?? aq.europeanAqi}</strong>
                      <div>
                        <span>{aq.usAqi != null ? 'US AQI' : 'EU AQI'}</span>
                        <strong>{aq.category}</strong>
                      </div>
                    </div>
                    <p className="aqi-desc">{aq.description}</p>
                    <p className="aqi-advice">
                      <strong>Outdoor Guidance:</strong> {aq.outdoorAdvice}
                    </p>
                    {aq.pollutants && (
                      <div className="pollutants-grid">
                        <div>
                          <span>PM2.5</span>
                          <strong>{aq.pollutants.pm2_5 ?? '--'} µg/m³</strong>
                        </div>
                        <div>
                          <span>PM10</span>
                          <strong>{aq.pollutants.pm10 ?? '--'} µg/m³</strong>
                        </div>
                        <div>
                          <span>Ozone (O₃)</span>
                          <strong>{aq.pollutants.ozone ?? '--'} µg/m³</strong>
                        </div>
                        <div>
                          <span>NO₂</span>
                          <strong>{aq.pollutants.nitrogenDioxide ?? '--'} µg/m³</strong>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="aqi-unavailable">
                    <strong>Air Quality Unavailable</strong>
                    <p>{aq?.description || 'Real-time AQI readings could not be retrieved for this spot.'}</p>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
