export const localDateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export function localDateTime(dateKey: string, time: string, dayOffset = 0): Date { const [y,m,d] = dateKey.split('-').map(Number); const [h,min] = time.split(':').map(Number); return new Date(y, m-1, d+dayOffset, h, min, 0, 0); }
export const minutesBetween = (a: string | Date, b: string | Date) => Math.max(0, Math.round((new Date(b).getTime()-new Date(a).getTime())/60000));
export const formatDuration = (mins: number) => { const sign = mins < 0 ? '−' : ''; const n = Math.abs(Math.round(mins)); return `${sign}${Math.floor(n/60)}h${String(n%60).padStart(2,'0')}`; };
export const formatClock = (iso?: string) => iso ? new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit'}).format(new Date(iso)) : '—';
export const dateLabel = (key: string) => new Intl.DateTimeFormat('fr-FR',{day:'2-digit',month:'short',year:'numeric'}).format(new Date(`${key}T12:00:00`));
export function toIsoForDay(dateKey: string, time: string, after?: string): string { let d = localDateTime(dateKey,time); if (after && d.getTime() <= new Date(after).getTime()) d = localDateTime(dateKey,time,1); return d.toISOString(); }
