import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Play, Search, X } from 'lucide-react';
import { SUBJECT_META, TOTAL_QUESTIONS, browseQuestionsPage } from '../quiz/questionBank';
import type { SubjectFilter } from '../quiz/types';

interface QuestionBankModalProps {
  onClose: () => void;
  onPracticeQuestion: (questionId: number, subjectFilter: SubjectFilter) => void;
}

const PAGE_SIZE = 10;

export const QuestionBankModal: React.FC<QuestionBankModalProps> = ({
  onClose,
  onPracticeQuestion,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('All');
  const [searchText, setSearchText] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});

  const availableChapters = useMemo(() => {
    if (subjectFilter === 'all') {
      return [
        'All',
        ...SUBJECT_META.physics.chapters,
        ...SUBJECT_META.chemistry.chapters,
        ...SUBJECT_META.math.chapters,
      ];
    }
    return ['All', ...SUBJECT_META[subjectFilter].chapters];
  }, [subjectFilter]);

  const { items, totalMatching, totalPages } = useMemo(
    () =>
      browseQuestionsPage({
        subjectFilter,
        chapterFilter,
        searchText,
        page,
        pageSize: PAGE_SIZE,
      }),
    [subjectFilter, chapterFilter, searchText, page],
  );

  const toggleReveal = (id: number) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bank-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 id="bank-modal-title" className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Class 12 Question Bank Explorer
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
              {TOTAL_QUESTIONS.toLocaleString()} total questions · Showing {totalMatching.toLocaleString()} matching
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close question bank"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Filter Controls */}
        <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="bank-search-input" className="sr-only">
              Search topic or jump to question ID (#1 to #12000)
            </label>
            <input
              id="bank-search-input"
              type="text"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(1);
              }}
              placeholder="Search topic or #ID (e.g. #12000)"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-blue-600"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="bank-subject-select" className="sr-only">
              Filter by subject
            </label>
            <select
              id="bank-subject-select"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value as SubjectFilter);
                setChapterFilter('All');
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value="all">All PCM (12,000)</option>
              <option value="physics">Physics (4,000)</option>
              <option value="chemistry">Chemistry (4,000)</option>
              <option value="math">Mathematics (4,000)</option>
            </select>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="bank-chapter-select" className="sr-only">
              Filter by chapter
            </label>
            <select
              id="bank-chapter-select"
              value={chapterFilter}
              onChange={(e) => {
                setChapterFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              {availableChapters.map((ch) => (
                <option key={ch} value={ch}>
                  {ch === 'All' ? 'All Chapters' : ch}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Question List */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-3">
          {items.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No questions matched your filter. Try clearing the search box or switching chapters.
            </div>
          ) : (
            items.map((q) => {
              const revealed = Boolean(revealedIds[q.id]);
              return (
                <div
                  key={q.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        #{q.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-blue-700 dark:text-blue-400">
                        {SUBJECT_META[q.subject].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{q.chapter}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.difficulty}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleReveal(q.id)}
                        aria-label={`${revealed ? 'Hide' : 'Show'} answer for question #${q.id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{revealed ? 'Hide Answer' : 'Show Answer'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPracticeQuestion(q.id, q.subject)}
                        aria-label={`Practice question #${q.id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>Practice</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {q.prompt}
                  </p>

                  {revealed && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                      <div>
                        <strong>Correct Answer:</strong> {q.options[q.correctIndex]}
                      </div>
                      <div>{q.explanation}</div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Footer */}
        <div className="px-5 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-4">
          <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            Page {Math.min(page, totalPages)} of {totalPages.toLocaleString()}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 whitespace-nowrap"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
