import React from 'react';
const icons = new Set(['sun','moon','cloud','cloud-sun','cloud-rain','cloud-drizzle','cloud-lightning','cloud-fog','snowflake','umbrella','droplets','sparkles','shirt','footprints','coffee','flower','compass','map','pin','quest','logo','sage','marigold','bluebell','chamomile']);
export default function WeatherIcon({name,size=18,className=''}) {
  const icon = icons.has(name) ? name : 'cloud';
  return <img src={`${import.meta.env.BASE_URL}pixel/${icon}.png`} width={size} height={size} className={`weather-icon pixel-icon icon-${icon} ${className}`} alt="" aria-hidden="true" draggable="false" />;
}
