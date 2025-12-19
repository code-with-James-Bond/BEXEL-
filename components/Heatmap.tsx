import React, { useMemo } from 'react';
import { DailyLog, Habit } from '../types';
import { getPastDateStr } from '../services/storageService';

interface HeatmapProps {
  logs: DailyLog;
  habits: Habit[];
}

export const Heatmap: React.FC<HeatmapProps> = ({ logs, habits }) => {
  // Generate last 119 days (approx 4 months) for display grid
  const days = useMemo(() => {
    return Array.from({ length: 90 }, (_, i) => getPastDateStr(89 - i));
  }, []);

  const getIntensity = (date: string) => {
    if (!logs[date]) return 0;
    const completedCount = Object.values(logs[date]).filter(Boolean).length;
    if (habits.length === 0) return 0;
    return completedCount / habits.length;
  };

  const getColor = (intensity: number) => {
    if (intensity === 0) return 'bg-slate-800';
    if (intensity < 0.3) return 'bg-emerald-900';
    if (intensity < 0.6) return 'bg-emerald-700';
    if (intensity < 0.9) return 'bg-emerald-500';
    return 'bg-emerald-400';
  };

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="min-w-[600px]">
        <h3 className="mb-4 text-sm font-medium text-slate-400">Consistency Map (Last 90 Days)</h3>
        <div className="flex flex-wrap gap-1">
          {days.map((date) => {
            const intensity = getIntensity(date);
            return (
              <div
                key={date}
                className={`h-4 w-4 rounded-sm transition-all hover:scale-125 hover:ring-2 hover:ring-white/20 ${getColor(intensity)}`}
                title={`${date}: ${Math.round(intensity * 100)}%`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
