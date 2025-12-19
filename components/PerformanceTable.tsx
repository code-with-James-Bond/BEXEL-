import React from 'react';
import { Habit, HabitStats } from '../types';

interface PerformanceTableProps {
  habits: Habit[];
  stats: Record<string, HabitStats>;
}

export const PerformanceTable: React.FC<PerformanceTableProps> = ({ habits, stats }) => {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-700 bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs md:text-sm text-slate-400">
          <thead className="bg-slate-900/50 text-[10px] md:text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-3 md:px-6 md:py-4 font-medium">Category</th>
              <th className="px-3 py-3 md:px-6 md:py-4 font-medium text-center">Progress</th>
              <th className="px-3 py-3 md:px-6 md:py-4 font-medium text-center">Score</th>
              <th className="px-3 py-3 md:px-6 md:py-4 font-medium text-center whitespace-nowrap">Streak</th>
              <th className="px-3 py-3 md:px-6 md:py-4 font-medium text-right whitespace-nowrap">Missed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {habits.map((habit) => {
              const stat = stats[habit.id] || { completionRate: 0, currentStreak: 0, missedDays: 0, completedDays: 0, daysElapsed: 0 };
              const score = Math.round(stat.completionRate * 100);
              const isLow = score < 50;
              const isHigh = score > 80;
              
              return (
                <tr key={habit.id} className="hover:bg-slate-700/20 transition-colors">
                  <td className="px-3 py-3 md:px-6 md:py-4">
                    <div className="flex items-center gap-2 md:gap-3">
                      <div className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: habit.color }} />
                      <span className="font-medium text-slate-200 truncate max-w-[80px] md:max-w-none">{habit.name}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 md:px-6 md:py-4">
                     <div className="flex items-center gap-2 justify-center">
                        <div className="h-1.5 w-full min-w-[50px] md:min-w-[60px] max-w-[100px] rounded-full bg-slate-700">
                            <div 
                                className="h-1.5 rounded-full transition-all" 
                                style={{ width: `${score}%`, backgroundColor: habit.color }}
                            />
                        </div>
                     </div>
                  </td>
                  <td className="px-3 py-3 md:px-6 md:py-4 text-center">
                    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 md:px-2 md:py-1 text-[10px] md:text-xs font-medium ring-1 ring-inset ${
                        isHigh ? 'bg-emerald-400/10 text-emerald-400 ring-emerald-400/20' : 
                        isLow ? 'bg-red-400/10 text-red-400 ring-red-400/20' : 
                        'bg-indigo-400/10 text-indigo-400 ring-indigo-400/20'
                    }`}>
                        {score}%
                    </span>
                  </td>
                  <td className="px-3 py-3 md:px-6 md:py-4 text-center font-medium text-white">
                    {stat.currentStreak} <span className="text-slate-600 text-[10px] md:text-xs font-normal">d</span>
                  </td>
                  <td className="px-3 py-3 md:px-6 md:py-4 text-right font-medium text-red-400/80">
                    {stat.missedDays}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};