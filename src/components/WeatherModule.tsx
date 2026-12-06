import React, { useState } from 'react';
import {
  CloudRain,
  CloudSun,
  Droplets,
  Loader2,
  Search,
  Thermometer,
  Wind,
} from 'lucide-react';
import { MAHARASHTRA_DISTRICTS } from '../lib/districts.ts';
import { getWeatherLabel, translations } from '../i18n/translations.ts';
import { AppLanguage, WeatherForecastData } from '../types/agriculture.ts';

interface WeatherModuleProps {
  language: AppLanguage;
  weather: WeatherForecastData | null;
  loading: boolean;
  errorMsg: string | null;
  selectedDistrictId: string;
  onSelectDistrict: (districtId: string) => void;
  onSearchLocation: (query: string) => void;
}

export function WeatherModule({
  language,
  weather,
  loading,
  errorMsg,
  selectedDistrictId,
  onSelectDistrict,
  onSearchLocation,
}: WeatherModuleProps) {
  const t = translations[language];
  const [searchInput, setSearchInput] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      onSearchLocation(searchInput.trim());
    }
  };

  const sprayLabel = (val: 'favorable' | 'caution' | 'avoid') => {
    if (val === 'favorable') return t.weather.favorable;
    if (val === 'caution') return t.weather.caution;
    return t.weather.avoid;
  };

  const irrigationLabel = (val: 'low' | 'moderate' | 'high') => {
    if (val === 'low') return t.weather.low;
    if (val === 'moderate') return t.weather.moderate;
    return t.weather.high;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            {t.weather.heading}
          </h2>
          <p className="text-sm text-slate-600">{t.weather.subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedDistrictId}
            onChange={(e) => onSelectDistrict(e.target.value)}
            aria-label={t.weather.districtSelect}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {MAHARASHTRA_DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                {language === 'mr' ? d.nameMr : d.nameEn}
              </option>
            ))}
          </select>

          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t.weather.searchPlaceholder}
                className="pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 w-52"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
            >
              {t.actions.searchLocation}
            </button>
          </form>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <Loader2 className="w-6 h-6 text-emerald-700 animate-spin mx-auto" />
          <p className="text-sm text-slate-600">Loading live telemetry...</p>
        </div>
      )}

      {weather && !loading && (
        <>
          {/* Current Telemetry Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Thermometer className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t.weather.temperature}</span>
              </div>
              <p className="font-mono-tabular text-2xl font-semibold text-slate-900">
                {weather.current.temperatureC.toFixed(1)}°C
              </p>
              <p className="text-xs text-slate-500">
                {getWeatherLabel(weather.current.weatherCode, language)}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Droplets className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t.weather.humidity}</span>
              </div>
              <p className="font-mono-tabular text-2xl font-semibold text-slate-900">
                {weather.current.humidityPercent}%
              </p>
              <p className="text-xs text-slate-500 font-mono-tabular">
                {weather.current.pressureHpa.toFixed(0)} hPa
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Wind className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t.weather.wind}</span>
              </div>
              <p className="font-mono-tabular text-2xl font-semibold text-slate-900">
                {weather.current.windSpeedKmh.toFixed(1)}
              </p>
              <p className="text-xs text-slate-500">km/h</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <CloudRain className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t.weather.precipitation}</span>
              </div>
              <p className="font-mono-tabular text-2xl font-semibold text-slate-900">
                {weather.current.precipitationMm.toFixed(1)}
              </p>
              <p className="text-xs text-slate-500">mm</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <CloudSun className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t.weather.soilTemp}</span>
              </div>
              <p className="font-mono-tabular text-2xl font-semibold text-slate-900">
                {weather.current.soilTempC !== null
                  ? `${weather.current.soilTempC.toFixed(1)}°C`
                  : '—'}
              </p>
              <p className="text-xs text-slate-500">{weather.location.name}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="text-xs text-slate-500">{t.weather.soilMoisture}</div>
              <p className="font-mono-tabular text-2xl font-semibold text-slate-900">
                {weather.current.soilMoisture !== null
                  ? `${(weather.current.soilMoisture * 100).toFixed(0)}%`
                  : '—'}
              </p>
              <p className="text-xs text-slate-500">0–1 cm</p>
            </div>
          </div>

          {/* Agronomic Operational Advisories */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">{t.weather.sprayWindow}</p>
                <p className="font-display text-base font-semibold text-slate-900 mt-0.5">
                  {sprayLabel(weather.advisory.sprayWindow)}
                </p>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${
                  weather.advisory.sprayWindow === 'favorable'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : weather.advisory.sprayWindow === 'caution'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-red-50 text-red-800 border-red-200'
                }`}
              >
                {weather.current.windSpeedKmh.toFixed(0)} km/h
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">{t.weather.irrigationNeed}</p>
                <p className="font-display text-base font-semibold text-slate-900 mt-0.5">
                  {irrigationLabel(weather.advisory.irrigationNeed)}
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-medium text-slate-600">
                ET₀ {weather.daily[0]?.evapotranspirationMm.toFixed(1) ?? '—'} mm
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">{t.weather.heatRisk}</p>
                <p className="font-display text-base font-semibold text-slate-900 mt-0.5">
                  {weather.advisory.heatStressRisk
                    ? t.weather.alert
                    : t.weather.normal}
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-medium text-slate-600">
                UV {weather.daily[0]?.uvMax.toFixed(1) ?? '—'}
              </span>
            </div>
          </div>

          {/* 7-Day Forecast Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {t.weather.forecastTitle}
              </h3>
              <span className="text-xs text-slate-500">
                {weather.location.name} ({weather.location.lat.toFixed(2)},{' '}
                {weather.location.lon.toFixed(2)})
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-6">{t.weather.colDate}</th>
                    <th className="py-2.5 px-4">{t.weather.colCondition}</th>
                    <th className="py-2.5 px-4 text-right">{t.weather.colTemp}</th>
                    <th className="py-2.5 px-4 text-right">{t.weather.colRain}</th>
                    <th className="py-2.5 px-4 text-right">{t.weather.colWind}</th>
                    <th className="py-2.5 px-4 text-right">{t.weather.colEt0}</th>
                    <th className="py-2.5 px-6 text-right">{t.weather.colUv}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {weather.daily.map((day) => (
                    <tr key={day.date} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 font-mono-tabular text-xs text-slate-700 whitespace-nowrap">
                        {day.date}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-800 whitespace-nowrap">
                        {getWeatherLabel(day.weatherCode, language)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-900 whitespace-nowrap">
                        {day.tempMinC.toFixed(0)}° / {day.tempMaxC.toFixed(0)}°
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-700 whitespace-nowrap">
                        {day.precipMm.toFixed(1)} mm · {day.precipProbPercent}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-700 whitespace-nowrap">
                        {day.windMaxKmh.toFixed(0)} km/h
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-700 whitespace-nowrap">
                        {day.evapotranspirationMm.toFixed(1)}
                      </td>
                      <td className="py-3 px-6 text-right font-mono-tabular text-xs text-slate-700 whitespace-nowrap">
                        {day.uvMax.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
