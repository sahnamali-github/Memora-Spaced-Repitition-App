/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  GraduationCap, 
  Sparkles, 
  Trash2, 
  RefreshCw, 
  Info, 
  Calendar as CalendarIcon, 
  BookOpen, 
  CheckCircle, 
  Flame, 
  HelpCircle,
  TrendingUp,
  Smartphone,
  Monitor,
  Wifi,
  Battery,
  Signal
} from 'lucide-react';
import Calendar from './components/Calendar';
import DailyPlan from './components/DailyPlan';
import { DayTrackerState, resolveSubjectsForDate, getRevisionsForDate } from './types';
import { toDateStr, addDays, formatReadableDate } from './utils/date';

const LOCAL_STORAGE_KEY = 'daytracker_state';

// Helper to generate default initial state with historical entries for first-time use
function getInitialState(): DayTrackerState {
  const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed.subjects && parsed.pages && parsed.completedRevisions) {
        return parsed as DayTrackerState;
      }
    } catch (e) {
      console.error('Failed to parse saved state, loading default', e);
    }
  }

  // Create mock historical data relative to today so that revisions are visible today!
  const today = new Date();
  const todayStr = toDateStr(today);
  const twoDaysAgoStr = addDays(todayStr, -2);
  const sixDaysAgoStr = addDays(todayStr, -6);
  const twentyDaysAgoStr = addDays(todayStr, -20);

  const initialSubjects: Record<string, [string, string, string]> = {};
  const initialPages: Record<string, [string, string, string]> = {};
  const initialCompleted: Record<string, boolean> = {};

  // Define a nice initial subjects flow starting 20 days ago
  initialSubjects[twentyDaysAgoStr] = ['Database Systems', 'Physics II', 'Modern History'];
  // Let's edit a subject 6 days ago (so it propagates forward)
  initialSubjects[sixDaysAgoStr] = ['Database Systems', 'Electromagnetism', 'Modern History'];
  // Let's edit another subject 2 days ago
  initialSubjects[twoDaysAgoStr] = ['Cloud Computing', 'Electromagnetism', 'Modern History'];

  // Add pages studied 20 days ago
  initialPages[twentyDaysAgoStr] = ['Pages 1-15', 'Pages 100-112', 'Pages 45-60'];
  // Add pages studied 6 days ago
  initialPages[sixDaysAgoStr] = ['Pages 16-30', 'Pages 113-130', 'Pages 61-75'];
  // Add pages studied 2 days ago
  initialPages[twoDaysAgoStr] = ['Pages 31-45', 'Pages 131-142', 'Pages 76-90'];

  // Completed some older revisions
  initialCompleted[`${twentyDaysAgoStr}_3_0`] = true;
  initialCompleted[`${twentyDaysAgoStr}_3_1`] = true;
  initialCompleted[`${twentyDaysAgoStr}_7_0`] = true;

  return {
    subjects: initialSubjects,
    pages: initialPages,
    completedRevisions: initialCompleted,
  };
}

export default function App() {
  const [state, setState] = useState<DayTrackerState>(getInitialState);
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => toDateStr(new Date()));
  const [showInfo, setShowInfo] = useState(true);
  const [simulatedMobile, setSimulatedMobile] = useState(true);
  const [simulatedTime, setSimulatedTime] = useState('09:41');

  // Keep simulated time updated
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      let minutes = now.getMinutes();
      const padHours = hours.toString().padStart(2, '0');
      const padMinutes = minutes.toString().padStart(2, '0');
      setSimulatedTime(`${padHours}:${padMinutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  // Auto-save state to localStorage on any change
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const handleUpdateSubjects = (dateStr: string, updatedSubjects: [string, string, string]) => {
    setState(prev => ({
      ...prev,
      subjects: {
        ...prev.subjects,
        [dateStr]: updatedSubjects
      }
    }));
  };

  const handleUpdatePages = (dateStr: string, updatedPages: [string, string, string]) => {
    setState(prev => ({
      ...prev,
      pages: {
        ...prev.pages,
        [dateStr]: updatedPages
      }
    }));
  };

  const handleToggleRevision = (key: string) => {
    setState(prev => {
      const completedRevisions = { ...prev.completedRevisions };
      if (completedRevisions[key]) {
        delete completedRevisions[key];
      } else {
        completedRevisions[key] = true;
      }
      return {
        ...prev,
        completedRevisions
      };
    });
  };

  const handleClearData = () => {
    if (window.confirm('Are you sure you want to clear all studies and revisions? This cannot be undone.')) {
      const freshState: DayTrackerState = {
        subjects: {
          [selectedDateStr]: ['Subject 1', 'Subject 2', 'Subject 3']
        },
        pages: {},
        completedRevisions: {},
      };
      setState(freshState);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(freshState));
    }
  };

  // --- STATS CALCULATIONS ---
  // Total study sessions logged
  const totalStudiesCount = Object.keys(state.pages).filter(
    date => state.pages[date].some(p => p && p.trim().length > 0)
  ).length;

  // Total completed revisions
  const totalRevisionsDone = Object.keys(state.completedRevisions).length;

  // Calculate Streak
  const calculateStreak = (): number => {
    let streak = 0;
    const today = new Date();
    let currentCheck = today;
    
    while (true) {
      const checkStr = toDateStr(currentCheck);
      const studyOnDay = state.pages[checkStr];
      const hasStudy = studyOnDay && studyOnDay.some(p => p && p.trim().length > 0);
      
      const dayRevisions = getRevisionsForDate(checkStr, state);
      const hasRevisions = dayRevisions.length > 0;
      const allRevisionsDone = hasRevisions && dayRevisions.every(r => r.completed);

      // A active day is one where they either studied something new or fully completed revisions
      if (hasStudy || (hasRevisions && allRevisionsDone)) {
        streak++;
        // Move to previous day
        currentCheck = new Date(currentCheck.getTime() - 24 * 60 * 60 * 1000);
      } else {
        // If today is empty, check if yesterday was active. If yesterday was active, the streak is alive.
        if (streak === 0 && checkStr === toDateStr(today)) {
          currentCheck = new Date(today.getTime() - 24 * 60 * 60 * 1000);
          const yesterdayStr = toDateStr(currentCheck);
          const yestStudy = state.pages[yesterdayStr];
          const hasYestStudy = yestStudy && yestStudy.some(p => p && p.trim().length > 0);
          const yestRevisions = getRevisionsForDate(yesterdayStr, state);
          const hasYestRevisions = yestRevisions.length > 0;
          const allYestRevisionsDone = hasYestRevisions && yestRevisions.every(r => r.completed);
          
          if (hasYestStudy || (hasYestRevisions && allYestRevisionsDone)) {
            currentCheck = new Date(currentCheck.getTime() - 24 * 60 * 60 * 1000);
            streak = 1;
            continue;
          }
        }
        break;
      }
    }
    return streak;
  };

  const currentStreak = calculateStreak();

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#2D2D2D] flex flex-col font-sans selection:bg-zinc-900 selection:text-white" id="daytracker-app-simulator-wrapper">
      {/* Simulation Top Control Deck (Only shown on wider screens) */}
      <div className="hidden md:flex bg-zinc-900 text-zinc-100 py-2.5 px-6 items-center justify-between border-b border-zinc-800 shrink-0 select-none shadow-md z-50" id="simulator-control-bar">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-zinc-950 shadow-xs font-bold text-sm" id="simulator-icon">
            DT
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-tight">DayTracker App Simulator</h1>
            <p className="text-[10px] text-zinc-400 font-medium">Spaced Repetition Scheduler &bull; Mobile Viewport Ready</p>
          </div>
        </div>
        
        <div className="flex items-center gap-1.5 bg-zinc-800 p-1 rounded-lg border border-zinc-700" id="sim-view-toggle">
          <button 
            onClick={() => setSimulatedMobile(true)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${simulatedMobile ? 'bg-zinc-950 text-white shadow-xs' : 'text-zinc-400 hover:text-zinc-200'}`}
            id="toggle-mobile-mode"
          >
            <Smartphone size={13} />
            <span>Mobile App Frame</span>
          </button>
          <button 
            onClick={() => setSimulatedMobile(false)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${!simulatedMobile ? 'bg-zinc-950 text-white shadow-xs' : 'text-zinc-400 hover:text-zinc-200'}`}
            id="toggle-web-mode"
          >
            <Monitor size={13} />
            <span>Fullscreen Responsive</span>
          </button>
        </div>
      </div>

      {simulatedMobile ? (
        /* ================= MOBILE SIMULATOR FRAME CONTAINER ================= */
        <div className="flex-1 flex items-center justify-center p-0 md:p-6 md:bg-zinc-100/50" id="simulator-canvas">
          {/* Stunning 3D-styled physical mobile phone mockup */}
          <div 
            className="relative w-full h-full md:max-w-[430px] md:h-[860px] bg-[#FAF9F6] text-[#2D2D2D] rounded-none md:rounded-[48px] border-0 md:border-[12px] border-zinc-950 shadow-none md:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] flex flex-col overflow-hidden" 
            id="phone-device"
          >
            {/* Simulated iPhone Camera Island / Pill Notch */}
            <div className="hidden md:flex absolute top-2.5 left-1/2 -translate-x-1/2 w-28 h-5 bg-zinc-950 rounded-full z-50 items-center justify-center gap-2" id="sim-notch">
              <div className="w-2 h-2 rounded-full bg-zinc-900 border border-zinc-800" />
              <div className="w-1.5 h-1.5 rounded-full bg-zinc-900 border border-zinc-800" />
            </div>

            {/* Simulated Dynamic Mobile Status Bar */}
            <div className="hidden md:flex h-10 bg-white border-b border-[#E5E4E2]/20 items-center justify-between px-6 shrink-0 z-40 text-[11px] font-bold text-zinc-800 select-none" id="sim-status-bar">
              <span className="font-sans font-extrabold">{simulatedTime}</span>
              <div className="flex items-center gap-1.5">
                <Signal size={12} className="text-zinc-800" />
                <span className="text-[8px] font-mono tracking-tight font-extrabold">5G</span>
                <Wifi size={12} className="text-zinc-800" />
                <div className="flex items-center gap-0.5" id="sim-battery-wrap">
                  <span className="text-[8px] font-mono text-zinc-700">92%</span>
                  <Battery size={13} className="text-zinc-800 fill-zinc-800" />
                </div>
              </div>
            </div>

            {/* Mobile App Scrollable Workspace */}
            <div className="flex-1 overflow-y-auto flex flex-col bg-[#FAF9F6]" id="phone-scrollable-content">
              {/* Native App Mini Header */}
              <header className="bg-white border-b border-[#E5E4E2] px-4 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-2xs" id="phone-header">
                <div className="flex items-center gap-2.5" id="phone-logo-wrapper">
                  <div className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-white shadow-xs" id="phone-logo">
                    <GraduationCap size={18} />
                  </div>
                  <div>
                    <h1 className="text-sm font-bold tracking-tight text-zinc-900 flex items-center gap-1" id="phone-title">
                      DayTracker
                      <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100">
                        1-3-7-21
                      </span>
                    </h1>
                    <p className="text-[9px] text-zinc-400 font-medium leading-none mt-0.5" id="phone-subtitle">Spaced Repetition Scheduler</p>
                  </div>
                </div>

                <div className="flex items-center gap-2" id="phone-actions">
                  {/* Streak stat count */}
                  <div className="flex items-center gap-1 px-2 py-1 bg-white border border-[#E5E4E2] rounded-md shadow-2xs" title="Study Streak" id="phone-streak-badge">
                    <Flame size={12} className="text-amber-500 fill-amber-500" />
                    <span className="text-[10px] font-bold text-zinc-800 font-mono leading-none">{currentStreak}d</span>
                  </div>

                  {/* Reset Database */}
                  <button
                    onClick={handleClearData}
                    className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-all cursor-pointer"
                    title="Reset Database"
                    id="phone-btn-reset"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </header>

              {/* Simulated App Workspace */}
              <div className="p-3 flex flex-col gap-3.5" id="phone-content-body">
                {/* Compact Spaced Repetition Info Banner */}
                {showInfo && (
                  <motion.div 
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white text-[#2D2D2D] rounded-lg p-3 border border-[#E5E4E2] shadow-2xs relative overflow-hidden flex flex-col gap-2.5 border-l-4 border-blue-500"
                    id="phone-info-banner"
                  >
                    <div className="flex items-start gap-2.5" id="phone-banner-content">
                      <div className="p-1.5 bg-blue-50 rounded text-blue-600 border border-blue-100 shrink-0" id="phone-banner-icon-bg">
                        <Sparkles size={12} className="animate-pulse" />
                      </div>
                      <div id="phone-banner-text">
                        <h3 className="font-bold text-[10px] tracking-tight text-[#1A1A1A]">
                          1-3-7-21-Day Spaced Repetition
                        </h3>
                        <p className="text-zinc-500 text-[9.5px] mt-0.5 leading-relaxed" id="phone-banner-description">
                          Write studied pages under **New Study** today. Revisions automatically populate **Day 3, Day 7, and Day 21** later. Subjects automatically cascade forward daily to keep your syllabus fully synced!
                        </p>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => setShowInfo(false)}
                      className="text-[10px] text-zinc-500 hover:text-zinc-800 font-semibold py-1 bg-zinc-50 rounded hover:bg-zinc-100 border border-[#E5E4E2] cursor-pointer text-center w-full transition-colors"
                      id="phone-banner-close"
                    >
                      Dismiss Instructions
                    </button>
                  </motion.div>
                )}

                {/* Left study workspace & top right 1/4th calendar & bottom revisions split layout inside phone viewport */}
                <div className="grid grid-cols-12 gap-3 items-start flex-1" id="phone-split-layout">
                  {/* LEFT PANEL: Selected Date Daily Plan (New Study portion) */}
                  <section className="col-span-8 flex flex-col" id="phone-new-study-panel">
                    <DailyPlan
                      view="new"
                      selectedDateStr={selectedDateStr}
                      state={state}
                      onUpdateSubjects={handleUpdateSubjects}
                      onUpdatePages={handleUpdatePages}
                      onToggleRevision={handleToggleRevision}
                    />
                  </section>

                  {/* RIGHT PANEL: Monthly Calendar Overview (Compact right top side portion, 1/4th screen) */}
                  <section className="col-span-4 flex flex-col" id="phone-calendar-panel">
                    <Calendar
                      selectedDateStr={selectedDateStr}
                      onSelectDate={setSelectedDateStr}
                      state={state}
                    />
                  </section>

                  {/* BOTTOM PANEL: Revision Plan (Spanning full width below) */}
                  <section className="col-span-12 flex flex-col mt-1" id="phone-revisions-panel">
                    <DailyPlan
                      view="revision"
                      selectedDateStr={selectedDateStr}
                      state={state}
                      onUpdateSubjects={handleUpdateSubjects}
                      onUpdatePages={handleUpdatePages}
                      onToggleRevision={handleToggleRevision}
                    />
                  </section>
                </div>
              </div>

              {/* iPhone simulated white/black home indicator slide bar */}
              <div className="hidden md:flex h-6 items-end justify-center pb-2 shrink-0 select-none mt-auto" id="phone-indicator-wrapper">
                <div className="w-28 h-1 bg-zinc-400/50 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================= FULL RESPONSIVE WEB APP VIEW ================= */
        <div className="flex-1 flex flex-col" id="web-app-full-container">
          {/* Standard Top Header */}
          <header className="bg-white border-b border-[#E5E4E2] z-40 px-6 py-4 flex items-center justify-between shadow-xs sticky top-0" id="web-app-header">
            <div className="flex items-center gap-3" id="web-logo-wrapper">
              <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-white shadow-xs" id="web-logo">
                <GraduationCap size={22} />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-zinc-900 flex items-center gap-1.5" id="web-title">
                  DayTracker
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100">
                    Spaced Repetition
                  </span>
                </h1>
                <p className="text-xs text-zinc-400 mt-0.5 font-medium" id="web-subtitle">1-3-7-21 Study Plan Scheduler</p>
              </div>
            </div>

            {/* Stats and Action Bar */}
            <div className="flex items-center gap-4" id="web-actions">
              {/* Streak Stat */}
              <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#E5E4E2] rounded-lg shadow-xs" title="Current Study Streak" id="web-streak-badge">
                <Flame size={15} className="text-amber-500 fill-amber-500" />
                <div className="text-left leading-none" id="web-streak-text">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Streak</span>
                  <span className="text-xs font-bold text-zinc-800 font-mono">{currentStreak} {currentStreak === 1 ? 'day' : 'days'}</span>
                </div>
              </div>

              {/* New Studies Stat */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white border border-[#E5E4E2] rounded-lg shadow-xs" id="web-studies-badge">
                <BookOpen size={15} className="text-blue-500" />
                <div className="text-left leading-none" id="web-studies-text">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">New Studies</span>
                  <span className="text-xs font-bold text-zinc-800 font-mono">{totalStudiesCount} logged</span>
                </div>
              </div>

              {/* Revisions Stat */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white border border-[#E5E4E2] rounded-lg shadow-xs" id="web-revisions-badge">
                <CheckCircle size={15} className="text-emerald-500" />
                <div className="text-left leading-none" id="web-revisions-text">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Revisions</span>
                  <span className="text-xs font-bold text-zinc-800 font-mono">{totalRevisionsDone} done</span>
                </div>
              </div>

              {/* Settings / Reset Button */}
              <button
                onClick={handleClearData}
                className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-[#E5E4E2] rounded-lg transition-all cursor-pointer"
                title="Reset Database to default state"
                id="web-btn-reset"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </header>

          {/* Main Content Workspace */}
          <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6" id="web-workspace">
            {/* Spaced Repetition Intro Banner */}
            {showInfo && (
              <motion.div 
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white text-[#2D2D2D] rounded-lg p-5 border border-[#E5E4E2] shadow-sm relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-l-4 border-blue-500"
                id="web-info-banner"
              >
                <div className="flex items-start gap-3.5" id="web-banner-content">
                  <div className="p-2 bg-blue-50 rounded text-blue-600 border border-blue-100 shrink-0 mt-0.5 md:mt-0" id="web-banner-icon-bg">
                    <Sparkles size={16} className="animate-pulse" />
                  </div>
                  <div id="web-banner-text">
                    <h3 className="font-bold text-sm tracking-tight text-[#1A1A1A] flex items-center gap-1.5" id="web-banner-title">
                      Space Repetition Study Plan Activated!
                    </h3>
                    <p className="text-zinc-500 text-xs max-w-3xl mt-1 leading-relaxed" id="web-banner-description">
                      DayTracker locks in high retention using the scientific **1, 3, 7, 21-day** spaced review schedule. 
                      When you record studied pages under <span className="text-blue-600 font-semibold">New Study</span>, 
                      the app automatically plans identical revisions 2 days, 6 days, and 20 days later. 
                      Subject sets automatically cascade forward day after day, keeping your syllabus fully synced!
                    </p>
                  </div>
                </div>
                
                <button
                  onClick={() => setShowInfo(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-800 font-mono px-3 py-1.5 bg-zinc-50 rounded hover:bg-zinc-100 border border-[#E5E4E2] shrink-0 cursor-pointer transition-colors"
                  id="web-banner-close"
                >
                  Got it
                </button>
              </motion.div>
            )}

            {/* Split screen layout with 1/4th top-right calendar */}
            <div className="grid grid-cols-12 gap-4 md:gap-6 items-start flex-1" id="web-split-layout">
              {/* LEFT PANEL: Selected Date Daily Plan (New Study portion) */}
              <section className="col-span-8 md:col-span-9 flex flex-col h-full" id="web-new-study-panel">
                <DailyPlan
                  view="new"
                  selectedDateStr={selectedDateStr}
                  state={state}
                  onUpdateSubjects={handleUpdateSubjects}
                  onUpdatePages={handleUpdatePages}
                  onToggleRevision={handleToggleRevision}
                />
              </section>

              {/* RIGHT PANEL: Monthly Calendar Overview (Compact right top side portion, 1/4th screen) */}
              <section className="col-span-4 md:col-span-3 flex flex-col" id="web-calendar-panel">
                <Calendar
                  selectedDateStr={selectedDateStr}
                  onSelectDate={setSelectedDateStr}
                  state={state}
                />
              </section>

              {/* BOTTOM PANEL: Revision Plan (Spanning full width below) */}
              <section className="col-span-12 flex flex-col" id="web-revisions-panel">
                <DailyPlan
                  view="revision"
                  selectedDateStr={selectedDateStr}
                  state={state}
                  onUpdateSubjects={handleUpdateSubjects}
                  onUpdatePages={handleUpdatePages}
                  onToggleRevision={handleToggleRevision}
                />
              </section>
            </div>
          </main>

          {/* Footer */}
          <footer className="bg-white py-3 border-t border-[#E5E4E2] text-center text-[11px] text-gray-500 font-mono mt-auto" id="web-footer">
            DayTracker &bull; Engineered for High-Retention Learning &bull; Data auto-saves instantly &bull; © 2026
          </footer>
        </div>
      )}
    </div>
  );
}

