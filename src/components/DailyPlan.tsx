/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Calendar as CalendarIcon, CheckCircle2, Circle, GraduationCap, RefreshCw, BookOpen, Clock, HelpCircle } from 'lucide-react';
import { DayTrackerState, getRevisionsForDate, resolveSubjectsForDate, REVISION_INTERVALS } from '../types';
import { formatReadableDate, formatShortDate } from '../utils/date';

interface DailyPlanProps {
  selectedDateStr: string;
  state: DayTrackerState;
  onUpdateSubjects: (dateStr: string, subjects: [string, string, string]) => void;
  onUpdatePages: (dateStr: string, pages: [string, string, string]) => void;
  onToggleRevision: (key: string) => void;
  view?: 'new' | 'revision';
}

export default function DailyPlan({
  selectedDateStr,
  state,
  onUpdateSubjects,
  onUpdatePages,
  onToggleRevision,
  view,
}: DailyPlanProps) {
  // Resolve current subjects and pages for the selected date
  const resolvedSubjects = resolveSubjectsForDate(selectedDateStr, state.subjects);
  const currentPages = state.pages[selectedDateStr] || ['', '', ''];

  // Calculate dynamic revisions due on this date
  const revisions = getRevisionsForDate(selectedDateStr, state);
  const totalRevisions = revisions.length;
  const completedRevisionsCount = revisions.filter(r => r.completed).length;
  const revisionProgressPercent = totalRevisions > 0 ? Math.round((completedRevisionsCount / totalRevisions) * 100) : 0;

  const handleSubjectChange = (index: number, value: string) => {
    const updated = [...resolvedSubjects] as [string, string, string];
    updated[index] = value;
    onUpdateSubjects(selectedDateStr, updated);
  };

  const handlePagesChange = (index: number, value: string) => {
    const updated = [...currentPages] as [string, string, string];
    updated[index] = value;
    onUpdatePages(selectedDateStr, updated);
  };

  if (view === 'revision') {
    return (
      <div className="bg-white border border-[#E5E4E2] rounded p-6 flex flex-col h-full gap-5 shadow-sm" id="revisions-plan-container">
        {/* REVISIONS SECTION */}
        <div className="flex flex-col gap-3 flex-1 min-h-[200px]" id="revisions-section">
          <div className="flex items-center justify-between" id="revisions-header">
            <h2 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-[0.2em] border-l-4 border-orange-400 pl-3" id="revisions-title">
              Revision Plan
            </h2>
            <div className="flex gap-1.5" id="interval-pills">
              <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-[9px] font-bold rounded-full font-mono">3 DAYS</span>
              <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[9px] font-bold rounded-full font-mono">7 DAYS</span>
              <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-[9px] font-bold rounded-full font-mono">21 DAYS</span>
            </div>
          </div>

          {totalRevisions === 0 ? (
            /* Empty State */
            <div className="bg-white border border-[#E5E4E2] rounded p-8 flex flex-col items-center justify-center text-center flex-1" id="revisions-empty-state">
              <div className="w-9 h-9 rounded-full bg-zinc-50 flex items-center justify-center mb-2.5 text-zinc-400 border border-zinc-100" id="empty-state-icon-bg">
                <CheckCircle2 size={16} className="text-zinc-300" />
              </div>
              <p className="text-xs font-semibold text-zinc-700" id="empty-state-title">No Revisions Due Today</p>
              <p className="text-[11px] text-zinc-400 max-w-[280px] mt-1 leading-relaxed" id="empty-state-desc">
                Revisions are auto-scheduled 3, 7, and 21 days after page logs are saved.
              </p>
            </div>
          ) : (
            /* Revisions Table */
            <div className="bg-white rounded border border-[#E5E4E2] overflow-hidden shadow-sm flex-1 flex flex-col" id="revisions-table-container">
              <div className="overflow-y-auto max-h-[360px] flex-1">
                <table className="w-full text-left text-xs" id="revisions-table">
                  <thead className="bg-[#F9FAFB] text-[10px] uppercase text-zinc-500 border-b border-[#E5E4E2] sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-2 font-bold tracking-wider">Subject</th>
                      <th className="px-4 py-2 font-bold tracking-wider">Pages</th>
                      <th className="px-4 py-2 font-bold tracking-wider">Type</th>
                      <th className="px-4 py-2 text-right font-bold tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {revisions.map((rev) => (
                      <tr
                        key={rev.key}
                        onClick={() => onToggleRevision(rev.key)}
                        className={`hover:bg-zinc-50/50 cursor-pointer transition-colors ${
                          rev.completed ? 'opacity-50 bg-zinc-50/20' : ''
                        }`}
                        id={`revision-row-${rev.key}`}
                      >
                        <td className="px-4 py-2.5 font-medium text-zinc-800">
                          <p className={`font-semibold ${rev.completed ? 'line-through text-zinc-400' : ''}`}>
                            {rev.subjectName}
                          </p>
                          <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                            Logged {formatShortDate(rev.sourceDateStr)}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 font-mono font-bold text-zinc-700">
                          {rev.pages}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`
                            text-[10px] font-extrabold font-mono uppercase tracking-wider
                            ${rev.interval === 3 
                              ? 'text-orange-600' 
                              : rev.interval === 7 
                                ? 'text-green-600' 
                                : 'text-purple-600'
                            }
                          `}>
                            R-{String(rev.interval).padStart(2, '0')}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={rev.completed}
                            onChange={() => onToggleRevision(rev.key)}
                            className={`w-4 h-4 rounded cursor-pointer transition-colors focus:ring-0 ${
                              rev.interval === 3 
                                ? 'accent-orange-500' 
                                : rev.interval === 7 
                                  ? 'accent-green-500' 
                                  : 'accent-purple-500'
                            }`}
                            id={`revision-checkbox-${rev.key}`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Otherwise, default (or view === 'new')
  return (
    <div className="bg-white border border-[#E5E4E2] rounded p-6 flex flex-col h-full gap-5 shadow-sm" id="daily-plan-container">
      {/* Date Header */}
      <div className="flex justify-between items-center pb-4 border-b border-[#E5E4E2]" id="plan-header">
        <div>
          <h2 className="text-xs font-semibold text-zinc-400 font-mono uppercase tracking-[0.15em]" id="plan-date-subtitle">
            Study Workspace
          </h2>
          <h2 className="text-lg font-bold text-zinc-900 tracking-tight mt-0.5" id="plan-date-title">
            {formatReadableDate(selectedDateStr)}
          </h2>
        </div>
        <div className="text-right hidden sm:block">
          <span className="text-[10px] font-mono font-bold px-2 py-1 bg-zinc-100 rounded border border-zinc-200 text-zinc-600">
            Auto-saves instantly
          </span>
        </div>
      </div>

      {/* Spaced Repetition Flow Quick Reference Card */}
      <div className="bg-[#F9FAFB] border border-[#E5E4E2] p-3 rounded text-xs text-zinc-600 flex gap-2.5 items-start" id="plan-flow-card">
        <HelpCircle size={15} className="text-zinc-400 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-0.5" id="plan-flow-text">
          <p className="font-semibold text-zinc-800">1, 3, 7, 21-Day Spaced Repetition Flow:</p>
          <p className="leading-relaxed text-zinc-500">
            Add studied pages under <span className="font-medium text-blue-600">New Study</span> today. Revisions automatically appear on: 
            <span className="font-bold text-orange-600 mx-0.5">Day 3</span>, 
            <span className="font-bold text-green-600 mx-0.5">Day 7</span>, and 
            <span className="font-bold text-purple-600 mx-0.5">Day 21</span>.
          </p>
        </div>
      </div>

      {/* NEW STUDY SECTION */}
      <div className="flex flex-col gap-3" id="new-study-section">
        <div className="flex items-center justify-between" id="new-study-header">
          <h2 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-[0.2em] border-l-4 border-blue-500 pl-3" id="new-study-title">
            New Study
          </h2>
          <span className="text-[10px] font-mono text-zinc-400" id="new-study-hint">Day 1 of Cycle</span>
        </div>

        <div className="space-y-3" id="new-study-fields">
          {[0, 1, 2].map(index => (
            <div key={index} className="grid grid-cols-12 gap-3 items-center bg-white p-2.5 px-3 rounded border border-[#E5E4E2] shadow-2xs hover:border-zinc-300 transition-colors" id={`new-study-row-${index}`}>
              <div className="col-span-1 text-center font-mono font-bold text-xs text-zinc-300" id={`set-label-${index}`}>
                #{index + 1}
              </div>
              <div className="col-span-7 border-r border-[#E5E4E2]/60 pr-3" id={`subject-col-${index}`}>
                <label className="block text-[9px] uppercase tracking-wider text-zinc-400 mb-0.5 font-bold font-mono">Subject</label>
                <input
                  type="text"
                  value={resolvedSubjects[index]}
                  onChange={e => handleSubjectChange(index, e.target.value)}
                  placeholder={`Subject ${index + 1}`}
                  className="w-full text-sm font-semibold border-none p-0 focus:ring-0 focus:outline-none bg-transparent text-zinc-800"
                  id={`subject-input-${index}`}
                />
              </div>
              <div className="col-span-4" id={`pages-col-${index}`}>
                <label className="block text-[9px] uppercase tracking-wider text-zinc-400 mb-0.5 font-bold font-mono">Pages</label>
                <input
                  type="text"
                  value={currentPages[index]}
                  onChange={e => handlePagesChange(index, e.target.value)}
                  placeholder="e.g. 142-158"
                  className="w-full text-sm font-bold font-mono border-none p-0 focus:ring-0 focus:outline-none bg-transparent text-zinc-700"
                  id={`pages-input-${index}`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {!view && (
        <>
          {/* REVISIONS SECTION */}
          <div className="flex flex-col gap-3 flex-1 min-h-[220px]" id="revisions-section">
            <div className="flex items-center justify-between" id="revisions-header">
              <h2 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-[0.2em] border-l-4 border-orange-400 pl-3" id="revisions-title">
                Revision Plan
              </h2>
              <div className="flex gap-1.5" id="interval-pills">
                <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-[9px] font-bold rounded-full font-mono">3 DAYS</span>
                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[9px] font-bold rounded-full font-mono">7 DAYS</span>
                <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-[9px] font-bold rounded-full font-mono">21 DAYS</span>
              </div>
            </div>

            {totalRevisions === 0 ? (
              /* Empty State */
              <div className="bg-white border border-[#E5E4E2] rounded p-8 flex flex-col items-center justify-center text-center flex-1" id="revisions-empty-state">
                <div className="w-9 h-9 rounded-full bg-zinc-50 flex items-center justify-center mb-2.5 text-zinc-400 border border-zinc-100" id="empty-state-icon-bg">
                  <CheckCircle2 size={16} className="text-zinc-300" />
                </div>
                <p className="text-xs font-semibold text-zinc-700" id="empty-state-title">No Revisions Due Today</p>
                <p className="text-[11px] text-zinc-400 max-w-[280px] mt-1 leading-relaxed" id="empty-state-desc">
                  Revisions are auto-scheduled 3, 7, and 21 days after page logs are saved.
                </p>
              </div>
            ) : (
              /* Revisions Table */
              <div className="bg-white rounded border border-[#E5E4E2] overflow-hidden shadow-sm flex-1 flex flex-col" id="revisions-table-container">
                <div className="overflow-y-auto max-h-[360px] flex-1">
                  <table className="w-full text-left text-xs" id="revisions-table">
                    <thead className="bg-[#F9FAFB] text-[10px] uppercase text-zinc-500 border-b border-[#E5E4E2] sticky top-0 z-10">
                      <tr>
                        <th className="px-4 py-2 font-bold tracking-wider">Subject</th>
                        <th className="px-4 py-2 font-bold tracking-wider">Pages</th>
                        <th className="px-4 py-2 font-bold tracking-wider">Type</th>
                        <th className="px-4 py-2 text-right font-bold tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {revisions.map((rev) => (
                        <tr
                          key={rev.key}
                          onClick={() => onToggleRevision(rev.key)}
                          className={`hover:bg-zinc-50/50 cursor-pointer transition-colors ${
                            rev.completed ? 'opacity-50 bg-zinc-50/20' : ''
                          }`}
                          id={`revision-row-${rev.key}`}
                        >
                          <td className="px-4 py-2.5 font-medium text-zinc-800">
                            <p className={`font-semibold ${rev.completed ? 'line-through text-zinc-400' : ''}`}>
                              {rev.subjectName}
                            </p>
                            <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                              Logged {formatShortDate(rev.sourceDateStr)}
                            </p>
                          </td>
                          <td className="px-4 py-2.5 font-mono font-bold text-zinc-700">
                            {rev.pages}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={`
                              text-[10px] font-extrabold font-mono uppercase tracking-wider
                              ${rev.interval === 3 
                                ? 'text-orange-600' 
                                : rev.interval === 7 
                                  ? 'text-green-600' 
                                  : 'text-purple-600'
                              }
                            `}>
                              R-{String(rev.interval).padStart(2, '0')}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={rev.completed}
                              onChange={() => onToggleRevision(rev.key)}
                              className={`w-4 h-4 rounded cursor-pointer transition-colors focus:ring-0 ${
                                rev.interval === 3 
                                  ? 'accent-orange-500' 
                                  : rev.interval === 7 
                                    ? 'accent-green-500' 
                                    : 'accent-purple-500'
                              }`}
                              id={`revision-checkbox-${rev.key}`}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
