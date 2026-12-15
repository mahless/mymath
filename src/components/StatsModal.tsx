import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Crown,
  Download,
  Flame,
  Grid3x3,
  Medal,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  type AchievementIconKey,
  computeDailyStreaks,
  evaluateAchievements,
} from '../engine/achievements';
import {
  type MindGamesBackupV1,
  parseAndValidateBackup,
  serializeBackup,
} from '../engine/backup';
import { getTodayDateString } from '../engine/generator';
import { DIFFICULTY_META, OPERATION_META, formatDuration } from '../engine/scoring';
import {
  computeDifficultyPersonalBests,
  computeStatsSummary,
  isResultWin,
} from '../engine/stats';
import { XO_VARIANT_META } from '../engine/xo';
import {
  clearLinkedBackupFileHandle,
  loadLinkedBackupFileHandle,
  saveLinkedBackupFileHandle,
} from '../storage/db';
import {
  type LinkedFileHandle,
  pickOpenBackupFileHandle,
  pickSaveBackupFileHandle,
  supportsOpenFilePicker,
  triggerJsonBlobDownload,
  writeJsonToLinkedHandle,
} from '../utils/localBackupFile';
import type { CompletedGameResult, DailyWorkoutSession, GameMode, SeenPuzzleRecord } from '../engine/types';

interface StatsModalProps {
  open: boolean;
  onClose: () => void;
  onClearResults: () => void;
  onExportBackup: () => Promise<MindGamesBackupV1>;
  onImportBackup: (
    backup: MindGamesBackupV1
  ) => Promise<{ importedResults: number; importedSeen: number; importedWorkouts: number }>;
  results: CompletedGameResult[];
  seenRecords: SeenPuzzleRecord[];
  dailyWorkouts?: DailyWorkoutSession[];
  currentPlayerName?: string;
}

type StatsGameFilter = 'all' | GameMode;

const GAME_TABS: { id: StatsGameFilter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'daily_workout', label: 'التمرين اليومي' },
  { id: 'mathcross', label: 'ألغاز حسابيه' },
  { id: 'sudoku', label: 'سودوكو' },
  { id: 'xo', label: 'X.O' },
  { id: 'crossword', label: 'كلمات متقاطعة' },
];

function getResultMode(res: CompletedGameResult): GameMode {
  if (
    res.gameMode === 'daily_workout' ||
    res.gameMode === 'sudoku' ||
    res.gameMode === 'xo' ||
    res.gameMode === 'crossword'
  ) {
    return res.gameMode;
  }
  return 'mathcross';
}

function renderBadgeIcon(iconKey: AchievementIconKey, unlocked: boolean) {
  const cls = `h-4 w-4 shrink-0 ${
    unlocked ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'
  }`;
  switch (iconKey) {
    case 'trophy':
      return <Trophy className={cls} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={cls} aria-hidden="true" />;
    case 'grid':
      return <Grid3x3 className={cls} aria-hidden="true" />;
    case 'crown':
      return <Crown className={cls} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={cls} aria-hidden="true" />;
    case 'stars':
      return <Sparkles className={cls} aria-hidden="true" />;
    case 'flame':
      return <Flame className={cls} aria-hidden="true" />;
    case 'medal':
      return <Medal className={cls} aria-hidden="true" />;
  }
}

export const StatsModal: React.FC<StatsModalProps> = ({
  open,
  onClose,
  onClearResults,
  onExportBackup,
  onImportBackup,
  results,
  seenRecords,
  dailyWorkouts = [],
  currentPlayerName = '',
}) => {
  const [visibleCount, setVisibleCount] = useState(5);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [gameFilter, setGameFilter] = useState<StatsGameFilter>('all');
  const [playerFilter, setPlayerFilter] = useState<string>('all');
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [linkedHandle, setLinkedHandle] = useState<LinkedFileHandle | null>(null);
  const [justUpdated, setJustUpdated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);
  const updatedFlashTimerRef = useRef<number | null>(null);

  const knownPlayers = useMemo(() => {
    const names = new Set<string>();
    for (const res of results) {
      const n = res.playerName?.trim();
      if (n) names.add(n);
    }
    const activeTrimmed = currentPlayerName.trim();
    if (activeTrimmed) names.add(activeTrimmed);
    return Array.from(names);
  }, [results, currentPlayerName]);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setVisibleCount(5);
      setConfirmDelete(false);
      setGameFilter('all');
      setBackupError(null);
      setJustUpdated(false);
      void loadLinkedBackupFileHandle().then((handle) => {
        setLinkedHandle(handle);
      });
      const activeTrimmed = currentPlayerName.trim();
      const hasResultsForActive =
        activeTrimmed.length > 0 &&
        results.some((r) => (r.playerName?.trim() || '') === activeTrimmed);
      setPlayerFilter(hasResultsForActive ? activeTrimmed : 'all');
    }
    wasOpenRef.current = open;
  }, [open, currentPlayerName, results]);

  useEffect(() => {
    return () => {
      if (updatedFlashTimerRef.current !== null) {
        window.clearTimeout(updatedFlashTimerRef.current);
      }
    };
  }, []);

  const filteredResults = useMemo(() => {
    return results.filter((res) => {
      if (gameFilter !== 'all' && getResultMode(res) !== gameFilter) {
        return false;
      }
      if (playerFilter !== 'all') {
        const pName = res.playerName?.trim() || '';
        if (pName !== playerFilter) return false;
      }
      return true;
    });
  }, [results, gameFilter, playerFilter]);

  const summary = useMemo(() => computeStatsSummary(filteredResults), [filteredResults]);
  const difficultyBests = useMemo(
    () => computeDifficultyPersonalBests(filteredResults),
    [filteredResults]
  );

  const playerAllResults = useMemo(
    () =>
      playerFilter === 'all'
        ? results
        : results.filter((r) => (r.playerName?.trim() || '') === playerFilter),
    [results, playerFilter]
  );

  const streaks = useMemo(
    () =>
      computeDailyStreaks({
        results,
        dailyWorkouts,
        todayDateStr: getTodayDateString(),
        playerFilter,
      }),
    [results, dailyWorkouts, playerFilter]
  );

  const achievements = useMemo(
    () => evaluateAchievements({ results: playerAllResults, streaks }),
    [playerAllResults, streaks]
  );

  const flashUpdatedFeedback = () => {
    setJustUpdated(true);
    if (updatedFlashTimerRef.current !== null) {
      window.clearTimeout(updatedFlashTimerRef.current);
    }
    updatedFlashTimerRef.current = window.setTimeout(() => {
      setJustUpdated(false);
      updatedFlashTimerRef.current = null;
    }, 1500);
  };

  const handleExportOrUpdateClick = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    setBackupError(null);
    try {
      const payload = await onExportBackup();
      const jsonText = serializeBackup(payload);

      if (linkedHandle) {
        const res = await writeJsonToLinkedHandle(linkedHandle, jsonText, true);
        if (res === 'written') {
          flashUpdatedFeedback();
          return;
        }
        if (res === 'permission_denied') {
          setBackupError('تعذّر الحصول على صلاحية الكتابة على الملف.');
          return;
        }
        if (res === 'not_found') {
          await clearLinkedBackupFileHandle();
          setLinkedHandle(null);
        } else {
          setBackupError('تعذّر تحديث الملف.');
          return;
        }
      }

      const pickRes = await pickSaveBackupFileHandle();
      if (pickRes.status === 'cancelled') return;
      if (pickRes.status === 'picked') {
        const writeRes = await writeJsonToLinkedHandle(pickRes.handle, jsonText, true);
        if (writeRes === 'written') {
          await saveLinkedBackupFileHandle(pickRes.handle);
          setLinkedHandle(pickRes.handle);
          flashUpdatedFeedback();
        } else {
          setBackupError('تعذّر حفظ الملف.');
        }
        return;
      }

      triggerJsonBlobDownload(jsonText, 'mind-games-backup.json');
    } catch {
      setBackupError('تعذّر تصدير النسخة الاحتياطية.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportText = async (text: string, handleToLink?: LinkedFileHandle) => {
    const parsed = parseAndValidateBackup(text);
    if (!parsed.ok) {
      setBackupError(parsed.errorAr);
      return;
    }
    await onImportBackup(parsed.data);
    if (handleToLink) {
      await saveLinkedBackupFileHandle(handleToLink);
      setLinkedHandle(handleToLink);
    }
    flashUpdatedFeedback();
  };

  const handleImportClick = async () => {
    if (backupBusy) return;
    setBackupError(null);
    if (!supportsOpenFilePicker()) {
      fileInputRef.current?.click();
      return;
    }
    setBackupBusy(true);
    try {
      const pickRes = await pickOpenBackupFileHandle();
      if (pickRes.status === 'cancelled') return;
      if (pickRes.status === 'unsupported') {
        fileInputRef.current?.click();
        return;
      }
      const file = await pickRes.handle.getFile();
      const text = await file.text();
      await handleImportText(text, pickRes.handle);
    } catch {
      setBackupError('تعذّر قراءة الملف.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBackupBusy(true);
    setBackupError(null);
    try {
      const text = await file.text();
      await handleImportText(text);
    } catch {
      setBackupError('تعذّر قراءة الملف.');
    } finally {
      setBackupBusy(false);
    }
  };

  if (!open) return null;

  const visibleResults = filteredResults.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredResults.length - visibleResults.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الإحصائيات"
      data-testid="stats-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              الإحصائيات والنسخ الاحتياطي
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-num">
              بيانات محفوظة محليًا · {seenRecords.length} ألغاز مشاهدة في السجل
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإحصائيات"
            className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Per-Game Tabs + Player Filter */}
          <div className="space-y-3">
            <div
              role="tablist"
              aria-label="تصفية الإحصائيات حسب اللعبة"
              className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80 sm:grid-cols-6"
            >
              {GAME_TABS.map((tab) => {
                const active = gameFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    data-testid={`stats-tab-${tab.id}`}
                    aria-selected={active}
                    onClick={() => {
                      setGameFilter(tab.id);
                      setVisibleCount(5);
                    }}
                    className={`min-h-[36px] rounded-xl px-2 py-1.5 text-[13px] font-semibold whitespace-nowrap transition sm:text-xs ${
                      active
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {knownPlayers.length > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                <label
                  htmlFor="stats-player-filter"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  <User className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>اللاعب:</span>
                </label>
                <select
                  id="stats-player-filter"
                  data-testid="stats-player-filter"
                  value={playerFilter}
                  onChange={(e) => {
                    setPlayerFilter(e.target.value);
                    setVisibleCount(5);
                  }}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="all">جميع اللاعبين</option>
                  {knownPlayers.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Summary Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">الجولات الناجحة</p>
              <p
                data-testid="stats-summary-completed"
                className="mt-1 font-num text-xl font-bold text-slate-900 dark:text-slate-100"
              >
                {summary.winsCount}
                {summary.totalCount > summary.winsCount && (
                  <span className="mr-1.5 text-xs font-normal text-slate-500 dark:text-slate-400">
                    من {summary.totalCount}
                  </span>
                )}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">نسبة الفوز</p>
              <p
                data-testid="stats-summary-winrate"
                className="mt-1 font-num text-xl font-bold text-emerald-600 dark:text-emerald-400"
              >
                {summary.winRate !== null ? `${summary.winRate}%` : '--'}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">متوسط الدقة</p>
              <p className="mt-1 font-num text-xl font-bold text-indigo-600 dark:text-indigo-400">
                {summary.totalCount > 0 ? `${summary.avgAccuracy}%` : '--'}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">أفضل رقم شخصي</p>
              <p
                data-testid="stats-summary-bestscore"
                className="mt-1 font-num text-xl font-bold text-teal-600 dark:text-teal-400"
              >
                {summary.bestScore}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">أسرع حل</p>
              <p
                data-testid="stats-summary-besttime"
                className="mt-1 font-num text-xl font-bold text-slate-900 dark:text-slate-100"
              >
                {summary.bestTime !== null ? formatDuration(summary.bestTime) : '--:--'}
              </p>
            </div>
            <div className="rounded-2xl bg-amber-50/80 p-3.5 dark:bg-amber-950/30">
              <p className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                <span>شارات العقل اليومية</span>
              </p>
              <p
                data-testid="stats-summary-badges"
                className="mt-1 font-num text-xl font-bold text-amber-700 dark:text-amber-300"
              >
                {summary.dailyBadgesCount}
              </p>
            </div>
          </div>

          {/* Daily Streak & Achievements */}
          <div data-testid="stats-achievements-section" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                السلسلة والأوسمة
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300 font-num">
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>الحالية: {streaks.currentStreak}</span>
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span>أطول سلسلة: {streaks.longestStreak}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span>
                  {achievements.unlockedCount}/{achievements.badges.length} أوسمة
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {achievements.badges.map((badge) => (
                <div
                  key={badge.id}
                  data-testid={`achievement-badge-${badge.id}`}
                  data-unlocked={badge.unlocked ? 'true' : 'false'}
                  className={`flex flex-col gap-1 rounded-2xl border p-3 transition ${
                    badge.unlocked
                      ? 'border-amber-200/90 bg-amber-50/75 dark:border-amber-700/50 dark:bg-amber-950/35'
                      : 'border-slate-200/70 bg-slate-50/60 opacity-65 dark:border-slate-800 dark:bg-slate-800/35'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {renderBadgeIcon(badge.iconKey, badge.unlocked)}
                    <span
                      className={`text-xs font-bold leading-tight ${
                        badge.unlocked
                          ? 'text-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {badge.titleAr}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    {badge.descriptionAr}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Per-Difficulty Personal Bests */}
          <div data-testid="stats-difficulty-bests">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                أفضل رقم شخصي حسب الصعوبة
              </h3>
              <span className="text-[13px] text-slate-500 dark:text-slate-400">
                النقاط · أسرع وقت · الفوز
              </span>
            </div>
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/30">
              {difficultyBests.map((row) => (
                <div
                  key={row.difficulty}
                  data-testid={`stats-diff-row-${row.difficulty}`}
                  className="grid grid-cols-4 items-center gap-2 px-4 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      {row.labelAr}
                    </p>
                    <p className="font-num text-[13px] text-slate-500 dark:text-slate-400">
                      {row.totalCount > 0 ? `${row.winsCount}/${row.totalCount}` : 'لم يُلعب'}
                    </p>
                  </div>
                  <div className="text-center font-num">
                    <span className="block text-[12px] text-slate-400 dark:text-slate-500">
                      أفضل نقاط
                    </span>
                    <span className="font-bold text-teal-600 dark:text-teal-400">
                      {row.bestScore !== null ? row.bestScore : '--'}
                    </span>
                  </div>
                  <div className="text-center font-num">
                    <span className="block text-[12px] text-slate-400 dark:text-slate-500">
                      أسرع وقت
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {row.bestTime !== null ? formatDuration(row.bestTime) : '--:--'}
                    </span>
                  </div>
                  <div className="text-left font-num">
                    <span className="block text-[12px] text-slate-400 dark:text-slate-500">
                      نسبة الفوز
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {row.winRate !== null ? `${row.winRate}%` : '--'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Device Transfer Backup Export / Update / Import */}
          <div
            data-testid="stats-backup-section"
            className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                النسخ الاحتياطي
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="export-backup-btn"
                  disabled={backupBusy}
                  onClick={() => void handleExportOrUpdateClick()}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white transition disabled:opacity-50 ${
                    justUpdated
                      ? 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600'
                      : 'bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600'
                  }`}
                >
                  {linkedHandle ? (
                    <>
                      {justUpdated ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>تحديث</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>تصدير</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  data-testid="import-backup-btn"
                  disabled={backupBusy}
                  onClick={() => void handleImportClick()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>استيراد</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  data-testid="import-backup-input"
                  onChange={(e) => void handleFileChange(e)}
                  className="hidden"
                />
              </div>
            </div>
            {backupError && (
              <p
                role="status"
                data-testid="backup-status-msg"
                className="mt-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
              >
                {backupError}
              </p>
            )}
          </div>

          {/* Recent Completed Results */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                أحدث النتائج المسجلة
              </h3>

              {(results.length > 0 || seenRecords.length > 0) && !confirmDelete && (
                <button
                  type="button"
                  data-testid="clear-history-btn"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>حذف السجل</span>
                </button>
              )}
            </div>

            {confirmDelete && (results.length > 0 || seenRecords.length > 0) && (
              <div
                data-testid="clear-history-confirm"
                className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 dark:border-rose-900/60 dark:bg-rose-950/60"
              >
                <p className="text-xs font-medium text-rose-900 dark:text-rose-200">
                  هل أنت متأكد من حذف السجل وتصفير جميع الإحصائيات نهائيًا؟
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="confirm-clear-history-btn"
                    onClick={() => {
                      onClearResults();
                      setConfirmDelete(false);
                      setVisibleCount(5);
                    }}
                    className="min-h-[36px] rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600"
                  >
                    تأكيد الحذف
                  </button>
                  <button
                    type="button"
                    data-testid="cancel-clear-history-btn"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}

            {filteredResults.length === 0 ? (
              <p className="mt-2.5 rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                {results.length === 0
                  ? 'لم تكمل أي لعبة بعد. أكمل جولتك الأولى لتظهر نتائجك هنا.'
                  : 'لا توجد نتائج مطابقة للتصفية المختارة.'}
              </p>
            ) : (
              <>
                <div
                  data-testid="stats-results-list"
                  className="mt-2.5 divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800"
                >
                  {visibleResults.map((res, idx) => {
                    const won = isResultWin(res);
                    const modeLabel =
                      res.gameMode === 'daily_workout'
                        ? `التمرين اليومي الشامل (${res.dailyStagesCount ?? 3} مراحل)`
                        : res.gameMode === 'xo'
                          ? `X.O · ${
                              res.xoVariant
                                ? XO_VARIANT_META[res.xoVariant]?.labelAr
                                : 'كلاسيك 3×3'
                            }`
                          : res.gameMode === 'sudoku'
                            ? `سودوكو ${res.sudokuSize ?? 9}×${res.sudokuSize ?? 9}`
                            : res.gameMode === 'crossword'
                              ? `كلمات متقاطعة ${res.crosswordSize ?? 5}×${res.crosswordSize ?? 5}`
                              : OPERATION_META[res.operation]?.labelAr ?? 'لغز';

                    return (
                      <div
                        key={res.id ?? idx}
                        data-testid="stats-result-item"
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {modeLabel}
                            {res.gameMode !== 'daily_workout' && (
                              <>
                                {' · '}
                                {res.gameMode === 'xo' && res.xoOpponent === 'pvp'
                                  ? 'لاعبان'
                                  : DIFFICULTY_META[res.difficulty]?.labelAr ?? res.difficulty}
                              </>
                            )}
                            {res.gameMode === 'daily_workout' && res.dailyDate
                              ? ` · ${res.dailyDate}`
                              : ''}
                            {res.playerName?.trim() ? (
                              <>
                                {' · '}
                                <bdi>{res.playerName.trim()}</bdi>
                              </>
                            ) : null}
                          </p>
                          <p className="mt-0.5 text-slate-500 dark:text-slate-400 font-num">
                            {won ? `الدقة ${res.accuracy}%` : 'لم تكتمل'} · الوقت{' '}
                            {formatDuration(res.elapsedSeconds)}
                          </p>
                        </div>
                        <span
                          className={`font-num text-sm font-bold ${
                            won
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-rose-500 dark:text-rose-400'
                          }`}
                        >
                          {won ? `${res.score} نقطة` : 'خسارة'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {remainingCount > 0 && (
                  <button
                    type="button"
                    data-testid="stats-load-more"
                    onClick={() => setVisibleCount((prev) => prev + 10)}
                    className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    <span>المزيد</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
