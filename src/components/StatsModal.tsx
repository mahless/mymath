import { ChevronDown, Trash2, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { DIFFICULTY_META, OPERATION_META, formatDuration } from '../engine/scoring';
import { XO_VARIANT_META } from '../engine/xo';
import type { CompletedGameResult, SeenPuzzleRecord } from '../engine/types';

interface StatsModalProps {
  open: boolean;
  onClose: () => void;
  onClearResults: () => void;
  results: CompletedGameResult[];
  seenRecords: SeenPuzzleRecord[];
}

export const StatsModal: React.FC<StatsModalProps> = ({
  open,
  onClose,
  onClearResults,
  results,
  seenRecords,
}) => {
  const [visibleCount, setVisibleCount] = useState(5);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) {
      setVisibleCount(5);
      setConfirmDelete(false);
    }
  }, [open]);

  const summary = useMemo(() => {
    const completedCount = results.length;
    const seenCount = seenRecords.length;
    const bestScore = completedCount > 0 ? Math.max(...results.map((r) => r.score)) : 0;
    const avgAccuracy =
      completedCount > 0
        ? Math.round(results.reduce((acc, r) => acc + r.accuracy, 0) / completedCount)
        : 0;
    const bestTime =
      completedCount > 0 ? Math.min(...results.map((r) => r.elapsedSeconds)) : null;

    return { completedCount, seenCount, bestScore, avgAccuracy, bestTime };
  }, [results, seenRecords]);

  if (!open) return null;

  const visibleResults = results.slice(0, visibleCount);
  const remainingCount = Math.max(0, results.length - visibleResults.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الإحصائيات وسجل الألغاز"
      data-testid="stats-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              الإحصائيات وسجل الألغاز
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              بيانات محفوظة محليًا على جهازك لتتبع تقدمك ونتائجك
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

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Summary Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">المكتملة</p>
              <p className="mt-1 font-num text-xl font-bold text-slate-900 dark:text-slate-100">
                {summary.completedCount}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">المشاهدة</p>
              <p className="mt-1 font-num text-xl font-bold text-indigo-600 dark:text-indigo-400">
                {summary.seenCount}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">أفضل نتيجة</p>
              <p className="mt-1 font-num text-xl font-bold text-teal-600 dark:text-teal-400">
                {summary.bestScore}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">أسرع حل</p>
              <p className="mt-1 font-num text-xl font-bold text-slate-900 dark:text-slate-100">
                {summary.bestTime !== null ? formatDuration(summary.bestTime) : '--:--'}
              </p>
            </div>
          </div>

          {/* Recent Completed Results */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                أحدث النتائج المكتملة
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

            {results.length === 0 ? (
              <p className="mt-2.5 rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                لم تكمل أي لغز بعد. أكمل لغزك الأول لتظهر نتائجك هنا.
              </p>
            ) : (
              <>
                <div
                  data-testid="stats-results-list"
                  className="mt-2.5 divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800"
                >
                  {visibleResults.map((res, idx) => (
                    <div
                      key={res.id ?? idx}
                      data-testid="stats-result-item"
                      className="flex items-center justify-between px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {res.gameMode === 'xo'
                            ? `X.O · ${
                                res.xoVariant
                                  ? XO_VARIANT_META[res.xoVariant]?.labelAr
                                  : 'كلاسيك 3×3'
                              }`
                            : res.gameMode === 'sudoku'
                              ? `سودوكو ${res.sudokuSize ?? 9}×${res.sudokuSize ?? 9}`
                              : OPERATION_META[res.operation]?.labelAr ?? 'لغز'}{' '}
                          ·{' '}
                          {res.gameMode === 'xo' && res.xoOpponent === 'pvp'
                            ? 'لاعبان'
                            : DIFFICULTY_META[res.difficulty]?.labelAr ?? res.difficulty}
                          {res.isDaily ? ' · تحدي اليوم' : ''}
                        </p>
                        <p className="mt-0.5 text-slate-500 dark:text-slate-400 font-num">
                          الدقة {res.accuracy}% · الوقت {formatDuration(res.elapsedSeconds)}
                        </p>
                      </div>
                      <span className="font-num text-sm font-bold text-indigo-600 dark:text-indigo-400">
                        {res.score} نقطة
                      </span>
                    </div>
                  ))}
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

