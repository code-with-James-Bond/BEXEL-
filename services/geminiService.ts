import { GoogleGenAI } from "@google/genai";
import { Habit, DailyLog, HabitStats, AIInsight } from "../types";

const SYSTEM_INSTRUCTION = `You are a disciplined, high-performance habit coach. 
Review the user's habit performance data. 
If checking on a Sunday, provide a "Weekly Review" summarizing missed days and suggesting a target for next week.
Otherwise, provide a sharp, specific insight to improve discipline.
Focus on: Gap detection (missed days), maintaining streaks, and discipline.
Output JSON: { "message": "...", "type": "motivation" | "warning" | "kudos" }`;

export const generateInsight = async (
  habits: Habit[],
  logs: DailyLog,
  stats: Record<string, HabitStats>
): Promise<AIInsight | null> => {
  try {
    // Safe access to API Key to prevent "process is not defined" errors in browser
    let apiKey: string | undefined;
    try {
      // @ts-ignore
      if (typeof process !== 'undefined' && process.env) {
        apiKey = process.env.API_KEY;
      }
    } catch (e) {
      console.warn("Environment variable access failed.");
    }

    if (!apiKey) {
      console.warn("API Key is missing. Please add API_KEY to your environment variables.");
      return null;
    }

    const ai = new GoogleGenAI({ apiKey });
    
    const summary = habits.map(h => {
      const s = stats[h.id];
      return `- ${h.name}: Score ${Math.round(s.completionRate * 100)}%, Streak ${s.currentStreak}, Missed ${s.missedDays} days.`;
    }).join('\n');

    const prompt = `Analyze this performance data:\n${summary}\n\nGive me a concise, actionable insight or a weekly review summary if performance is mixed.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
      },
    });

    let text = response.text;
    if (!text) return null;
    
    // Robust JSON cleaning: handles ```json, ```JSON, or just code blocks
    text = text.replace(/^```(json|JSON)?/g, '').replace(/```$/g, '').trim();
    
    return JSON.parse(text) as AIInsight;
  } catch (error) {
    console.error("GenAI Error:", error);
    return {
      message: "Discipline determines your destiny. Close the gaps in your routine today.",
      type: "motivation"
    };
  }
};