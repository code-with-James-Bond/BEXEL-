import React from 'react';
import { Habit, HabitStats } from '../types';
import { Icon } from './Icons';

interface HabitCardProps {
  habit: Habit;
  completed: boolean;
  stats: HabitStats;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onClick: (id: string) => void;
}

export const HabitCard: React.FC<HabitCardProps> = ({ habit, completed, stats, onToggle, onDelete, onClick }) => {
  return (
    <div 
      className="relative overflow-hidden rounded-xl border border-slate-700 bg-surface p-4 transition-all hover:border-slate-600 hover:shadow-lg group cursor-pointer"
      onClick={() => onClick(habit.id)}
    >
      {/* Background progress bar hint */}
      <div 
        className="absolute bottom-0 left-0 h-1 bg-current opacity-30 transition-all duration-1000"
        style={{ width: `${stats.completionRate * 100}%`, color: habit.color }}
      />

      <div className="flex items-start justify-between gap-3">
        {/* Icon and Main Info */}
        <div className="flex items-start gap-4">
          <div 
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors ${completed ? 'text-white' : 'bg-slate-800 text-slate-400'}`}
            style={{ backgroundColor: completed ? habit.color : undefined }}
          >
            <Icon name={habit.icon || 'Zap'} size={24} />
          </div>
          <div>
            <h3 className="font-bold text-white group-hover:text-indigo-300 transition-colors">{habit.name}</h3>
            
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Icon name="Target" size={12} />
                {habit.target || 'Daily Goal'}
              </span>
              <span className="flex items-center gap-1">
                <Icon name="Clock" size={12} />
                {habit.reminder || 'Anytime'}
              </span>
            </div>

            <div className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-500">
               <span className={`flex items-center gap-1 ${stats.currentStreak > 0 ? "text-amber-400" : ""}`}>
                <Icon name="Zap" size={12} />
                {stats.currentStreak} streak
              </span>
              <span>•</span>
              <span>{stats.completedDays}/{stats.daysElapsed} days</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); onToggle(habit.id); }}
            className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
              completed 
                ? 'border-transparent text-white shadow-md scale-105' 
                : 'border-slate-600 text-transparent hover:border-slate-500 hover:bg-slate-800'
            }`}
            style={{ backgroundColor: completed ? habit.color : 'transparent' }}
            title={completed ? "Completed" : "Mark as Done"}
          >
             <Icon name="Check" size={20} />
          </button>
          
           <button
              onClick={(e) => { e.stopPropagation(); onDelete(habit.id); }}
              className="text-slate-600 opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100 p-1"
              title="Delete habit"
            >
              <Icon name="Trash" size={14} />
            </button>
        </div>
      </div>
    </div>
  );
};