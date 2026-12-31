import type { AppSettings, DayRecord, DayTotals, Pause } from '../types';
import { localDateKey, localDateTime, minutesBetween } from './time';

function mergeIntervals(intervals: Array<[number, number]>): Array<[number, number]> {
  const sorted = intervals.filter(([a,b]) => b > a).sort((a,b)=>a[0]-b[0]);
  const merged: Array<[number,number]> = [];
  for (const item of sorted) { const last = merged[merged.length-1]; if (last && item[0] <= last[1]) last[1] = Math.max(last[1],item[1]); else merged.push([...item]); }
  return merged;
}

export function calculateDay(record: DayRecord | undefined, settings: AppSettings, now = new Date()): DayTotals {
  if (!record?.arrivalAt) return { presence:0, manualBreaks:0, lunchBreak:0, totalBreaks:0, worked:0, difference:0, remaining:settings.dailyGoalMinutes, status:'not-started' };
  const start = new Date(record.arrivalAt).getTime();
  const end = record.departureAt ? new Date(record.departureAt).getTime() : now.getTime();
  const safeEnd = Math.max(start,end);
  const presence = Math.round((safeEnd-start)/60000);
  const intervals: Array<[number,number]> = [];
  let openPause = false;
  for (const p of record.pauses) {
    const ps = new Date(p.startAt).getTime(); const pe = p.endAt ? new Date(p.endAt).getTime() : now.getTime();
    if (!p.endAt) openPause = true;
    const a = Math.max(start,ps), b = Math.min(safeEnd,Math.max(ps,pe));
    if (b>a) intervals.push([a,b]);
  }
  let lunchStartMs = 0, lunchEndMs = 0;
  if (settings.lunchEnabled) {
    const lunchStart = localDateTime(record.date,settings.lunchStart);
    const lunchEnd = localDateTime(record.date,settings.lunchEnd, settings.lunchEnd <= settings.lunchStart ? 1 : 0);
    lunchStartMs = lunchStart.getTime(); lunchEndMs = lunchEnd.getTime();
    const a = Math.max(start,lunchStartMs), b = Math.min(safeEnd,lunchEndMs);
    if (b>a) intervals.push([a,b]);
  }
  const totalBreaks = mergeIntervals(intervals).reduce((sum,[a,b])=>sum+Math.round((b-a)/60000),0);
  const manualIntervals = record.pauses.map(p=>{const ps=new Date(p.startAt).getTime(), pe=p.endAt?new Date(p.endAt).getTime():now.getTime(); return [Math.max(start,ps),Math.min(safeEnd,Math.max(ps,pe))] as [number,number];});
  const manualBreaks = mergeIntervals(manualIntervals).reduce((sum,[a,b])=>sum+Math.round((b-a)/60000),0);
  const lunchBreak = Math.max(0,totalBreaks-manualBreaks);
  const worked = Math.max(0,presence-totalBreaks);
  return { presence, manualBreaks, lunchBreak, totalBreaks, worked, difference:worked-settings.dailyGoalMinutes, remaining:Math.max(0,settings.dailyGoalMinutes-worked), status:record.departureAt?'done':openPause?'break':'working', arrival:record.arrivalAt, departure:record.departureAt };
}

export function monthlyDifference(records: DayRecord[], settings: AppSettings, year: number, monthIndex: number, now = new Date()): number {
  const prefix = `${year}-${String(monthIndex+1).padStart(2,'0')}-`;
  const unique = new Map<string,DayRecord>();
  for (const r of records.filter(r=>r.date.startsWith(prefix) && r.date<=localDateKey(now) && !r.deletedAt && r.arrivalAt && new Date(r.arrivalAt)<=now)) { const old=unique.get(r.date); if(!old || r.updatedAt>old.updatedAt) unique.set(r.date,r); }
  return [...unique.values()].reduce((sum,r)=>sum-calculateDay(r,settings,now).difference,0);
}
export function dayKeyForTimestamp(iso: string) { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export function makePause(startAt: string, endAt?: string): Pause { return { id: crypto.randomUUID(), startAt, endAt }; }
export function durationBetween(a: string,b: string) { return minutesBetween(a,b); }
