export async function apiRequest(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function formatTemp(tempC, unit = 'C') {
  if (tempC == null || Number.isNaN(Number(tempC))) return '--';
  const val = unit === 'F' ? (Number(tempC) * 9) / 5 + 32 : Number(tempC);
  return `${Math.round(val)}°`;
}

export function formatWind(kmh, unit = 'kmh') {
  if (kmh == null || Number.isNaN(Number(kmh))) return '--';
  if (unit === 'mph') {
    return `${Math.round(Number(kmh) * 0.621371)} mph`;
  }
  return `${Math.round(Number(kmh))} km/h`;
}

export function formatClockTime(isoString) {
  if (!isoString) return '--';
  const match = String(isoString).match(/T(\d{2}:\d{2})/);
  if (match) return match[1];
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatHourLabel(isoString, index) {
  if (index === 0) return 'Now';
  const match = String(isoString).match(/T(\d{2}):\d{2}/);
  if (!match) return '--';
  const hour = Number(match[1]);
  if (hour === 0) return '12a';
  if (hour === 12) return '12p';
  return hour > 12 ? `${hour - 12}p` : `${hour}a`;
}

export function formatDayLabel(dateStr, index) {
  if (index === 0) return 'Today';
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, { weekday: 'short' });
}
