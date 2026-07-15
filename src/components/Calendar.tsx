/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, CheckCircle2, BookOpen } from 'lucide-react';
import { getCalendarMonthGrid, toDateStr, formatShortDate } from '../utils/date';
import { DayTrackerState, getRevisionsForDate } from '../types';

interface CalendarProps {
  selectedDateStr: string;
  onSelectDate: (dateStr: string) => void;
  state: DayTrackerState;
}

export default function Calendar({ selectedDateStr, onSelectDate, state }: CalendarProps) {
  // Current month being viewed in calendar (defaults to selected date's month)
  const initialDate = new Date(selectedDateStr + 'T00:00:00');
  const [currentYear, setCurrentYear] = useState(initialDate.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(initialDate.getMonth()); // 0-indexed

  const todayStr = toDateStr(new Date());

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const handleGoToToday = () => {
    const today = new Date();
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    onSelectDate(toDateStr(today));
  };

  const gridCells = getCalendarMonthGrid(currentYear, currentMonth);
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthName = new Date(currentYear, currentMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="bg-white border border-[#E5E4E2] rounded p-1.5 md:p-6 flex flex-col shadow-sm" id="calendar-container">
      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-2 md:mb-6 pb-2 md:pb-4 border-b border-[#E5E4E2]/60" id="calendar-header">
        <div>
          <h2 className="text-[9px] md:text-xs font-semibold text-zinc-400 font-mono uppercase tracking-[0.15em]">
            Schedule View
          </h2>
          <h2 className="text-xs md:text-lg font-bold text-[#1A1A1A] tracking-tight mt-0.5" id="calendar-month-name">
            {monthName}
          </h2>
        </div>
        <div className="flex items-center gap-0.5 md:gap-1.5" id="calendar-navigation">
          <button
            onClick={handleGoToToday}
            className="px-1.5 py-0.5 md:px-2.5 md:py-1 text-[8px] md:text-xs font-semibold text-zinc-600 hover:text-zinc-900 bg-zinc-50 hover:bg-zinc-100 rounded border border-[#E5E4E2] transition-colors cursor-pointer"
            id="btn-today"
          >
            Today
          </button>
          <button
            onClick={handlePrevMonth}
            className="p-0.5 md:p-1 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 rounded border border-[#E5E4E2] transition-colors cursor-pointer"
            aria-label="Previous month"
            id="btn-prev-month"
          >
            <ChevronLeft size={10} className="md:w-4 md:h-4" />
          </button>
          <button
            onClick={handleNextMonth}
            className="p-0.5 md:p-1 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 rounded border border-[#E5E4E2] transition-colors cursor-pointer"
            aria-label="Next month"
            id="btn-next-month"
          >
            <ChevronRight size={10} className="md:w-4 md:h-4" />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-0.5 text-center mb-1" id="calendar-weekdays">
        {weekDays.map(day => (
          <div key={day} className="text-[8px] md:text-[10px] font-bold text-zinc-400 py-0.5 md:py-1 font-mono uppercase tracking-wider" id={`weekday-${day.toLowerCase()}`}>
            {day[0]}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-0.5" id="calendar-days-grid">
        {gridCells.map((cell, idx) => {
          const isSelected = cell.dateStr === selectedDateStr;
          const isToday = cell.dateStr === todayStr;
          
          // Calculate stats for this cell
          const newStudyPages = state.pages[cell.dateStr];
          const hasNewStudy = newStudyPages && newStudyPages.some(p => p && p.trim().length > 0);
          
          // Count revisions
          const dueRevisions = getRevisionsForDate(cell.dateStr, state);
          const totalRevisions = dueRevisions.length;
          const completedRevisionsCount = dueRevisions.filter(r => r.completed).length;
          const revisionsDone = totalRevisions > 0 && completedRevisionsCount === totalRevisions;

          return (
            <button
              key={`${cell.dateStr}-${idx}`}
              onClick={() => onSelectDate(cell.dateStr)}
              className={`
                relative aspect-square md:aspect-auto md:min-h-[48px] p-0.5 md:p-1.5 rounded flex flex-col justify-between text-left transition-all border cursor-pointer focus:outline-none
                ${cell.isCurrentMonth ? 'text-zinc-800' : 'text-zinc-300 bg-zinc-50/20 border-[#E5E4E2]/40'}
                ${isSelected 
                  ? 'bg-zinc-950 text-white border-zinc-950 shadow-xs z-10' 
                  : isToday 
                    ? 'bg-amber-50/50 border-amber-300 text-amber-950 hover:bg-amber-100/30' 
                    : 'bg-white border-[#E5E4E2] hover:bg-zinc-50'
                }
              `}
              id={`calendar-day-${cell.dateStr}`}
            >
              {/* Day Number and Today Indicator */}
              <div className="flex items-center justify-between w-full" id={`day-number-row-${cell.dateStr}`}>
                <span className={`text-[8px] md:text-xs font-bold font-mono ${isSelected ? 'text-white' : 'text-zinc-800'}`}>
                  {cell.dayNumber}
                </span>
                {isToday && !isSelected && (
                  <span className="w-0.5 md:w-1.5 h-0.5 md:h-1.5 rounded-full bg-amber-500 animate-pulse" title="Today" id={`today-dot-${cell.dateStr}`} />
                )}
              </div>

              {/* Day Indicators (New Study & Revisions) */}
              <div className="flex flex-col gap-0.5 mt-0.5 w-full overflow-hidden" id={`indicators-${cell.dateStr}`}>
                {/* Desktop layout: Rich badges with text */}
                <div className="hidden md:flex flex-col gap-1 w-full" id={`indicators-desktop-${cell.dateStr}`}>
                  {/* New Study Indicator */}
                  {hasNewStudy && (
                    <div 
                      className={`flex items-center justify-start gap-1 text-[9px] font-bold px-1 py-0.5 rounded leading-none truncate ${
                        isSelected 
                          ? 'bg-zinc-800 text-zinc-200 border border-zinc-700' 
                          : 'bg-blue-50 text-blue-700 border border-blue-100'
                      }`}
                      title="New study session"
                      id={`new-study-indicator-desktop-${cell.dateStr}`}
                    >
                      <BookOpen size={9} className="shrink-0 text-blue-500" />
                      <span>Study</span>
                    </div>
                  )}

                  {/* Revisions Indicator */}
                  {totalRevisions > 0 && (
                    <div 
                      className={`flex items-center justify-between gap-1 text-[9px] font-bold px-1 py-0.5 rounded leading-none truncate ${
                        isSelected 
                          ? revisionsDone 
                            ? 'bg-zinc-800 text-zinc-300' 
                            : 'bg-zinc-800 text-zinc-300'
                          : revisionsDone
                            ? 'bg-green-50 text-green-700 border border-green-100'
                            : 'bg-orange-50 text-orange-700 border border-orange-100'
                      }`}
                      title={`${completedRevisionsCount}/${totalRevisions} revisions completed`}
                      id={`revision-indicator-desktop-${cell.dateStr}`}
                    >
                      <div className="flex items-center gap-1 min-w-0">
                        <CheckCircle2 size={9} className={`shrink-0 ${revisionsDone ? 'text-green-500' : 'text-orange-500'}`} />
                        <span className="truncate">Revise</span>
                      </div>
                      <span className="font-mono text-[8px] shrink-0 font-bold opacity-85">
                        {completedRevisionsCount}/{totalRevisions}
                      </span>
                    </div>
                  )}
                </div>

                {/* Mobile layout: Compact minimal dots to prevent long columns */}
                <div className="flex md:hidden items-center justify-center gap-0.5 mt-auto w-full h-1" id={`indicators-mobile-${cell.dateStr}`}>
                  {hasNewStudy && (
                    <span 
                      className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-blue-500'}`} 
                      title="New study session" 
                    />
                  )}
                  {totalRevisions > 0 && (
                    <span 
                      className={`w-1 h-1 rounded-full ${
                        isSelected 
                          ? 'bg-white' 
                          : revisionsDone ? 'bg-green-500' : 'bg-orange-500'
                      }`}
                      title={`${completedRevisionsCount}/${totalRevisions} revisions completed`}
                    />
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 md:mt-6 pt-3 md:pt-4 border-t border-[#E5E4E2] flex flex-wrap items-center justify-center gap-y-1.5 gap-x-3 md:gap-x-5 text-[10px] md:text-[11px] text-zinc-500" id="calendar-legend">
        <div className="flex items-center gap-1.5" id="legend-today">
          <div className="w-2.5 h-2.5 rounded bg-amber-50 border border-amber-200" />
          <span>Today</span>
        </div>
        <div className="flex items-center gap-1.5" id="legend-new-study">
          <div className="w-2.5 h-2.5 rounded bg-blue-50 border border-blue-100" />
          <span>New Study</span>
        </div>
        <div className="flex items-center gap-1.5" id="legend-revision-pending">
          <div className="w-2.5 h-2.5 rounded bg-orange-50 border border-orange-100" />
          <span>Revision Pending</span>
        </div>
        <div className="flex items-center gap-1.5" id="legend-revision-done">
          <div className="w-2.5 h-2.5 rounded bg-green-50 border border-green-100" />
          <span>Revision Done</span>
        </div>
      </div>
    </div>
  );
}
