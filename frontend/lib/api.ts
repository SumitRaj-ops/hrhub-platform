export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

export type ApiError = { status: number; message: string };

let activeAccessToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export function setActiveAccessToken(token: string | null) { activeAccessToken = token; }

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(API_BASE_URL + '/auth/refresh', { method: 'POST', credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) {
          if (response.status === 401 && typeof window !== 'undefined') window.dispatchEvent(new Event('hrhub:expired'));
          return null;
        }
        const payload = await response.json().catch(() => null);
        const nextToken = typeof payload?.accessToken === 'string' ? payload.accessToken : null;
        if (nextToken) {
          activeAccessToken = nextToken;
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('hrhub:token', { detail: nextToken }));
          }
        }
        return nextToken;
      }).catch(() => null).finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

export async function apiRequest<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const send = (accessToken: string) => fetch(API_BASE_URL + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + accessToken,
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });
  let response = await send(activeAccessToken || token);
  if (response.status === 401) {
    const renewed = await refreshAccessToken();
    if (renewed) response = await send(renewed);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof payload?.message === 'string' ? payload.message : Array.isArray(payload?.message) ? payload.message.join(', ') : 'Request failed';
    throw { status: response.status, message } satisfies ApiError;
  }
  return payload as T;
}

export type Employee = {
  id: string; employeeCode: string; firstName: string; lastName?: string | null;
  workEmail?: string | null; phone?: string | null; dateOfJoining?: string | null;
  dateOfExit?: string | null; employmentStatus: string; branchId?: string | null;
  departmentId?: string | null; designationId?: string | null; managerId?: string | null;
  branch?: {id:string;name:string;code:string}|null;
  department?: {id:string;name:string;code:string}|null;
  designation?: {id:string;title:string;code:string}|null;
  manager?: {id:string;employeeCode:string;firstName:string;lastName?:string|null}|null;
  shiftId?: string | null;
  shift?: {id:string;name:string;code:string;startTime:string;endTime:string;isActive:boolean}|null;
};
export type LookupItem = {id:string;name?:string;title?:string;code:string;isActive?:boolean};
export type EmployeeList = {items:Employee[];pagination:{page:number;limit:number;total:number;totalPages:number}};
