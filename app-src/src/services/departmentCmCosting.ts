import { calculateSmvCm, totalOperationSmv } from './smvCmCosting.ts';
import type { CpmSource, SmvCmResult } from './smvCmCosting.ts';

export const CM_DEPARTMENTS = ['cutting','sewing','finishing'] as const;
export type CmDepartment = typeof CM_DEPARTMENTS[number];
export type DepartmentValues<T> = Record<CmDepartment,T>;
export interface DepartmentOperation { department: CmDepartment; name: string; minutes: string }
export interface ProductSmvProfile {
  id: string;
  name: string;
  updatedAt: string;
  smv: DepartmentValues<number>;
  operations?: DepartmentOperation[];
}
export interface FactoryCpmProfile {
  id: string;
  name: string;
  updatedAt: string;
  rates: DepartmentValues<CpmSource>;
}
export interface DepartmentCmBreakdown {
  productName: string;
  factoryName: string;
  productProfileId?: string;
  factoryProfileId?: string;
  departments: DepartmentValues<{
    smv: number;
    source: CpmSource;
    effectiveCpm: number;
    cmPerPiece: number;
    dailyCapacity?: number;
  }>;
}
export interface DepartmentCmResult extends SmvCmResult {
  departmentBreakdown: DepartmentCmBreakdown;
}
const positive = (n: number) => Number.isFinite(n) && n>0;

export function departmentSmvFromOperations(operations: DepartmentOperation[]): DepartmentValues<number> {
  if (operations.some(row=>!CM_DEPARTMENTS.includes(row.department))) return {cutting:NaN,sewing:NaN,finishing:NaN};
  return {
    cutting:totalOperationSmv(operations.filter(row=>row.department==='cutting')),
    sewing:totalOperationSmv(operations.filter(row=>row.department==='sewing')),
    finishing:totalOperationSmv(operations.filter(row=>row.department==='finishing')),
  };
}

export function calculateDepartmentCm(
  smv: DepartmentValues<number>,
  rates: DepartmentValues<CpmSource>,
  quantity: number,
  productName: string,
  factoryName: string,
  productProfileId?: string,
  factoryProfileId?: string,
): DepartmentCmResult | null {
  const departments = {} as DepartmentCmBreakdown['departments'];
  if (!productName.trim() || !factoryName.trim() || !Number.isSafeInteger(quantity) || quantity<=0) return null;
  let totalSmv = 0;
  let totalCm = 0;
  for (const department of CM_DEPARTMENTS) {
    const rate = rates[department];
    if (!rate || !['standard','available','daily'].includes(rate.basis)) return null;
    const result = calculateSmvCm(smv[department],rate,quantity);
    if (!result) return null; // Every department must have confirmed SMV and CPM.
    totalSmv += result.smv;
    totalCm += result.cmPerPiece;
    departments[department] = {
      smv:result.smv, source:{...rate}, effectiveCpm:result.effectiveCpm,
      cmPerPiece:result.cmPerPiece, dailyCapacity:result.dailyCapacity,
    };
  }
  const effectiveCpm=totalCm/totalSmv; // Weighted average, not an additional charge.
  const cmPerDozen=totalCm*12;
  const orderCm=totalCm*quantity;
  if (![totalSmv,totalCm,effectiveCpm,cmPerDozen,orderCm].every(positive)) return null;
  return {
    smv:totalSmv,basis:'standard',effectiveCpm,baseCmPerPiece:totalCm,
    additionalCmPerPiece:0,cmPerPiece:totalCm,cmPerDozen,orderCm,
    departmentBreakdown:{productName:productName.trim(),factoryName:factoryName.trim(),productProfileId,factoryProfileId,departments},
  };
}

// Reusable profile masters use the application's existing arina_ workspace sync and backup.
export const PRODUCT_SMV_KEY='arina_product_smv_profiles_v1';
export const FACTORY_CPM_KEY='arina_factory_cpm_profiles_v1';

function validMeta(p: any): boolean {
  return p && typeof p.id==='string' && p.id.trim()!=='' && typeof p.name==='string' && p.name.trim()!=='' && typeof p.updatedAt==='string';
}
export function validProductProfile(p: any): p is ProductSmvProfile {
  if (!validMeta(p) || !p.smv || !CM_DEPARTMENTS.every(d=>positive(p.smv[d]))) return false;
  if (p.operations!==undefined) {
    if (!Array.isArray(p.operations) || p.operations.some((r:any)=>!r || !CM_DEPARTMENTS.includes(r.department) || typeof r.name!=='string' || typeof r.minutes!=='string')) return false;
    const totals=departmentSmvFromOperations(p.operations);
    if (!CM_DEPARTMENTS.every(d=>positive(totals[d]) && Math.abs(totals[d]-p.smv[d])<1e-8)) return false;
  }
  return true;
}
export function validFactoryProfile(p: any): p is FactoryCpmProfile {
  return validMeta(p) && !!p.rates && CM_DEPARTMENTS.every(d=>{
    const rate=p.rates[d];
    return rate && ['standard','available','daily'].includes(rate.basis) && !!calculateSmvCm(1,rate,1);
  });
}

type KeyValueStore = Pick<Storage,'getItem'|'setItem'>;
export function readCmProfiles<T extends {id:string;name:string}>(storage:KeyValueStore,key:string,validate:(item:unknown)=>item is T):T[] {
  const raw=storage.getItem(key);
  if (raw===null) return [];
  const parsed:unknown=JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every(validate) || new Set(parsed.map(p=>p.id)).size!==parsed.length) throw new Error('Profile master contains invalid records. Restore a valid workspace backup before editing.');
  return parsed;
}
export function saveCmProfile<T extends {id:string;name:string}>(storage:KeyValueStore,key:string,validate:(item:unknown)=>item is T,record:T):T[] {
  if (!validate(record)) throw new Error('Complete all required profile fields before saving.');
  const existing=readCmProfiles(storage,key,validate);
  if (existing.some(p=>p.id!==record.id && p.name.trim().toLowerCase()===record.name.trim().toLowerCase())) throw new Error('A profile with this name already exists. Select that profile or use a unique name.');
  const next=[...existing.filter(p=>p.id!==record.id),record].sort((a,b)=>a.name.localeCompare(b.name));
  storage.setItem(key,JSON.stringify(next));
  return readCmProfiles(storage,key,validate);
}
export function deleteCmProfile<T extends {id:string;name:string}>(storage:KeyValueStore,key:string,validate:(item:unknown)=>item is T,id:string):T[] {
  const next=readCmProfiles(storage,key,validate).filter(p=>p.id!==id);
  storage.setItem(key,JSON.stringify(next));
  return readCmProfiles(storage,key,validate);
}
