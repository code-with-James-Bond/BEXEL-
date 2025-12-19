import { Habit } from './types';

// Expanded Professional Palette
export const COLORS = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#f59e0b', // Amber
  '#84cc16', // Lime
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#0ea5e9', // Sky
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#d946ef', // Fuchsia
  '#ec4899', // Pink
  '#64748b', // Slate
];

export const ICONS = [
  'Zap', 'Book', 'Dumbbell', 'Droplet', 'Moon', 'Sun', 'Briefcase', 'Coffee', 'Music', 'Smile', 'Target', 'Calendar'
];

const getToday = () => new Date().toISOString().split('T')[0];
const getNextMonth = () => {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().split('T')[0];
};

export const DEFAULT_HABITS: Habit[] = [];