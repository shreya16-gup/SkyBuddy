export function samePlace(a, b) {
  const lat = Math.abs(a.latitude - b.latitude);
  const lon = Math.abs(a.longitude - b.longitude);
  return (lat < 0.004 && lon < 0.004) || (String(a.name).toLowerCase() === String(b.name).toLowerCase() && lat < 0.05 && lon < 0.05);
}
