import { createClient } from '@supabase/supabase-js';
import type { AppSettings, DayRecord } from '../types';
import { storage } from '../database/storage';
const url=import.meta.env.VITE_SUPABASE_URL as string|undefined;
const key=import.meta.env.VITE_SUPABASE_ANON_KEY as string|undefined;
export const syncConfigured=Boolean(url&&key);
const supabase=syncConfigured?createClient(url!,key!):null;
export async function getSyncUser(){ if(!supabase)return null; const {data,error}=await supabase.auth.getUser(); if(error)return null; return data.user; }
export async function signIn(email:string,password:string){if(!supabase)throw new Error('Backend Supabase non configuré.');const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;return data.user;}
export async function signUp(email:string,password:string){if(!supabase)throw new Error('Backend Supabase non configuré.');const {data,error}=await supabase.auth.signUp({email,password});if(error)throw error;return data.user;}
export async function signOut(){if(!supabase)return;const {error}=await supabase.auth.signOut();if(error)throw error;}

// Only the logged-in local user's records are synced. One shared record model is synced by UUID. Tombstones are synced like updates so
// a deleted local record is not silently resurrected by another device.
export async function syncNow(localUserId:string){
 if(!supabase) throw new Error('Synchronisation non configurée : renseignez les variables Supabase.');
 const user=await getSyncUser(); if(!user)throw new Error('Connectez-vous avant de synchroniser.');
 const local=await storage.allRecords(localUserId);
 const {data:remote,error}=await supabase.from('pointage_records').select('id,date,data,updated_at').eq('user_id',user.id);
 if(error) throw error;
 const remoteRows=(remote??[]) as Array<{id:string;date:string;data:DayRecord;updated_at:string}>;
 const byId=new Map(remoteRows.map(r=>[r.id,r]));
 for(const r of local){ const other=byId.get(r.id); if(!other || new Date(r.updatedAt)>new Date(other.updated_at)){ const {error:e}=await supabase.from('pointage_records').upsert({id:r.id,user_id:user.id,date:r.date,data:r,updated_at:r.updatedAt}); if(e) throw e; } }
 const localIds=new Set(local.map(r=>r.id)); let downloaded=0;
 for(const r of remoteRows){ if(!localIds.has(r.id)){await storage.putRecord({...r.data,userId:localUserId});downloaded++;} else { const own=local.find(x=>x.id===r.id)!; if(new Date(r.updated_at)>new Date(own.updatedAt)) await storage.putRecord({...r.data,userId:localUserId}); } }
 const {data:remoteSettings,error:settingsError}=await supabase.from('pointage_settings').select('data,updated_at').eq('user_id',user.id).maybeSingle();
 if(settingsError)throw settingsError;
 const localSettings=await storage.getSettings(localUserId);
 if(remoteSettings){await storage.putSettings(remoteSettings.data as AppSettings,localUserId);}else{const {error:e}=await supabase.from('pointage_settings').upsert({user_id:user.id,data:localSettings,updated_at:new Date().toISOString()});if(e)throw e;}
 return {uploaded:local.length,downloaded};
}
