import { Habit, DailyLog } from '../types';

const DB_URL = 'https://bexel-3c805-default-rtdb.firebaseio.com';

// Utility to ensure each user has a unique space in the DB
const getUserId = (): string => {
  let uid = localStorage.getItem('bexel_uid');
  if (!uid) {
    uid = 'user_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('bexel_uid', uid);
  }
  return uid;
};

interface AppData {
  habits: Habit[];
  logs: DailyLog;
  timestamps: Record<string, number>;
}

// --- Async Data Fetching ---

export const fetchAllData = async (): Promise<AppData> => {
  const uid = getUserId();
  try {
    const response = await fetch(`${DB_URL}/users/${uid}.json`);
    
    if (!response.ok) {
        if (response.status === 404) {
            // Database not found or endpoint empty - return valid empty state
            return { habits: [], logs: {}, timestamps: {} };
        }
        if (response.status === 401) {
            console.error("Firebase Permission Error: Check your Database Rules.");
            throw new Error("Permission denied: Database is locked.");
        }
        throw new Error(`Firebase error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    return {
      habits: data?.habits || [],
      logs: data?.logs || {},
      timestamps: data?.timestamps || {}
    };
  } catch (error) {
    console.error("Firebase Fetch Error:", error);
    throw error; // Propagate to App for Toast handling
  }
};

// --- Async Data Saving ---

export const saveHabits = async (habits: Habit[]) => {
  const uid = getUserId();
  try {
    const response = await fetch(`${DB_URL}/users/${uid}/habits.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(habits),
    });
    if (!response.ok) throw new Error(`Save failed: ${response.statusText}`);
  } catch (error) {
    console.error("Firebase Save Error (Habits):", error);
  }
};

export const saveLogs = async (logs: DailyLog) => {
  const uid = getUserId();
  try {
    await fetch(`${DB_URL}/users/${uid}/logs.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logs),
    });
  } catch (error) {
    console.error("Firebase Save Error (Logs):", error);
  }
};

export const saveTimestamps = async (timestamps: Record<string, number>) => {
  const uid = getUserId();
  try {
    await fetch(`${DB_URL}/users/${uid}/timestamps.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(timestamps),
    });
  } catch (error) {
    console.error("Firebase Save Error (Timestamps):", error);
  }
};

// --- Utilities (Synchronous) ---

export const getTodayStr = (): string => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

export const getPastDateStr = (daysAgo: number): string => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

export const getDateRange = (start: string, end: string): string[] => {
  const dates = [];
  let current = new Date(start);
  const stop = new Date(end);
  
  while (current <= stop) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return dates;
};