import { ArrowRight, CloudSun, Microscope, Sprout } from 'lucide-react';
import { useState } from 'react';
import { translations, getWeatherLabel } from '../i18n/translations.ts';
import {
  AppLanguage,
  NavSection,
  PredictionRecord,
  UserProfile,
  WeatherForecastData,
} from '../types/agriculture.ts';

interface OverviewPanelProps {
  language: AppLanguage;
  profile: UserProfile;
  predictions: PredictionRecord[];
  weather: WeatherForecastData | null;
  onNavigate: (section: NavSection) => void;
}

export function OverviewPanel({
  language,
  profile,
  predictions,
  weather,
  onNavigate,
}: OverviewPanelProps) {
  const t = translations[language];
  const [fertImgErr, setFertImgErr] = useState(false);
  const [diseaseImgErr, setDiseaseImgErr] = useState(false);

  const fertilizerCount = predictions.filter((p) => p.type === 'fertilizer').length;
  const diseaseCount = predictions.filter((p) => p.type === 'disease').length;

  const formatDate = (ts: PredictionRecord['createdAt']): string => {
    if (!ts) return '—';
    const d = ts instanceof Date ? ts : new Date((ts.seconds ?? 0) * 1000);
    return d.toLocaleDateString(language === 'mr' ? 'mr-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-8">
      {/* Welcome Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-700">
            {t.overview.farmSummary}
          </p>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            {t.overview.welcome}, {profile.displayName}
          </h2>
          <p className="text-sm text-slate-600">
            {profile.district}
            {profile.taluka ? ` · ${profile.taluka}` : ''} · {profile.soilType} ·{' '}
            <span className="tabular-nums">{profile.farmAreaAcres}</span>{' '}
            {language === 'mr' ? 'एकर' : 'Acres'}
          </p>
        </div>
        {weather && (
          <button
            type="button"
            onClick={() => onNavigate('weather')}
            className="inline-flex items-center gap-3 px-4 py-2.5 bg-white border border-slate-200 hover:border-emerald-300 rounded-lg transition-colors text-left"
          >
            <CloudSun className="w-5 h-5 text-emerald-700 shrink-0" />
            <div className="text-xs">
              <div className="font-medium text-slate-900">
                {weather.location.name} ·{' '}
                <span className="font-mono-tabular">
                  {weather.current.temperatureC.toFixed(1)}°C
                </span>
              </div>
              <div className="text-slate-500">
                {getWeatherLabel(weather.current.weatherCode, language)} ·{' '}
                {t.weather.humidity}: {weather.current.humidityPercent}%
              </div>
            </div>
          </button>
        )}
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500">
            {t.overview.totalPredictions}
          </p>
          <p className="font-mono-tabular text-3xl font-semibold text-slate-900">
            {predictions.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500">
            {t.overview.fertilizerPlans}
          </p>
          <p className="font-mono-tabular text-3xl font-semibold text-emerald-700">
            {fertilizerCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500">
            {t.overview.diseaseScans}
          </p>
          <p className="font-mono-tabular text-3xl font-semibold text-slate-900">
            {diseaseCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500">
            {t.overview.liveTemp}
          </p>
          <p className="font-mono-tabular text-3xl font-semibold text-slate-900">
            {weather ? `${weather.current.temperatureC.toFixed(1)}°C` : '—'}
          </p>
        </div>
      </div>

      {/* Primary Decision Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row items-stretch">
          <div className="sm:w-52 shrink-0 bg-slate-100 relative min-h-[170px]">
            {!fertImgErr ? (
              <img
                src="/src/assets/images/soil_nutrient_lab_1796580363296.jpg"
                alt="Black cotton soil and NPK mineral fertilizers"
                referrerPolicy="no-referrer"
                onError={() => setFertImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-emerald-50 text-emerald-700">
                <Sprout className="w-10 h-10" />
              </div>
            )}
          </div>
          <div className="p-6 flex flex-col justify-between gap-4 flex-1">
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {t.overview.quickFertilizerTitle}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {t.overview.quickFertilizerDesc}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('fertilizer')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>{t.nav.fertilizer}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row items-stretch">
          <div className="sm:w-52 shrink-0 bg-slate-100 relative min-h-[170px]">
            {!diseaseImgErr ? (
              <img
                src="/src/assets/images/crop_disease_reference_1796580363997.jpg"
                alt="Soybean and cotton foliage reference"
                referrerPolicy="no-referrer"
                onError={() => setDiseaseImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-emerald-50 text-emerald-700">
                <Microscope className="w-10 h-10" />
              </div>
            )}
          </div>
          <div className="p-6 flex flex-col justify-between gap-4 flex-1">
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {t.overview.quickDiseaseTitle}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {t.overview.quickDiseaseDesc}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('disease')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>{t.nav.disease}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Advisories Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t.overview.recentHistory}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
          >
            {t.nav.history} →
          </button>
        </div>

        {predictions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {t.overview.noHistory}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                  <th className="py-2.5 px-6">{t.history.colDate}</th>
                  <th className="py-2.5 px-4">{t.history.colType}</th>
                  <th className="py-2.5 px-4">{t.history.colCrop}</th>
                  <th className="py-2.5 px-4">{t.history.colTitle}</th>
                  <th className="py-2.5 px-6 text-right">{t.history.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {predictions.slice(0, 5).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-6 text-xs text-slate-500 font-mono-tabular whitespace-nowrap">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {item.type === 'fertilizer'
                        ? t.history.filterFertilizer
                        : t.history.filterDisease}
                    </td>
                    <td className="py-3 px-4 text-slate-900 whitespace-nowrap">
                      {item.crop}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-md truncate">
                      {item.title}
                    </td>
                    <td className="py-3 px-6 text-xs font-medium text-right text-slate-700 whitespace-nowrap">
                      {item.severityOrStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
