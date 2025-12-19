import React, { useMemo, useEffect, useRef } from 'react';
import { Habit, DailyLog } from '../types';
import { getDateRange, getTodayStr } from '../services/storageService';
import { Icon } from './Icons';

interface TimelineProps {
  habit: Habit;
  logs: DailyLog;
  onToggleDate: (date: string) => void;
  onClose: () => void;
}

export const Timeline: React.FC<TimelineProps> = ({ habit, logs, onToggleDate, onClose }) => {
  const dates = useMemo(() => getDateRange(habit.startDate, habit.endDate), [habit]);
  const today = getTodayStr();
  const todayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll to today
    if (todayRef.current) {
      todayRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="flex h-full w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl ring-1 ring-white/10">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700 bg-slate-900/50 p-4">
          <div className="flex items-center gap-3">
             <div 
                className="flex h-10 w-10 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: habit.color }}
              >
                <Icon name={habit.icon || 'Zap'} size={20} />
              </div>
              <div>
                <h2 className="font-bold text-white">{habit.name}</h2>
                <div className="text-xs text-slate-400">
                    {habit.startDate} — {habit.endDate}
                </div>
              </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white">
            <Icon name="Close" size={24} />
          </button>
        </div>

        {/* Timeline Content */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
            <div className="relative border-l-2 border-slate-700 ml-4 space-y-6 pl-8">
                {dates.map((date, index) => {
                    const isDone = logs[date]?.[habit.id];
                    const isToday = date === today;
                    const isFuture = date > today;
                    const isMissed = !isDone && !isFuture && date < today;
                    
                    return (
                        <div 
                            key={date} 
                            ref={isToday ? todayRef : null}
                            className="relative flex items-center justify-between"
                        >
                            {/* Timeline Dot */}
                            <div 
                                className={`absolute -left-[41px] flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                                    isDone ? 'border-transparent text-white' : 
                                    isMissed ? 'border-red-500/50 bg-red-500/10' :
                                    isToday ? 'border-indigo-500 bg-indigo-500/20' :
                                    'border-slate-700 bg-slate-900'
                                }`}
                                style={{ backgroundColor: isDone ? habit.color : undefined }}
                            >
                                {isDone && <Icon name="Check" size={12} />}
                            </div>

                            {/* Content */}
                            <div className={`flex-1 rounded-lg border p-3 transition-all ${
                                isToday 
                                    ? 'border-indigo-500/50 bg-indigo-500/5 shadow-md shadow-indigo-500/10' 
                                    : 'border-slate-700/50 bg-slate-800/30'
                            }`}>
                                <div className="flex items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className={`text-sm font-medium ${isToday ? 'text-indigo-300' : 'text-slate-300'}`}>
                                            {new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                        </span>
                                        {isToday && <span className="text-[10px] uppercase tracking-wider text-indigo-400 font-bold">Today</span>}
                                    </div>

                                    {!isFuture && (
                                        <button
                                            onClick={() => onToggleDate(date)}
                                            className={`flex h-8 w-8 items-center justify-center rounded-md border transition-all ${
                                                isDone 
                                                    ? 'border-transparent text-white' 
                                                    : 'border-slate-600 hover:border-slate-400'
                                            }`}
                                            style={{ backgroundColor: isDone ? habit.color : 'transparent' }}
                                        >
                                            {isDone && <Icon name="Check" size={16} />}
                                        </button>
                                    )}
                                    {isFuture && (
                                        <span className="text-xs text-slate-600 italic">Upcoming</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>

        <div className="border-t border-slate-700 bg-slate-900/50 p-4 text-center text-xs text-slate-500">
            Target: {habit.target || 'Daily Goal'} • Time: {habit.reminder || 'Anytime'}
        </div>

      </div>
    </div>
  );
};