export type Pause = { id: string; startAt: string; endAt?: string; note?: string };
export type DayRecord = { id: string; userId?: string; date: string; arrivalAt?: string; departureAt?: string; pauses: Pause[]; comment?: string; updatedAt: string; deletedAt?: string; version: number };
export type AppSettings = { dailyGoalMinutes: number; lunchEnabled: boolean; lunchStart: string; lunchEnd: string; workDays: number[]; theme: 'light' | 'dark' };
export type DayTotals = { presence: number; manualBreaks: number; lunchBreak: number; totalBreaks: number; worked: number; difference: number; remaining: number; status: 'not-started' | 'working' | 'break' | 'done'; arrival?: string; departure?: string };
export type Backup = { schemaVersion: 1; exportedAt: string; settings: AppSettings; records: DayRecord[] };
export type UserRole = 'admin' | 'user';
export type AppUser = { id: string; username: string; displayName: string; role: UserRole; active: boolean; passwordHash: string; salt: string; createdAt: string; updatedAt: string };
export type PublicUser = Omit<AppUser, 'passwordHash' | 'salt'>;
