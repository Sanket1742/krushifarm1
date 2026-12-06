import { translations } from '../i18n/translations.ts';
import { AppLanguage, NavSection, UserProfile } from '../types/agriculture.ts';

interface TopBarProps {
  activeSection: NavSection;
  language: AppLanguage;
  profile: UserProfile;
  onOpenProfileModal: () => void;
}

export function TopBar({
  activeSection,
  language,
  profile,
  onOpenProfileModal,
}: TopBarProps) {
  const t = translations[language];
  const sectionLabel = t.nav[activeSection];

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Contextual Breadcrumb */}
      <div className="flex items-center gap-2 text-sm min-w-0">
        <span className="text-slate-400 whitespace-nowrap shrink-0">
          {t.brandName}
        </span>
        <span className="text-slate-300" aria-hidden="true">
          /
        </span>
        <h1 className="font-display text-base font-semibold text-slate-900 truncate">
          {sectionLabel}
        </h1>
      </div>

      {/* Zone 2: Quiet Farm Context */}
      <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
        <span>{profile.district}</span>
        <span aria-hidden="true">·</span>
        <span>{profile.primaryCrop}</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{profile.farmAreaAcres} Acres</span>
      </div>

      {/* Zone 3: Single Primary Action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onOpenProfileModal}
          className="px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {t.actions.editProfile}
        </button>
      </div>
    </header>
  );
}
