import Dexie, { type Table } from 'dexie';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import type { AppSettings, DayRecord } from '../types';

const defaultSettings: AppSettings = { dailyGoalMinutes:480, lunchEnabled:true, lunchStart:'13:00', lunchEnd:'14:00', workDays:[1,2,3,4,5], theme:'light' };
class DalyDB extends Dexie { records!: Table<DayRecord,string>; meta!: Table<{key:string,value:unknown},string>; constructor(){ super('DalyPointage'); this.version(1).stores({records:'id,date,updatedAt',meta:'key'}); } }
const webDb = new DalyDB();
const sqlite = new SQLiteConnection(CapacitorSQLite);
let sqliteReady = false;
async function initSqlite(){ if(sqliteReady) return; const db=await sqlite.createConnection('daly_pointage',false,'no-encryption',1,false); await db.open(); await db.execute('CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, date TEXT NOT NULL, updatedAt TEXT NOT NULL, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);'); sqliteReady=true; }
const isNative = () => Capacitor.isNativePlatform();
export const storage = {
 async allRecords():Promise<DayRecord[]> { if(!isNative()) return webDb.records.toArray(); await initSqlite(); const db=await sqlite.retrieveConnection('daly_pointage',false); const r=await db.query('SELECT data FROM records'); return (r.values??[]).map(x=>JSON.parse(String(x.data)) as DayRecord); },
 async getRecord(date:string):Promise<DayRecord|undefined>{ return (await this.allRecords()).find(r=>r.date===date && !r.deletedAt); },
 async putRecord(record:DayRecord){ if(!isNative()) { await webDb.records.put(record); return; } await initSqlite(); const db=await sqlite.retrieveConnection('daly_pointage',false); await db.run('INSERT OR REPLACE INTO records(id,date,updatedAt,data) VALUES(?,?,?,?)',[record.id,record.date,record.updatedAt,JSON.stringify(record)]); },
 async removeRecord(id:string){ const r=(await this.allRecords()).find(x=>x.id===id); if(!r)return; r.deletedAt=new Date().toISOString(); r.updatedAt=r.deletedAt; r.version++; await this.putRecord(r); },
 async getSettings():Promise<AppSettings>{ if(!isNative()){ return (await webDb.meta.get('settings'))?.value as AppSettings ?? defaultSettings; } await initSqlite(); const db=await sqlite.retrieveConnection('daly_pointage',false); const r=await db.query('SELECT value FROM meta WHERE key=?',['settings']); return r.values?.[0] ? JSON.parse(String(r.values[0].value)) as AppSettings : defaultSettings; },
 async putSettings(settings:AppSettings){ if(!isNative()){ await webDb.meta.put({key:'settings',value:settings}); return; } await initSqlite(); const db=await sqlite.retrieveConnection('daly_pointage',false); await db.run('INSERT OR REPLACE INTO meta(key,value) VALUES(?,?)',['settings',JSON.stringify(settings)]); },
 async replaceAll(records:DayRecord[],settings:AppSettings){ if(!isNative()){ await webDb.transaction('rw',webDb.records,webDb.meta,async()=>{await webDb.records.clear(); await webDb.records.bulkPut(records); await webDb.meta.put({key:'settings',value:settings});}); return; } await initSqlite(); const db=await sqlite.retrieveConnection('daly_pointage',false); await db.execute('DELETE FROM records; DELETE FROM meta;'); for(const r of records) await db.run('INSERT OR REPLACE INTO records(id,date,updatedAt,data) VALUES(?,?,?,?)',[r.id,r.date,r.updatedAt,JSON.stringify(r)]); await db.run('INSERT OR REPLACE INTO meta(key,value) VALUES(?,?)',['settings',JSON.stringify(settings)]); }
};
export { defaultSettings };
