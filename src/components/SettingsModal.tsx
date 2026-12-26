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
      ? 'gbtn-amber'
      : themeMode === 'dark'
        ? 'gbtn-navy'
        : 'gbtn-soft-blue';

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
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F172A]/68 px-4 pt-6 pb-8 sm:pt-12 sm:pb-10"
    >
      <div className="gmodal flex max-h-[calc(100dvh-3.5rem)] w-full max-w-md flex-col overflow-hidden sm:max-h-[calc(100dvh-5rem)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#E2E8F0] px-5 py-4 dark:border-[#2C3D5E]">
          <div>
            <h2 className="font-game text-lg font-extrabold text-[#1E293B] dark:text-white">
              الإعدادات
            </h2>
            <p className="text-[13px] font-medium text-[#52627A] dark:text-[#9EB0CE]">
              ملف اللاعب وتفضيلات التطبيق
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="gbtn gbtn-surface flex min-h-[42px] min-w-[42px] items-center justify-center rounded-2xl text-[#52627A] dark:text-[#9EB0CE]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Saved Player Cards at Top of Settings Window */}
          {savedPlayers.length > 0 && (
            <section aria-label="اللاعبون المحفوظون" data-testid="saved-players-section">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="font-game text-xs font-bold text-[#1E293B] dark:text-[#E2E8F0]">
                  اللاعبون المحفوظون (اضغط لاختيار اللاعب)
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {savedPlayers.map((name) => {
                  const isActive = playerName.trim() === name;
                  return (
                    <div
                      key={name}
                      className={`inline-flex items-center overflow-hidden rounded-2xl border-2 transition ${
                        isActive
                          ? 'border-[#3B5BDB] bg-[#EEF2FF] shadow-[0_3px_0_rgba(59,91,219,0.28)] dark:border-[#5C7CFA] dark:bg-[#3B5BDB]/25 dark:shadow-[0_3px_0_#0A101E]'
                          : 'border-[#CBD5E1] bg-white shadow-[0_3px_0_var(--game-btn-ledge)] hover:border-[#3B5BDB]/60 dark:border-[#2C3D5E] dark:bg-[#1E2B45]'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`saved-player-card-${name}`}
                        aria-pressed={isActive}
                        onClick={() => onSelectPlayer(name)}
                        className={`flex min-h-[40px] items-center gap-2 px-3 py-1.5 font-game text-xs font-bold transition ${
                          isActive
                            ? 'text-[#2B44B0] dark:text-[#C7D2FE]'
                            : 'text-[#1E293B] hover:text-[#3B5BDB] dark:text-[#E2E8F0] dark:hover:text-[#93C5FD]'
                        }`}
                      >
                        {isActive ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#3B5BDB] dark:text-[#748FFC]" aria-hidden="true" />
                        ) : (
                          <User className="h-3.5 w-3.5 shrink-0 text-[#64748B]" aria-hidden="true" />
                        )}
                        <bdi>{name}</bdi>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemovePlayer(name)}
                        aria-label={`حذف اللاعب ${name}`}
                        className="flex min-h-[40px] items-center justify-center border-r-2 border-[#CBD5E1]/70 px-2 text-[#64748B] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#2C3D5E] dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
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
              className="mb-2 flex items-center gap-2 font-game text-xs font-bold text-[#1E293B] dark:text-[#E2E8F0]"
            >
              <UserPlus className="h-4 w-4 text-[#3B5BDB] dark:text-[#748FFC]" aria-hidden="true" />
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
                className="min-h-[46px] w-full min-w-0 flex-1 rounded-2xl border-2 border-[#CBD5E1] bg-[#F4F7FC] px-3.5 py-2 text-sm font-semibold text-[#1E293B] placeholder:text-[#7C8DA6] focus:border-[#3B5BDB] focus:bg-white focus:outline-none dark:border-[#2C3D5E] dark:bg-[#0F172A] dark:text-white dark:placeholder:text-[#64748B] dark:focus:border-[#5C7CFA] dark:focus:bg-[#172136]"
              />
              {canSubmit && (
                <button
                  type="submit"
                  data-testid="settings-player-save-btn"
                  className="gbtn gbtn-blue min-h-[46px] shrink-0 rounded-2xl px-5 py-2 text-sm font-extrabold"
                >
                  تم
                </button>
              )}
            </form>
            <p className="mt-2 text-[13px] font-medium text-[#52627A] dark:text-[#9EB0CE]">
              تُسجَّل جميع النتائج والإحصائيات باسم اللاعب المختار حاليًا.
            </p>
          </section>

          {/* 4 Tactile Game-Style Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 border-t-2 border-[#E2E8F0] pt-4 dark:border-[#2C3D5E] sm:grid-cols-4">
            <button
              type="button"
              data-testid="settings-stats-btn"
              onClick={onOpenStats}
              className="gbtn gbtn-soft-blue flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-[13px] font-extrabold"
            >
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
              <span>الإحصائيات</span>
            </button>

            <button
              type="button"
              data-testid="settings-sound-btn"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'الصوت: مفعل' : 'الصوت: مكتوم'}
              aria-pressed={soundEnabled}
              className={`gbtn flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-[13px] font-extrabold ${
                soundEnabled ? 'gbtn-teal' : 'gbtn-surface text-[#64748B] dark:text-[#9EB0CE]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-5 w-5" aria-hidden="true" />
              )}
              <span>الصوت</span>
            </button>

            <button
              type="button"
              data-testid="settings-haptics-btn"
              onClick={onToggleHaptics}
              aria-label={hapticsEnabled ? 'الاهتزاز: مفعل' : 'الاهتزاز: متوقف'}
              aria-pressed={hapticsEnabled}
              className={`gbtn flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-[13px] font-extrabold ${
                hapticsEnabled
                  ? 'gbtn-soft-teal'
                  : 'gbtn-surface text-[#64748B] dark:text-[#9EB0CE]'
              }`}
            >
              <Vibrate className="h-5 w-5" aria-hidden="true" />
              <span>الاهتزاز</span>
            </button>

            <button
              type="button"
              data-testid="settings-theme-btn"
              data-theme-mode={themeMode}
              onClick={onCycleTheme}
              aria-label={themeAriaLabel}
              className={`gbtn flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-[13px] font-extrabold ${themeButtonClasses}`}
            >
              {themeMode === 'light' ? (
                <Sun className="h-5 w-5" aria-hidden="true" />
              ) : themeMode === 'dark' ? (
                <Moon className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              )}
              <span>{themeMode === 'system' ? <span dir="ltr">auto</span> : 'المظهر'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
