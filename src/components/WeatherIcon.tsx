import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  className?: string;
}

export function WeatherIcon({ code, isDay = true, className = 'h-6 w-6' }: WeatherIconProps) {
  if (code >= 95) return <CloudLightning className={className} />;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return <CloudSnow className={className} />;
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return <CloudRain className={className} />;
  if (code >= 51 && code <= 57) return <CloudDrizzle className={className} />;
  if (code === 45 || code === 48) return <CloudFog className={className} />;
  if (code === 3) return <Cloud className={className} />;
  if (code === 2) return isDay ? <CloudSun className={className} /> : <Cloud className={className} />;
  return isDay ? <Sun className={className} /> : <Moon className={className} />;
}
