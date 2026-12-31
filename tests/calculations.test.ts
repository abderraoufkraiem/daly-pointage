import { describe,it,expect } from 'vitest';
import { calculateDay,monthlyDifference } from '../src/utils/calculations';
import type { AppSettings,DayRecord } from '../src/types';
const settings:AppSettings={dailyGoalMinutes:480,lunchEnabled:true,lunchStart:'13:00',lunchEnd:'14:00',workDays:[1,2,3,4,5],theme:'light'};
function record(date:string,start:string,end?:string,pauses:DayRecord['pauses']=[]):DayRecord{return {id:crypto.randomUUID(),date,arrivalAt:start?new Date(`${date}T${start}:00`).toISOString():undefined,departureAt:end?new Date(`${date}T${end}:00`).toISOString():undefined,pauses,updatedAt:new Date().toISOString(),version:1};}
describe('calculs de pointage',()=>{
 it('calcule une journée normale de 8h avec déjeuner auto',()=>{const t=calculateDay(record('2026-12-01','08:00','17:00'),settings);expect(t.presence).toBe(540);expect(t.totalBreaks).toBe(60);expect(t.worked).toBe(480);expect(t.difference).toBe(0);});
 it('calcule une journée de 6h',()=>{const t=calculateDay(record('2026-12-01','08:00','14:00'),settings);expect(t.worked).toBe(300);expect(t.difference).toBe(-180);});
 it('calcule une journée de 9h de travail effectif',()=>{const t=calculateDay(record('2026-12-01','08:00','18:00'),settings);expect(t.worked).toBe(540);expect(t.difference).toBe(60);});
 it('additionne plusieurs pauses sans double compter le déjeuner',()=>{const r=record('2026-12-01','08:00','17:00',[{id:'1',startAt:new Date('2026-12-01T10:00:00').toISOString(),endAt:new Date('2026-12-01T10:15:00').toISOString()},{id:'2',startAt:new Date('2026-12-01T13:15:00').toISOString(),endAt:new Date('2026-12-01T13:45:00').toISOString()},{id:'3',startAt:new Date('2026-12-01T15:30:00').toISOString(),endAt:new Date('2026-12-01T15:45:00').toISOString()}]);const t=calculateDay(r,settings);expect(t.totalBreaks).toBe(90);expect(t.worked).toBe(450);});
 it('déduit partiellement le déjeuner',()=>{const t=calculateDay(record('2026-12-01','13:30','17:00'),settings);expect(t.lunchBreak).toBe(30);expect(t.worked).toBe(180);});
 it('gère une journée qui passe minuit',()=>{const r=record('2026-12-01','22:00');r.departureAt=new Date('2026-12-02T06:00:00').toISOString();const t=calculateDay(r,settings);expect(t.presence).toBe(480);expect(t.worked).toBe(480);});
 it('calcule dynamiquement une journée en cours',()=>{const now=new Date('2026-12-01T12:00:00');const t=calculateDay(record('2026-12-01','08:00'),settings,now);expect(t.worked).toBe(240);expect(t.status).toBe('working');});
 it('calcule un cumul mensuel positif et négatif et isole les mois',()=>{const rs=[record('2026-12-01','08:00','15:00'),record('2026-12-02','08:00','17:00'),record('2026-12-03','08:00','18:00'),record('2027-01-02','08:00','17:00')];expect(monthlyDifference(rs,settings,2026,11,new Date('2026-12-30T12:00:00'))).toBe(60);expect(monthlyDifference(rs,settings,2027,0,new Date('2027-01-30T12:00:00'))).toBe(0);});
 it('ignore les journées sans pointage',()=>{const r=record('2026-12-03','');expect(monthlyDifference([r],settings,2026,11)).toBe(0);});
});
