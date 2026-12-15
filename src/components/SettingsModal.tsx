import {
  BarChart3,
  Check,
  Moon,
  Smartphone,
  Sun,
  User,
  UserPlus,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../engine/types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  playerName: string;
  savedPlayers: string[];
  onSaveNewPlayer: (name: string) => void;
  onSelectPlayer: (name: string) => void;
  onRemovePlayer: (name: string) => void;
  onOpenStats: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  hapticsEnabled: boolean;
  onToggleHaptics: () => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  playerName,
  savedPlayers,
  onSaveNewPlayer,
  onSelectPlayer,
  onRemovePlayer,
  onOpenStats,
  soundEnabled,
  onToggleSound,
  hapticsEnabled,
  onToggleHaptics,
  themeMode,
  onCycleTheme,
}) => {
  const [draftName, setDraftName] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraftName('');
    }
  }, [open]);

  if (!open) return null;

  const trimmedDraft = draftName.trim();
  const canSubmit = trimmedDraft.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSaveNewPlayer(trimmedDraft);
    setDraftName('');
  };

  const themeButtonClasses =
    themeMode === 'light'
      ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
      : themeMode === 'dark'
        ? 'border-indigo-400/70 bg-slate-800 text-indigo-100 hover:bg-slate-700'
        : 'border-sky-300 bg-gradient-to-br from-sky-50 to-indigo-100 text-sky-900 hover:from-sky-100 hover:to-indigo-100 dark:border-sky-400/60 dark:from-sky-950/70 dark:to-indigo-950/80 dark:text-sky-100';

  const themeAriaLabel =
    themeMode === 'system'
      ? 'المظهر: تلقائي (auto)'
      : themeMode === 'dark'
        ? 'المظهر: داكن'
        : 'المظهر: فاتح';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="نافذة الإعدادات"
      data-testid="settings-modal"
      data-settings-menu-open="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">الإعدادات</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ملف اللاعب وتفضيلات التطبيق
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Saved Player Cards at Top of Settings Window */}
          {savedPlayers.length > 0 && (
            <section aria-label="اللاعبون المحفوظون" data-testid="saved-players-section">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  اللاعبون المحفوظون (اضغط لاختيار اللاعب)
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {savedPlayers.map((name) => {
                  const isActive = playerName.trim() === name;
                  return (
                    <div
                      key={name}
                      className={`inline-flex items-center overflow-hidden rounded-2xl border transition ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-50/90 shadow-2xs dark:border-indigo-400 dark:bg-indigo-950/60'
                          : 'border-slate-200 bg-slate-50/80 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-indigo-600'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`saved-player-card-${name}`}
                        aria-pressed={isActive}
                        onClick={() => onSelectPlayer(name)}
                        className={`flex min-h-[40px] items-center gap-2 px-3 py-1.5 text-xs font-bold transition ${
                          isActive
                            ? 'text-indigo-700 dark:text-indigo-200'
                            : 'text-slate-700 hover:text-indigo-700 dark:text-slate-200 dark:hover:text-indigo-300'
                        }`}
                      >
                        {isActive ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        ) : (
                          <User className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        )}
                        <bdi>{name}</bdi>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemovePlayer(name)}
                        aria-label={`حذف اللاعب ${name}`}
                        className="flex min-h-[40px] items-center justify-center border-r border-slate-200/80 px-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700/80 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Player Name Input + Conditional "تم" Button */}
          <section aria-label="تسجيل اسم اللاعب">
            <label
              htmlFor="settings-player-input"
              className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <UserPlus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>{savedPlayers.length === 0 ? 'اسم اللاعب' : 'إضافة اسم لاعب جديد'}</span>
            </label>
            <form onSubmit={handleSubmit} className="flex w-full min-w-0 items-center gap-2">
              <input
                ref={inputRef}
                id="settings-player-input"
                type="text"
                data-testid="settings-player-input"
                value={draftName}
                maxLength={24}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="أدخل اسم المستخدم..."
                className="min-h-[44px] w-full min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
              />
              {canSubmit && (
                <button
                  type="submit"
                  data-testid="settings-player-save-btn"
                  className="min-h-[44px] shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98] dark:bg-indigo-500 dark:hover:bg-indigo-600"
                >
                  تم
                </button>
              )}
            </form>
            <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">
              تُسجَّل جميع النتائج والإحصائيات باسم اللاعب المختار حاليًا.
            </p>
          </section>

          {/* 4 Game-Style Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-4">
            <button
              type="button"
              data-testid="settings-stats-btn"
              onClick={onOpenStats}
              className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50 px-2 py-3 text-xs font-bold text-indigo-700 shadow-2xs transition hover:bg-indigo-100 active:scale-[0.97] dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-900/60"
            >
              <BarChart3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>الإحصائيات</span>
            </button>

            <button
              type="button"
              data-testid="settings-sound-btn"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'الصوت: مفعل' : 'الصوت: مكتوم'}
              aria-pressed={soundEnabled}
              className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-teal-200 bg-teal-50 px-2 py-3 text-xs font-bold text-teal-800 shadow-2xs transition hover:bg-teal-100 active:scale-[0.97] dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/60"
            >
              {soundEnabled ? (
                <Volume2 className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              ) : (
                <VolumeX className="h-5 w-5 text-teal-600/80 dark:text-teal-300/80" aria-hidden="true" />
              )}
              <span>الصوت</span>
            </button>

            <button
              type="button"
              data-testid="settings-haptics-btn"
              onClick={onToggleHaptics}
              aria-label={hapticsEnabled ? 'الاهتزاز: مفعل' : 'الاهتزاز: متوقف'}
              aria-pressed={hapticsEnabled}
              className={`flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-bold shadow-2xs transition active:scale-[0.97] ${
                hapticsEnabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <Vibrate
                className={`h-5 w-5 ${
                  hapticsEnabled
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
                aria-hidden="true"
              />
              <span>الاهتزاز</span>
            </button>

            <button
              type="button"
              data-testid="settings-theme-btn"
              data-theme-mode={themeMode}
              onClick={onCycleTheme}
              aria-label={themeAriaLabel}
              className={`flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-bold shadow-2xs transition active:scale-[0.97] ${themeButtonClasses}`}
            >
              {themeMode === 'light' ? (
                <Sun className="h-5 w-5 text-amber-500" aria-hidden="true" />
              ) : themeMode === 'dark' ? (
                <Moon className="h-5 w-5 text-indigo-300" aria-hidden="true" />
              ) : (
                <Smartphone className="h-5 w-5 text-sky-600 dark:text-sky-300" aria-hidden="true" />
              )}
              <span>{themeMode === 'system' ? <span dir="ltr">auto</span> : 'المظهر'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
