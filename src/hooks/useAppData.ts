import { useCallback,useEffect,useState } from 'react';
import type { AppSettings,DayRecord } from '../types';
import { defaultSettings,storage } from '../database/storage';
export function useAppData(userId:string){const [records,setRecords]=useState<DayRecord[]>([]);const [settings,setSettings]=useState<AppSettings>(defaultSettings);const [ready,setReady]=useState(false);
 const refresh=useCallback(async()=>{const [r,s]=await Promise.all([storage.allRecords(userId),storage.getSettings(userId)]);setRecords(r.filter(x=>!x.deletedAt));setSettings(s);},[userId]);
 useEffect(()=>{refresh().finally(()=>setReady(true));},[refresh]);
 const saveRecord=useCallback(async(r:DayRecord)=>{await storage.putRecord({...r,userId,updatedAt:new Date().toISOString(),version:(r.version??0)+1});await refresh();},[refresh,userId]);
 const saveSettings=useCallback(async(s:AppSettings)=>{await storage.putSettings(s,userId);setSettings(s);},[userId]);
 return {records,settings,ready,refresh,saveRecord,saveSettings};}
