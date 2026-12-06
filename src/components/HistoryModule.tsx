import { useMemo, useState } from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Archive, Search, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { translations } from '../i18n/translations.ts';
import { AppLanguage, PredictionRecord } from '../types/agriculture.ts';

interface HistoryModuleProps {
  language: AppLanguage;
  predictions: PredictionRecord[];
}

export function HistoryModule({ language, predictions }: HistoryModuleProps) {
  const t = translations[language];
  const [filterType, setFilterType] = useState<'all' | 'fertilizer' | 'disease'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<PredictionRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return predictions.filter((item) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (!q) return true;
      return (
        item.crop.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q)
      );
    });
  }, [predictions, filterType, searchQuery]);

  const formatDate = (ts: PredictionRecord['createdAt']): string => {
    if (!ts) return '—';
    const d = ts instanceof Date ? ts : new Date((ts.seconds ?? 0) * 1000);
    return d.toLocaleDateString(language === 'mr' ? 'mr-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleArchive = async (item: PredictionRecord) => {
    if (item.status === 'archived') return;
    setBusyId(item.id);
    const path = `predictions/${item.id}`;
    try {
      await updateDoc(doc(db, 'predictions', item.id), {
        status: 'archived',
      });
      if (selected?.id === item.id) {
        setSelected({ ...item, status: 'archived' });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: PredictionRecord) => {
    setBusyId(item.id);
    const path = `predictions/${item.id}`;
    try {
      await deleteDoc(doc(db, 'predictions', item.id));
      if (selected?.id === item.id) {
        setSelected(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            {t.history.heading}
          </h2>
          <p className="text-sm text-slate-600">{t.history.subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filterType === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.history.filterAll}
            </button>
            <button
              type="button"
              onClick={() => setFilterType('fertilizer')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filterType === 'fertilizer'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.history.filterFertilizer}
            </button>
            <button
              type="button"
              onClick={() => setFilterType('disease')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filterType === 'disease'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.history.filterDisease}
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.history.searchPlaceholder}
              className="pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 w-64"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Table List */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              {t.history.empty}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-5">{t.history.colDate}</th>
                    <th className="py-2.5 px-3">{t.history.colCrop}</th>
                    <th className="py-2.5 px-3">{t.history.colTitle}</th>
                    <th className="py-2.5 px-3">{t.history.colStatus}</th>
                    <th className="py-2.5 px-5 text-right">{t.history.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((item) => {
                    const isSelected = selected?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelected(item)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-5 font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(item.createdAt)}
                        </td>
                        <td className="py-3 px-3 text-xs font-medium text-slate-900 whitespace-nowrap">
                          {item.crop}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700 max-w-[200px] truncate">
                          {item.title}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {item.severityOrStatus}
                        </td>
                        <td
                          className="py-3 px-5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            {item.status === 'active' && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => void handleArchive(item)}
                                title={t.actions.archiveRecord}
                                className="p-1.5 text-slate-400 hover:text-slate-700 rounded transition-colors"
                              >
                                <Archive className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleDelete(item)}
                              title={t.actions.deleteRecord}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detail Inspector */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          {!selected ? (
            <div className="py-14 text-center text-sm text-slate-500">
              {t.history.selectPrompt}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>
                    {selected.type === 'fertilizer'
                      ? t.history.filterFertilizer
                      : t.history.filterDisease}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selected.crop}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selected.district}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {formatDate(selected.createdAt)}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  {selected.title}
                </h3>
                <p className="text-xs font-medium text-emerald-800">
                  {selected.severityOrStatus} · {selected.status}
                </p>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {selected.summary}
              </p>

              {selected.type === 'fertilizer' &&
                selected.nitrogen !== undefined && (
                  <div className="grid grid-cols-4 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">N</span>
                      <span className="font-mono-tabular font-semibold">
                        {selected.nitrogen}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">P</span>
                      <span className="font-mono-tabular font-semibold">
                        {selected.phosphorus}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">K</span>
                      <span className="font-mono-tabular font-semibold">
                        {selected.potassium}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">pH</span>
                      <span className="font-mono-tabular font-semibold">
                        {selected.soilPh}
                      </span>
                    </div>
                  </div>
                )}

              {selected.dosageSummary && (
                <div className="space-y-1 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {selected.type === 'fertilizer'
                      ? t.fertilizer.scheduleTitle
                      : t.disease.chemicalTreatment}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selected.dosageSummary}
                  </p>
                </div>
              )}

              {selected.organicAdvice && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {selected.type === 'fertilizer'
                      ? t.fertilizer.organicAlt
                      : t.disease.organicRemedy}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selected.organicAdvice}
                  </p>
                </div>
              )}

              {selected.actionSteps && selected.actionSteps.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {selected.type === 'fertilizer'
                      ? t.fertilizer.actionSteps
                      : t.disease.preventiveSteps}
                  </h4>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
                    {selected.actionSteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
