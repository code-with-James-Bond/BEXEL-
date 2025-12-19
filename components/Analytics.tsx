import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie,
  Legend
} from 'recharts';
import { Habit, HabitStats } from '../types';
import { Icon } from './Icons';

interface AnalyticsProps {
  habits: Habit[];
  stats: Record<string, HabitStats>;
}

export const Analytics: React.FC<AnalyticsProps> = ({ habits, stats }) => {
  
  // 1. Prepare Data for "Focus Distribution" (Pie Chart)
  // Answers: "Kis par jyada time de rahe hain"
  const distributionData = habits
    .map(h => ({
      name: h.name,
      value: stats[h.id]?.completedDays || 0,
      color: h.color
    }))
    .filter(d => d.value > 0); // Only show habits with at least 1 day done

  // 2. Prepare Data for "Consistency Ranking" (Bar Chart)
  // Answers: "Kis par consisteny achi hai vs buri hai"
  const rankingData = habits
    .map(h => ({
      name: h.name,
      score: Math.round((stats[h.id]?.completionRate || 0) * 100),
      color: h.color
    }))
    .sort((a, b) => b.score - a.score);

  // 3. Calculate Insights
  const sortedByCompleted = [...habits].sort((a, b) => (stats[b.id]?.completedDays || 0) - (stats[a.id]?.completedDays || 0));
  const topFocus = sortedByCompleted[0];
  
  const sortedByRate = [...habits].sort((a, b) => (stats[a.id]?.completionRate || 0) - (stats[b.id]?.completionRate || 0));
  // Filter out 0% habits if there are others, to find the "struggling" one that has at least been attempted or is just neglected
  const struggling = sortedByRate.find(h => (stats[h.id]?.daysElapsed || 0) > 3) || sortedByRate[0];

  const totalCompleted = habits.reduce((acc, h) => acc + (stats[h.id]?.completedDays || 0), 0);
  const totalElapsed = habits.reduce((acc, h) => acc + (stats[h.id]?.daysElapsed || 0), 0);
  const globalRate = totalElapsed > 0 ? Math.round((totalCompleted / totalElapsed) * 100) : 0;

  if (habits.length === 0) return null;

  return (
    <div className="space-y-6 mb-8">
      
      {/* Insight Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Top Focus */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-700 bg-[#151e32] p-4 md:p-5 shadow-lg">
          <div className="absolute right-0 top-0 p-4 opacity-10">
            <div className="scale-75 md:scale-100 origin-top-right">
                <Icon name="Target" size={80} className="text-emerald-400" />
            </div>
          </div>
          <div className="relative z-10">
             <p className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-slate-400">Top Focus (Most Time)</p>
             {topFocus && stats[topFocus.id]?.completedDays > 0 ? (
               <div className="mt-2">
                 <h3 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
                   <span className="text-xl md:text-2xl">{topFocus.emoji}</span> {topFocus.name}
                 </h3>
                 <p className="text-xs md:text-sm text-emerald-400 mt-1 font-medium">
                   {stats[topFocus.id].completedDays} days completed
                 </p>
               </div>
             ) : (
               <p className="mt-2 text-sm text-slate-500">No data yet</p>
             )}
          </div>
        </div>

        {/* Card 2: Needs Attention */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-700 bg-[#151e32] p-4 md:p-5 shadow-lg">
           <div className="absolute right-0 top-0 p-4 opacity-10">
            <div className="scale-75 md:scale-100 origin-top-right">
                <Icon name="Zap" size={80} className="text-red-400" />
            </div>
          </div>
           <div className="relative z-10">
             <p className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-slate-400">Needs Attention</p>
             {struggling && stats[struggling.id]?.daysElapsed > 0 ? (
               <div className="mt-2">
                 <h3 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
                   <span className="text-xl md:text-2xl">{struggling.emoji}</span> {struggling.name}
                 </h3>
                 <p className="text-xs md:text-sm text-red-400 mt-1 font-medium">
                   {Math.round((stats[struggling.id].completionRate || 0) * 100)}% consistency
                 </p>
               </div>
             ) : (
               <p className="mt-2 text-sm text-slate-500">Start tracking to see gaps</p>
             )}
          </div>
        </div>

        {/* Card 3: Overall Discipline */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-700 bg-[#151e32] p-4 md:p-5 shadow-lg">
           <div className="absolute right-0 top-0 p-4 opacity-10">
            <div className="scale-75 md:scale-100 origin-top-right">
                <Icon name="BarChart" size={80} className="text-indigo-400" />
            </div>
          </div>
          <div className="relative z-10">
             <p className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-slate-400">Overall Discipline</p>
             <div className="mt-2">
                 <h3 className="text-2xl md:text-3xl font-black text-white">
                   {globalRate}%
                 </h3>
                 <p className="text-xs md:text-sm text-slate-400 mt-1">Total Success Rate</p>
             </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        
        {/* Distribution Chart */}
        <div className="rounded-3xl border border-slate-700 bg-[#151e32] p-4 md:p-6 shadow-xl">
          <h3 className="mb-4 md:mb-6 font-bold text-white flex items-center gap-2 text-sm md:text-base">
            <Icon name="Clock" size={20} className="text-indigo-400" />
            Effort Distribution
            <span className="ml-auto text-[10px] md:text-xs font-normal text-slate-400">Where your time goes</span>
          </h3>
          <div className="h-[200px] md:h-[250px] w-full flex items-center justify-center">
            {distributionData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    >
                    {distributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                    ))}
                    </Pie>
                    <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f8fafc', borderRadius: '12px' }}
                        itemStyle={{ color: '#fff' }}
                        formatter={(value: number) => [`${value} Days`, 'Completed']}
                    />
                    <Legend 
                        verticalAlign="bottom" 
                        height={36}
                        iconType="circle"
                        formatter={(value) => <span className="text-slate-300 text-[10px] md:text-xs font-medium ml-1">{value}</span>}
                    />
                </PieChart>
                </ResponsiveContainer>
            ) : (
                <div className="text-center text-slate-500 text-sm">
                    No data available. Complete some habits!
                </div>
            )}
          </div>
        </div>

        {/* Consistency Chart */}
        <div className="rounded-3xl border border-slate-700 bg-[#151e32] p-4 md:p-6 shadow-xl">
          <h3 className="mb-4 md:mb-6 font-bold text-white flex items-center gap-2 text-sm md:text-base">
             <Icon name="BarChart" size={20} className="text-emerald-400" />
             Consistency Ranking
             <span className="ml-auto text-[10px] md:text-xs font-normal text-slate-400">Success Rate %</span>
          </h3>
          <div className="h-[200px] md:h-[250px] w-full">
             {rankingData.length > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={rankingData} layout="vertical" margin={{ left: 0, right: 30 }}>
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis 
                        dataKey="name" 
                        type="category" 
                        width={80} 
                        tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }} 
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip 
                    cursor={{ fill: '#334155', opacity: 0.4 }}
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f8fafc', borderRadius: '12px' }}
                    formatter={(value: number) => [`${value}%`, 'Consistency']}
                    />
                    <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={20}>
                    {rankingData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                    </Bar>
                 </BarChart>
                 </ResponsiveContainer>
             ) : (
                <div className="flex h-full items-center justify-center text-center text-slate-500 text-sm">
                    No data available.
                </div>
             )}
          </div>
        </div>

      </div>
    </div>
  );
};