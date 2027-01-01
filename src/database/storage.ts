import Dexie, { type Table } from 'dexie';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import type { AppSettings, AppUser, DayRecord } from '../types';

const defaultSettings: AppSettings = { dailyGoalMinutes:480, lunchEnabled:true, lunchStart:'13:00', lunchEnd:'14:00', workDays:[1,2,3,4,5], theme:'light' };
class DalyDB extends Dexie {
 records!: Table<DayRecord,string>; meta!: Table<{key:string,value:unknown},string>; users!: Table<AppUser,string>;
 constructor(){ super('DalyPointage'); this.version(1).stores({records:'id,date,updatedAt',meta:'key'}); this.version(2).stores({records:'id,date,updatedAt,userId',meta:'key',users:'id,username'}); }
}
const webDb = new DalyDB();
const sqlite = new SQLiteConnection(CapacitorSQLite);
let sqliteReady = false;
async function initSqlite(){ if(sqliteReady) return; const db=await sqlite.createConnection('daly_pointage',false,'no-encryption',1,false); await db.open(); await db.execute('CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, date TEXT NOT NULL, updatedAt TEXT NOT NULL, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT NOT NULL, data TEXT NOT NULL);'); sqliteReady=true; }
async function nativeDb(){ await initSqlite(); return sqlite.retrieveConnection('daly_pointage',false); }
const isNative = () => Capacitor.isNativePlatform();
const settingsKey = (userId?:string) => userId ? `settings:${userId}` : 'settings';

async function getMeta<T>(key:string):Promise<T|undefined>{ if(!isNative()) return (await webDb.meta.get(key))?.value as T|undefined; const db=await nativeDb(); const r=await db.query('SELECT value FROM meta WHERE key=?',[key]); return r.values?.[0] ? JSON.parse(String(r.values[0].value)) as T : undefined; }
async function putMeta(key:string,value:unknown){ if(!isNative()){ await webDb.meta.put({key,value}); return; } const db=await nativeDb(); await db.run('INSERT OR REPLACE INTO meta(key,value) VALUES(?,?)',[key,JSON.stringify(value)]); }
async function deleteMeta(key:string){ if(!isNative()){ await webDb.meta.delete(key); return; } const db=await nativeDb(); await db.run('DELETE FROM meta WHERE key=?',[key]); }
async function hardDeleteRecords(ids:string[]){ if(!ids.length) return; if(!isNative()){ await webDb.records.bulkDelete(ids); return; } const db=await nativeDb(); for(const id of ids) await db.run('DELETE FROM records WHERE id=?',[id]); }

export const storage = {
 /** All records on the device (every user). Pass a userId to get only that user's records. */
 async allRecords(userId?:string):Promise<DayRecord[]> {
  let all:DayRecord[];
  if(!isNative()) all=await webDb.records.toArray();
  else { const db=await nativeDb(); const r=await db.query('SELECT data FROM records'); all=(r.values??[]).map(x=>JSON.parse(String(x.data)) as DayRecord); }
  return userId ? all.filter(r=>r.userId===userId) : all;
 },
 async putRecord(record:DayRecord){ if(!isNative()) { await webDb.records.put(record); return; } const db=await nativeDb(); await db.run('INSERT OR REPLACE INTO records(id,date,updatedAt,data) VALUES(?,?,?,?)',[record.id,record.date,record.updatedAt,JSON.stringify(record)]); },
 async removeRecord(id:string){ const r=(await this.allRecords()).find(x=>x.id===id); if(!r)return; r.deletedAt=new Date().toISOString(); r.updatedAt=r.deletedAt; r.version++; await this.putRecord(r); },
 /** Assigns records created before user accounts existed to the given user. */
 async claimOrphanRecords(userId:string){ for(const r of await this.allRecords()) if(!r.userId) await this.putRecord({...r,userId}); },
 async getSettings(userId?:string):Promise<AppSettings>{ return (await getMeta<AppSettings>(settingsKey(userId))) ?? (await getMeta<AppSettings>('settings')) ?? defaultSettings; },
 async putSettings(settings:AppSettings,userId?:string){ await putMeta(settingsKey(userId),settings); },
 /** Replaces one user's records and settings (backup restore); other users' data is untouched. */
 async replaceAll(records:DayRecord[],settings:AppSettings,userId:string){
  await hardDeleteRecords((await this.allRecords(userId)).map(r=>r.id));
  for(const r of records) await this.putRecord({...r,userId});
  await this.putSettings(settings,userId);
 },
 async allUsers():Promise<AppUser[]>{ if(!isNative()) return webDb.users.toArray(); const db=await nativeDb(); const r=await db.query('SELECT data FROM users'); return (r.values??[]).map(x=>JSON.parse(String(x.data)) as AppUser); },
 async putUser(user:AppUser){ if(!isNative()){ await webDb.users.put(user); return; } const db=await nativeDb(); await db.run('INSERT OR REPLACE INTO users(id,username,data) VALUES(?,?,?)',[user.id,user.username,JSON.stringify(user)]); },
 /** Deletes a user together with their pointages and settings. */
 async deleteUser(id:string){
  await hardDeleteRecords((await this.allRecords(id)).map(r=>r.id));
  await deleteMeta(settingsKey(id));
  if(!isNative()){ await webDb.users.delete(id); return; } const db=await nativeDb(); await db.run('DELETE FROM users WHERE id=?',[id]);
 }
};
export { defaultSettings };
