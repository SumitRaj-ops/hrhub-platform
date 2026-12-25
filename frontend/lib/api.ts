export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

export type ApiError = { status: number; message: string };

export async function apiRequest<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof payload?.message === "string" ? payload.message : Array.isArray(payload?.message) ? payload.message.join(", ") : "Request failed";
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
};
export type LookupItem = {id:string;name?:string;title?:string;code:string;isActive?:boolean};
export type EmployeeList = {items:Employee[];pagination:{page:number;limit:number;total:number;totalPages:number}};
