import React, { useState, useEffect, useRef, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { Habit, DailyLog, HabitStats, UserProfile, AIInsight } from './types';
import { fetchAllData, saveHabits, saveLogs, saveTimestamps, getDateRange, getTodayStr } from './services/storageService';
import { Icon } from './components/Icons';
import { COLORS } from './constants';
import { Analytics } from './components/Analytics';
import { PerformanceTable } from './components/PerformanceTable';
import { generateInsight } from './services/geminiService';

// --- Configuration: Levels ---
const LEVELS = [
    { name: 'Novice', xp: 0 },
    { name: 'Apprentice', xp: 100 },
    { name: 'Regular', xp: 300 },
    { name: 'Disciplined', xp: 600 },
    { name: 'Elite', xp: 1200 },
    { name: 'Titan', xp: 2500 }
];

// --- Toast Component ---
interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'warning';
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setIsExiting(true), 4000);
    const removeTimer = setTimeout(() => onClose(), 4500);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, [onClose]);

  let bgClass = 'bg-[#1e293b]/90';
  let iconClass = 'bg-emerald-500/20 text-emerald-400';
  let iconName = 'Check';
  let title = 'Success';

  if (type === 'error') {
      iconClass = 'bg-red-500/20 text-red-400';
      iconName = 'Close';
      title = 'Error';
  } else if (type === 'warning') {
      iconClass = 'bg-amber-500/20 text-amber-400';
      iconName = 'Zap';
      title = 'Warning';
  }

  return (
    <div 
      className={`
        fixed top-12 md:top-8 left-1/2 z-[100] flex items-center gap-4 rounded-2xl 
        border border-white/10 px-6 py-4 shadow-2xl backdrop-blur-xl 
        transform -translate-x-1/2 pointer-events-none ${bgClass}
        ${isExiting ? 'animate-toast-slide-up' : 'animate-toast-slide-down'}
        w-[90vw] max-w-sm md:w-auto
      `}
    >
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconClass}`}>
        <Icon name={iconName} size={20} strokeWidth={3} />
      </div>
      <div>
        <p className="text-sm font-bold text-white">{title}</p>
        <p className="text-sm font-medium text-slate-300">{message}</p>
      </div>
    </div>
  );
};

// --- Component: Individual Habit Column (Timeline View) ---
interface HabitColumnProps {
  habit: Habit;
  logs: Record<string, boolean>;
  timestamps: Record<string, number>;
  onToggle: (id: string, date: string) => void;
  onDelete: (id: string) => void;
  onEdit: () => void;
}

const HabitColumn: React.FC<HabitColumnProps> = ({ habit, logs, timestamps, onToggle, onDelete, onEdit }) => {
  const dates = getDateRange(habit.startDate, habit.endDate);
  const today = getTodayStr();

  const listRef = useRef<HTMLDivElement>(null);
  
  // Auto-scroll to today
  useEffect(() => {
    if (listRef.current) {
      setTimeout(() => {
        const todayEl = listRef.current?.querySelector('[data-is-today="true"]');
        if (todayEl) todayEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 100);
    }
  }, []);

  const completed = dates.filter(d => logs[d]).length;
  const total = dates.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="flex h-full w-[85vw] md:w-[360px] shrink-0 snap-center flex-col overflow-hidden rounded-3xl border border-slate-700/50 bg-[#151e32] shadow-2xl transition-transform hover:border-slate-600">
      
      {/* Column Header */}
      <div className="relative z-10 border-b border-slate-700 bg-slate-800/80 p-4 md:p-5 backdrop-blur-md">
        <div className="flex items-start justify-between">
            <div className="flex items-center gap-3 md:gap-4 overflow-hidden">
                <span className="flex h-10 w-10 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-700/50 text-xl md:text-2xl shadow-inner select-none">
                    {habit.emoji}
                </span>
                <div className="min-w-0">
                    <h3 className="text-base md:text-lg font-bold text-white leading-tight truncate">{habit.name}</h3>
                    <p className="text-xs font-medium text-slate-400 mt-0.5 md:mt-1">{completed}/{total} Days Done</p>
                </div>
            </div>
            <div className="flex gap-1 shrink-0">
                 <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        onEdit();
                    }}
                    className="rounded-full p-2 text-slate-600 transition-colors hover:bg-indigo-500/10 hover:text-indigo-400"
                    title="Edit Category"
                >
                    <Icon name="Edit" size={16} />
                </button>
                <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete(habit.id);
                    }}
                    className="rounded-full p-2 text-slate-600 transition-colors hover:bg-red-500/10 hover:text-red-400 group/del"
                    title="Delete Category"
                >
                    <Icon name="Trash" size={16} className="group-hover/del:stroke-red-400" />
                </button>
            </div>
        </div>
        
        <div className="mt-4 md:mt-5 relative h-1.5 md:h-2 w-full rounded-full bg-slate-900 overflow-hidden">
            <div 
                className="absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out" 
                style={{ width: `${percent}%`, backgroundColor: habit.color }} 
            />
        </div>
      </div>

      {/* Date List */}
      <div ref={listRef} className="flex-1 overflow-y-auto p-2 md:p-3 custom-scrollbar space-y-1.5 md:space-y-2 bg-gradient-to-b from-[#151e32] to-[#0f172a]">
        {dates.map((date) => {
            const isChecked = !!logs[date];
            const isToday = date === today;
            const isPast = date < today;
            const isFuture = date > today;
            const dateObj = new Date(date);
            
            const timestamp = timestamps[`${habit.id}_${date}`];
            const isLocked = isChecked && timestamp && (Date.now() - timestamp > 10 * 60 * 1000);

            const isMissed = isPast && !isChecked;
            const canToggle = isToday; 

            return (
                <div 
                    key={date}
                    data-is-today={isToday}
                    onClick={() => canToggle && onToggle(habit.id, date)}
                    className={`
                        group relative flex items-center justify-between rounded-xl px-3 py-3 md:px-4 md:py-3.5 transition-all duration-300 border
                        ${isFuture ? 'opacity-30 cursor-not-allowed border-transparent' : ''}
                        ${isMissed ? 'opacity-50 cursor-not-allowed border-transparent' : ''}
                        ${isChecked 
                            ? 'bg-slate-800/80 border-slate-700 shadow-lg' 
                            : canToggle ? 'cursor-pointer hover:bg-slate-800/50 border-transparent hover:border-slate-700/50' : 'border-transparent cursor-default'}
                        ${isToday ? 'ring-1 ring-white/20 bg-white/5' : ''}
                    `}
                >
                    <div className="flex items-center gap-3 md:gap-4">
                        <div className="relative w-6 flex justify-center">
                            {isMissed ? (
                                <div className="h-1 w-3 rounded-full bg-slate-700" title="Missed"></div>
                            ) : (
                                <div 
                                    className={`flex h-5 w-5 md:h-6 md:w-6 items-center justify-center rounded-lg border transition-all duration-300
                                    ${isChecked 
                                        ? `border-transparent text-white shadow-md scale-105` 
                                        : 'border-slate-600 bg-slate-900/50 group-hover:border-slate-500'}`}
                                    style={{ backgroundColor: isChecked ? habit.color : 'transparent' }}
                                >
                                    {isChecked && !isLocked && <Icon name="Check" size={12} strokeWidth={4} className="md:w-[14px] md:h-[14px]" />}
                                    {isLocked && <Icon name="Lock" size={10} className="md:w-[12px] md:h-[12px]" />}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col">
                            <span className={`text-sm font-semibold transition-colors ${isChecked ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>
                                {dateObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-600">
                                {dateObj.toLocaleDateString('default', { weekday: 'long' })}
                            </span>
                        </div>
                    </div>

                    {isToday && (
                        <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-400 border border-indigo-500/20">
                            TODAY
                        </span>
                    )}
                    {isMissed && (
                        <span className="text-[10px] font-medium text-red-500/50 uppercase">Missed</span>
                    )}
                </div>
            );
        })}
      </div>
    </div>
  );
};

function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<DailyLog>({});
  const [timestamps, setTimestamps] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  
  // View State
  const [currentView, setCurrentView] = useState<'home' | 'tracker'>('home');

  // UI State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showDbErrorModal, setShowDbErrorModal] = useState(false);

  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [habitToDelete, setHabitToDelete] = useState<string | null>(null);
  const [toast, setToast] = useState<{msg: string, type: 'error' | 'success' | 'warning'} | null>(null);

  // AI State
  const [insight, setInsight] = useState<AIInsight | null>(null);
  const [isInsightLoading, setIsInsightLoading] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [start, setStart] = useState(getTodayStr());
  const [end, setEnd] = useState('');
  const [emoji, setEmoji] = useState('🔥');
  const [color, setColor] = useState(COLORS[4]);

  const showToast = (msg: string, type: 'error' | 'success' | 'warning') => {
    setToast(null);
    setTimeout(() => {
        setToast({ msg, type });
    }, 50);
  };

  useEffect(() => {
    // Initial async fetch
    const initData = async () => {
      setIsLoading(true);
      try {
        const data = await fetchAllData();
        setHabits(data.habits);
        setLogs(data.logs);
        setTimestamps(data.timestamps);
      } catch (e: any) {
        if (e.message.includes("Permission")) {
            setShowDbErrorModal(true);
        } else if (e.message.includes("404")) {
            // New database, safe to ignore
            console.log("New user initialized");
        } else {
            showToast("Offline Mode: Could not sync data.", "warning");
        }
      } finally {
        setIsLoading(false);
      }
    };

    initData();
    
    // Default end date is 30 days from now
    const d = new Date();
    d.setDate(d.getDate() + 30);
    setEnd(d.toISOString().split('T')[0]);
  }, []);

  // --- Calculations ---

  const calculateUserLevel = (totalCompleted: number): UserProfile => {
      let currentLevel = LEVELS[0];
      let nextLevel = LEVELS[1];

      for (let i = 0; i < LEVELS.length; i++) {
          if (totalCompleted >= LEVELS[i].xp) {
              currentLevel = LEVELS[i];
              nextLevel = LEVELS[i + 1] || { name: 'Max', xp: 100000 };
          }
      }

      const xpInLevel = totalCompleted - currentLevel.xp;
      const xpRequired = nextLevel.xp - currentLevel.xp;
      const levelProgress = Math.min(100, Math.floor((xpInLevel / xpRequired) * 100));

      return {
          xp: totalCompleted,
          level: currentLevel.name,
          levelProgress,
          nextLevelXp: nextLevel.xp
      };
  };

  const habitStats = useMemo(() => {
    const stats: Record<string, HabitStats> = {};
    const today = getTodayStr();
    
    habits.forEach(h => {
        const range = getDateRange(h.startDate, h.endDate);
        const pastOrToday = range.filter(d => d <= today);
        const completedDays = pastOrToday.filter(d => logs[h.id]?.[d]).length;
        const daysElapsed = pastOrToday.length;
        const missedDays = range.filter(d => d < today && !logs[h.id]?.[d]).length;

        // Streak Calculation
        let streak = 0;
        const sortedPast = [...pastOrToday].sort().reverse();
        const isTodayDone = logs[h.id]?.[today];
        if (isTodayDone) streak = 1;

        for (const d of sortedPast) {
            if (d === today) continue;
            if (logs[h.id]?.[d]) {
                streak++;
            } else {
                break;
            }
        }

        stats[h.id] = {
            completionRate: daysElapsed > 0 ? completedDays / daysElapsed : 0,
            currentStreak: streak,
            missedDays,
            completedDays,
            daysElapsed
        };
    });
    return stats;
  }, [habits, logs]);

  const userProfile = useMemo(() => {
    let totalCompleted = 0;
    Object.values(habitStats).forEach((s) => totalCompleted += (s as HabitStats).completedDays);
    // Assuming 10 XP per day 
    return calculateUserLevel(totalCompleted * 10); 
  }, [habitStats]);

  // --- Actions ---

  const getAIInsight = async () => {
    if (habits.length === 0) {
        showToast("Add habits first to get insights.", "warning");
        return;
    }
    setIsInsightLoading(true);
    try {
        const result = await generateInsight(habits, logs, habitStats);
        if (result) {
            setInsight(result);
            showToast("New coaching insight received!", "success");
        } else {
             showToast("Coach is offline (Check API Key).", "warning");
        }
    } catch (e) {
        showToast("Failed to generate insight.", "error");
    } finally {
        setIsInsightLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingHabitId(null);
    setName('');
    setStart(getTodayStr());
    const d = new Date();
    d.setDate(d.getDate() + 30);
    setEnd(d.toISOString().split('T')[0]);
    setEmoji('🔥');
    setColor(COLORS[4]);
    setIsModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabitId(habit.id);
    setName(habit.name);
    setStart(habit.startDate);
    setEnd(habit.endDate);
    setEmoji(habit.emoji);
    setColor(habit.color);
    setIsModalOpen(true);
  };

  const handleSaveHabit = async () => {
    if (!name || !start || !end) return;

    let updatedHabits = [...habits];

    if (editingHabitId) {
        const existingHabit = habits.find(h => h.id === editingHabitId);
        if (!existingHabit) return;

        if (end < existingHabit.endDate) {
            showToast("You can only extend the challenge duration.", "error");
            return;
        }

        updatedHabits = habits.map(h => {
            if (h.id === editingHabitId) {
                return { ...h, name, emoji, color, endDate: end };
            }
            return h;
        });
        showToast("✨ Category updated successfully.", "success");

    } else {
        const newHabit: Habit = {
            id: Date.now().toString(),
            name,
            emoji: emoji || '✨',
            startDate: start,
            endDate: end,
            color
        };
        updatedHabits = [...habits, newHabit];
        showToast("🎉 Congratulations! New category added successfully.", "success");
    }

    // Optimistic Update
    setHabits(updatedHabits);
    setIsModalOpen(false);

    try {
        await saveHabits(updatedHabits); 
    } catch (e) {
        console.error("Save failed", e);
        showToast("Saved locally. Cloud sync failed (Check Rules).", "warning");
        setShowDbErrorModal(true);
    }
  };

  const toggleCheck = async (habitId: string, date: string) => {
    const key = `${habitId}_${date}`;
    const now = Date.now();
    const isCurrentlyChecked = logs[habitId]?.[date];
    const today = getTodayStr();

    if (date < today) {
        showToast("Cannot change history.", "error");
        return;
    }

    let updatedTimestamps = { ...timestamps };

    if (isCurrentlyChecked) {
      const checkedTime = timestamps[key];
      if (checkedTime && (now - checkedTime > 10 * 60 * 1000)) {
        showToast("Task is locked! Cannot uncheck after 10 mins.", "error");
        return; 
      }
    } else {
      // Checking the box
      updatedTimestamps = { ...timestamps, [key]: now };
      setTimestamps(updatedTimestamps);
      // Fire confetti
      confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: [COLORS[0], COLORS[4], COLORS[7], '#ffffff']
      });
    }

    const updatedLogs = { ...logs };
    const habitLogs = updatedLogs[habitId] || {};
    updatedLogs[habitId] = { ...habitLogs, [date]: !habitLogs[date] };

    // Optimistic Update
    setLogs(updatedLogs);

    try {
        await Promise.all([
            saveLogs(updatedLogs),
            saveTimestamps(updatedTimestamps)
        ]);
    } catch (e) {
        console.error("Save failed", e);
        // Don't show error on every tick, just log it.
        // If persistent, the init check catches it.
    }
  };

  const promptDelete = (id: string) => {
    setHabitToDelete(id);
  };

  const confirmDelete = async () => {
    if (!habitToDelete) return;
    const id = habitToDelete;
    
    const updatedHabits = habits.filter(h => h.id !== id);
    setHabits(updatedHabits);

    const updatedLogs = { ...logs };
    delete updatedLogs[id];
    setLogs(updatedLogs);
    setHabitToDelete(null);
    showToast("🗑️ Category deleted successfully.", "success");

    try {
        await Promise.all([
            saveHabits(updatedHabits),
            saveLogs(updatedLogs)
        ]);
    } catch (e) {
        console.error("Delete sync failed", e);
        showToast("Deleted locally. Cloud sync failed.", "warning");
        setShowDbErrorModal(true);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0b1121] text-slate-100">
        <div className="flex flex-col items-center gap-4 animate-pulse">
           <div className="h-12 w-12 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div>
           <p className="text-sm font-medium text-slate-400">Syncing with Bexel Cloud...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col bg-[#0b1121] text-slate-100 overflow-hidden font-sans selection:bg-indigo-500/30">
      
      {toast && (
        <Toast 
            message={toast.msg} 
            type={toast.type} 
            onClose={() => setToast(null)} 
        />
      )}

      {/* --- Header --- */}
      <header className="shrink-0 border-b border-slate-800 bg-[#0f172a]/80 px-4 md:px-6 py-3 md:py-4 backdrop-blur-xl z-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 md:gap-6">
            <div>
                <h1 className="text-xl md:text-2xl font-black tracking-tight text-white cursor-pointer" onClick={() => setCurrentView('home')}>
                    BEX<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">EL</span>
                </h1>
                <p className="hidden md:block text-xs font-medium text-slate-400 tracking-wide uppercase">Elite Performance Tracker</p>
            </div>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center bg-slate-800/50 rounded-lg p-1 border border-slate-700/50">
                <button 
                    onClick={() => setCurrentView('home')}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all
                        ${currentView === 'home' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white'}
                    `}
                >
                    <Icon name="Home" size={14} /> Timeline
                </button>
                <button 
                    onClick={() => setCurrentView('tracker')}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all
                        ${currentView === 'tracker' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white'}
                    `}
                >
                    <Icon name="LayoutGrid" size={14} /> Tracker
                </button>
            </nav>
          </div>

          <div className="flex items-center gap-3">
             {/* User Rank Badge */}
             <div className="hidden sm:flex items-center gap-3 rounded-full border border-slate-700 bg-slate-800/50 px-3 py-1.5">
                <div className="flex items-center gap-2">
                    <Icon name="Trophy" size={14} className="text-amber-400" />
                    <span className="text-xs font-bold text-slate-200">{userProfile.level}</span>
                </div>
                <div className="h-3 w-[1px] bg-slate-700"></div>
                <div className="flex items-center gap-1">
                    <div className="h-1.5 w-12 rounded-full bg-slate-700 overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full" style={{ width: `${userProfile.levelProgress}%` }}></div>
                    </div>
                </div>
             </div>

             <button 
                onClick={() => setIsSettingsOpen(true)}
                className="p-2 md:p-2.5 rounded-full text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                title="Profile & Level"
             >
                 <Icon name="Settings" size={20} />
             </button>

             <button 
                onClick={openCreateModal}
                className="group flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-3 md:px-4 py-1.5 md:py-2 font-bold text-white shadow-lg shadow-indigo-500/20 transition-all hover:shadow-indigo-500/40 hover:scale-105 active:scale-95"
            >
                <Icon name="Plus" size={18} strokeWidth={3} /> 
                <span className="hidden md:inline">New</span>
            </button>
          </div>
        </div>
      </header>

      {/* --- Main Content --- */}
      <main className="flex-1 overflow-hidden relative">
        {currentView === 'home' && (
            <div className="h-full w-full overflow-x-auto overflow-y-hidden p-3 pb-24 md:p-6 md:pb-6 snap-x snap-mandatory animate-fade-in custom-scrollbar">
                <div className={`flex h-full gap-3 md:gap-6 items-center ${habits.length === 0 ? 'justify-center w-full' : 'justify-start px-2 md:px-8'}`}>
                    {habits.length === 0 && (
                        <div className="flex flex-col items-center justify-center text-slate-500">
                            <div className="rounded-full bg-slate-800/50 p-6 ring-1 ring-white/10 mb-4">
                                <Icon name="Zap" size={48} className="text-slate-600" />
                            </div>
                            <h2 className="text-xl font-medium text-white">No active challenges</h2>
                            <p className="mb-8 text-slate-400">Start your journey to discipline today.</p>
                        </div>
                    )}

                    {habits.map(habit => (
                        <HabitColumn 
                            key={habit.id} 
                            habit={habit} 
                            logs={logs[habit.id] || {}} 
                            timestamps={timestamps}
                            onToggle={toggleCheck}
                            onDelete={promptDelete}
                            onEdit={() => openEditModal(habit)}
                        />
                    ))}
                    {habits.length > 0 && <div className="w-4 shrink-0" />}
                </div>
            </div>
        )}

        {currentView === 'tracker' && (
             <div className="h-full w-full overflow-y-auto p-4 pb-24 md:p-6 md:pb-6 animate-fade-in custom-scrollbar">
                 <div className="max-w-7xl mx-auto">
                    <div className="flex items-center justify-between mb-6 md:mb-8">
                         <h2 className="text-2xl md:text-3xl font-bold text-white border-l-4 border-indigo-500 pl-4">Performance Dashboard</h2>
                         <div className="sm:hidden flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/50 px-3 py-1.5">
                            <Icon name="Trophy" size={14} className="text-amber-400" />
                            <span className="text-xs font-bold text-slate-200">{userProfile.level}</span>
                        </div>
                    </div>
                    
                    {habits.length === 0 ? (
                         <div className="text-center py-20 bg-slate-800/30 rounded-3xl border border-dashed border-slate-700">
                            <p className="text-slate-400">No habits tracked yet. Create one to see stats.</p>
                         </div>
                    ) : (
                        <>
                            {/* AI Coach Section */}
                            <div className="mb-6 md:mb-8 rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-900/20 to-slate-900 p-4 md:p-6 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-8 opacity-5">
                                    <Icon name="Zap" size={120} />
                                </div>
                                <div className="relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                         <h3 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
                                            <Icon name="Zap" className="text-amber-400" />
                                            AI Performance Coach
                                        </h3>
                                        <button 
                                            onClick={getAIInsight}
                                            disabled={isInsightLoading}
                                            className="px-3 py-2 md:px-4 md:py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs md:text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                        >
                                            {isInsightLoading ? (
                                                <>
                                                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                    Wait...
                                                </>
                                            ) : (
                                                <>
                                                    <Icon name="Refresh" size={16} />
                                                    Get Insight
                                                </>
                                            )}
                                        </button>
                                    </div>
                                    
                                    {insight ? (
                                        <div className={`p-4 rounded-2xl border ${
                                            insight.type === 'warning' ? 'bg-red-500/10 border-red-500/30 text-red-200' :
                                            insight.type === 'kudos' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' :
                                            'bg-indigo-500/10 border-indigo-500/30 text-indigo-200'
                                        } animate-fade-in`}>
                                            <p className="text-base md:text-lg font-medium leading-relaxed">"{insight.message}"</p>
                                        </div>
                                    ) : (
                                        <p className="text-sm md:text-base text-slate-400">Tap the button to let Gemini analyze your streaks, consistency, and discipline gaps.</p>
                                    )}
                                </div>
                            </div>

                            <Analytics habits={habits} stats={habitStats} />

                            {/* Performance Table Section */}
                            <div className="mb-10">
                                <h3 className="text-lg md:text-xl font-bold text-white mb-4 md:mb-6 flex items-center gap-2">
                                    <Icon name="LayoutGrid" className="text-slate-400" />
                                    Detailed Matrix
                                </h3>
                                <PerformanceTable habits={habits} stats={habitStats} />
                            </div>

                            <h3 className="text-lg md:text-xl font-bold text-white mb-4 md:mb-6 mt-10">Detailed Reports</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-10">
                                {habits.map(habit => {
                                    const range = getDateRange(habit.startDate, habit.endDate);
                                    const totalDays = range.length;
                                    const s = habitStats[habit.id] || { completedDays: 0, missedDays: 0, daysElapsed: 0, completionRate: 0, currentStreak: 0 };
                                    const daysRemaining = totalDays - s.daysElapsed;
                                    const score = Math.round(s.completionRate * 100);

                                    return (
                                        <div key={habit.id} className="group relative overflow-hidden rounded-3xl border border-slate-700 bg-[#151e32] p-4 md:p-6 transition-all hover:border-slate-500 hover:shadow-2xl">
                                            <div className="flex items-start justify-between mb-4 md:mb-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="flex h-10 w-10 md:h-14 md:w-14 items-center justify-center rounded-2xl bg-slate-800 text-2xl md:text-3xl shadow-inner border border-slate-700">
                                                        {habit.emoji}
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg md:text-xl font-bold text-white group-hover:text-indigo-400 transition-colors">{habit.name}</h3>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <span className="text-[10px] md:text-xs font-medium px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                                                                {habit.startDate}
                                                            </span>
                                                            <Icon name="ChevronRight" size={10} className="text-slate-600" />
                                                            <span className="text-[10px] md:text-xs font-medium px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                                                                {habit.endDate}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                <div className="flex gap-1">
                                                    <button 
                                                        onClick={() => openEditModal(habit)}
                                                        className="p-2 text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors"
                                                        title="Edit"
                                                    >
                                                        <Icon name="Edit" size={18} />
                                                    </button>
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            promptDelete(habit.id);
                                                        }}
                                                        className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                                        title="Delete"
                                                    >
                                                        <Icon name="Trash" size={18} />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3 md:gap-4 mb-4 md:mb-6">
                                                <div className="p-3 md:p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
                                                    <div className="text-slate-400 text-[10px] md:text-xs font-bold uppercase tracking-wider mb-1">Done</div>
                                                    <div className="text-xl md:text-2xl font-black text-emerald-400">{s.completedDays} <span className="text-xs md:text-sm font-medium text-slate-500">days</span></div>
                                                </div>
                                                <div className="p-3 md:p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
                                                    <div className="text-slate-400 text-[10px] md:text-xs font-bold uppercase tracking-wider mb-1">Missed</div>
                                                    <div className="text-xl md:text-2xl font-black text-red-400">{s.missedDays} <span className="text-xs md:text-sm font-medium text-slate-500">days</span></div>
                                                </div>
                                                <div className="p-3 md:p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
                                                    <div className="text-slate-400 text-[10px] md:text-xs font-bold uppercase tracking-wider mb-1">Remaining</div>
                                                    <div className="text-xl md:text-2xl font-black text-indigo-400">{Math.max(0, daysRemaining)} <span className="text-xs md:text-sm font-medium text-slate-500">days</span></div>
                                                </div>
                                                <div className="p-3 md:p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
                                                    <div className="text-slate-400 text-[10px] md:text-xs font-bold uppercase tracking-wider mb-1">Score</div>
                                                    <div className={`text-xl md:text-2xl font-black ${score >= 80 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                                                        {score}%
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                                <div 
                                                    className="h-full rounded-full" 
                                                    style={{ width: `${score}%`, backgroundColor: habit.color }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                 </div>
             </div>
        )}
      </main>

      {/* --- Mobile Bottom Nav (Professional Floating Bar) --- */}
      <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-2xl border border-slate-700/50 bg-[#1e293b]/90 p-1.5 shadow-2xl backdrop-blur-xl ring-1 ring-white/10">
            <button 
                onClick={() => setCurrentView('home')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-300
                    ${currentView === 'home' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}
                `}
            >
                <Icon name="Home" size={18} />
                <span className={`${currentView === 'home' ? 'block' : 'hidden'} animate-fade-in`}>Timeline</span>
            </button>
            <div className="h-5 w-[1px] bg-slate-700 mx-1"></div>
            <button 
                onClick={() => setCurrentView('tracker')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-300
                    ${currentView === 'tracker' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}
                `}
            >
                <Icon name="LayoutGrid" size={18} />
                <span className={`${currentView === 'tracker' ? 'block' : 'hidden'} animate-fade-in`}>Tracker</span>
            </button>
      </div>

      {/* --- Modals --- */}

      {/* DB Error Modal */}
      {showDbErrorModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in">
            <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-[#1e293b] shadow-2xl ring-1 ring-red-500/30 animate-modal-enter">
                <div className="bg-red-500/10 p-6 border-b border-red-500/20">
                    <div className="flex items-center gap-3 text-red-400">
                        <Icon name="Zap" size={32} />
                        <h2 className="text-xl font-bold text-white">Database Locked</h2>
                    </div>
                </div>
                <div className="p-6 space-y-4 text-slate-300 text-sm leading-relaxed">
                    <p>Your Firebase Realtime Database is currently in <strong>Locked Mode</strong>. The app cannot save your data to the cloud.</p>
                    
                    <p className="font-bold text-white">How to fix this (takes 30 seconds):</p>
                    <ol className="list-decimal pl-5 space-y-2 marker:text-indigo-400">
                        <li>Go to your <strong>Firebase Console</strong>.</li>
                        <li>Open <strong>Realtime Database</strong> &gt; <strong>Rules</strong> tab.</li>
                        <li>Change <code>false</code> to <code>true</code> as shown below:</li>
                    </ol>

                    <div className="rounded-xl bg-[#0f172a] p-4 border border-slate-700 font-mono text-xs text-emerald-400 overflow-x-auto">
                        <pre>{`{
  "rules": {
    ".read": true,
    ".write": true
  }
}`}</pre>
                    </div>

                    <div className="pt-4">
                        <button 
                            onClick={() => setShowDbErrorModal(false)}
                            className="w-full rounded-xl bg-indigo-600 py-3 font-bold text-white hover:bg-indigo-500 transition-colors"
                        >
                            I Updated the Rules, Try Again
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}
      
      {/* Settings/Profile Modal */}
      {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
            <div className="w-full max-w-md overflow-hidden rounded-3xl bg-[#1e293b] shadow-2xl ring-1 ring-white/10 animate-modal-enter">
                <div className="flex items-center justify-between border-b border-slate-700 bg-slate-800 p-4 md:p-5">
                    <h2 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
                        <Icon name="Settings" size={20} className="md:w-6 md:h-6 text-slate-400" />
                        Profile
                    </h2>
                    <button onClick={() => setIsSettingsOpen(false)} className="rounded-full p-1 text-slate-400 hover:text-white">
                        <Icon name="Close" size={20} className="md:w-6 md:h-6" />
                    </button>
                </div>
                
                <div className="p-4 md:p-6 space-y-4 md:space-y-6">
                    {/* User Profile / Gamification Status */}
                    <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-4 md:p-6 border border-slate-700 shadow-lg">
                        <div className="flex items-center gap-3 md:gap-4 mb-3 md:mb-4">
                             <div className="flex h-12 w-12 md:h-16 md:w-16 items-center justify-center rounded-full bg-slate-700/50 border-2 border-amber-400/50 text-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.2)]">
                                <Icon name="Trophy" size={24} className="md:w-8 md:h-8" />
                             </div>
                             <div>
                                 <h4 className="text-xl md:text-2xl font-black text-white">{userProfile.level}</h4>
                                 <p className="text-xs md:text-sm font-medium text-slate-400">Current Rank</p>
                             </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
                                <span>Progress</span>
                                <span>{userProfile.levelProgress}%</span>
                            </div>
                            <div className="h-3 w-full rounded-full bg-slate-900 overflow-hidden shadow-inner">
                                <div 
                                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-1000" 
                                    style={{ width: `${userProfile.levelProgress}%` }}
                                ></div>
                            </div>
                            <p className="text-[10px] md:text-xs text-slate-400 text-center pt-2">
                                <span className="text-white font-bold">{userProfile.xp}</span> XP earned. 
                                Next rank in <span className="text-white font-bold">{userProfile.nextLevelXp - userProfile.xp}</span> XP.
                            </p>
                        </div>
                    </div>

                    <div className="pt-3 md:pt-4 border-t border-slate-700 text-center">
                        <p className="text-[10px] md:text-xs text-slate-500">Bexel v2.1 • Cloud Synced</p>
                    </div>
                </div>
            </div>
          </div>
      )}

      {/* Delete Confirmation Modal */}
      {habitToDelete && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
            <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-[#1e293b] shadow-2xl ring-1 ring-white/10 animate-modal-enter">
                <div className="p-6 md:p-8 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 md:h-16 md:w-16 items-center justify-center rounded-full bg-red-500/10 text-red-500">
                        <Icon name="Trash" size={24} className="md:w-8 md:h-8" />
                    </div>
                    <h3 className="mb-2 text-lg md:text-xl font-bold text-white">Are you sure?</h3>
                    <p className="text-xs md:text-base text-slate-400">
                        Do you really want to delete this category? It will be removed from your cloud account forever.
                    </p>
                    <div className="mt-6 md:mt-8 flex gap-3">
                        <button onClick={() => setHabitToDelete(null)} className="flex-1 rounded-xl bg-slate-800 py-2.5 md:py-3 text-sm md:text-base font-medium text-slate-300 hover:bg-slate-700">Cancel</button>
                        <button onClick={confirmDelete} className="flex-1 rounded-xl bg-red-600 py-2.5 md:py-3 text-sm md:text-base font-bold text-white hover:bg-red-500">Delete</button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-[#1e293b] shadow-2xl ring-1 ring-white/10 animate-modal-enter">
            <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-4 md:p-6 border-b border-slate-700">
                <h2 className="text-lg md:text-xl font-bold text-white text-center">
                    {editingHabitId ? 'Edit Category' : 'New Challenge'}
                </h2>
            </div>
            
            <div className="p-4 md:p-6 space-y-4 md:space-y-5">
              <div className="flex gap-4">
                <div className="flex-1">
                    <label className="mb-1.5 md:mb-2 block text-[10px] md:text-xs font-bold uppercase tracking-wider text-slate-400">Category Name</label>
                    <input 
                    autoFocus={!editingHabitId}
                    className="w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-2.5 md:px-4 md:py-3 text-sm md:text-base text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. Gym"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    />
                </div>
                <div>
                     <label className="mb-1.5 md:mb-2 block text-[10px] md:text-xs font-bold uppercase tracking-wider text-slate-400">Emoji</label>
                     <div className="relative">
                        <input 
                            type="text" 
                            className="h-[42px] w-[50px] md:h-[50px] md:w-[60px] cursor-pointer rounded-xl border border-slate-600 bg-slate-800 text-center text-xl md:text-2xl focus:border-indigo-500 focus:outline-none"
                            value={emoji}
                            onChange={(e) => {
                                const val = e.target.value;
                                setEmoji(val ? [...val].pop() || '' : '');
                            }}
                            placeholder="😀"
                        />
                     </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 md:gap-4">
                <div>
                   <label className="mb-1.5 md:mb-2 block text-[10px] md:text-xs font-bold uppercase tracking-wider text-slate-400">Start Date</label>
                   <input 
                        type="date" 
                        value={start} 
                        onChange={e => setStart(e.target.value)} 
                        disabled={!!editingHabitId} 
                        className={`w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-2.5 md:py-3 text-sm md:text-base text-white focus:border-indigo-500 focus:outline-none ${editingHabitId ? 'opacity-50 cursor-not-allowed' : ''}`} 
                    />
                </div>
                <div>
                   <label className="mb-1.5 md:mb-2 block text-[10px] md:text-xs font-bold uppercase tracking-wider text-slate-400">End Date</label>
                   <input type="date" value={end} onChange={e => setEnd(e.target.value)} className="w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-2.5 md:py-3 text-sm md:text-base text-white focus:border-indigo-500 focus:outline-none" />
                </div>
              </div>
              
              <div>
                 <label className="mb-2 md:mb-3 block text-[10px] md:text-xs font-bold uppercase tracking-wider text-slate-400">Theme Color</label>
                 <div className="grid grid-cols-7 gap-2 md:gap-3">
                    {COLORS.map(c => (
                        <button 
                            key={c} 
                            onClick={() => setColor(c)} 
                            className={`h-7 w-7 md:h-8 md:w-8 rounded-full transition-transform hover:scale-110 ${color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-800 scale-110' : 'opacity-40 hover:opacity-100'}`} 
                            style={{ backgroundColor: c }}
                        />
                    ))}
                 </div>
              </div>

              <div className="mt-6 md:mt-8 grid grid-cols-2 gap-3">
                <button onClick={() => setIsModalOpen(false)} className="rounded-xl bg-slate-800 py-2.5 md:py-3 text-sm md:text-base font-medium text-slate-300 hover:bg-slate-700">Cancel</button>
                <button onClick={handleSaveHabit} className="rounded-xl bg-indigo-600 py-2.5 md:py-3 text-sm md:text-base font-bold text-white hover:bg-indigo-500">
                    {editingHabitId ? 'Save Changes' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;