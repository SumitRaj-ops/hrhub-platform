"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { API_BASE_URL } from "../lib/api";

type AuthUser = {id:string;email:string;roles:string[]};
type AuthContextValue = {token:string|null;user:AuthUser|null;login:(email:string,password:string)=>Promise<void>;logout:()=>void};
const AuthContext=createContext<AuthContextValue|undefined>(undefined);

export function AuthProvider({children}:{children:ReactNode}){
 const [token,setToken]=useState<string|null>(null);
 const [user,setUser]=useState<AuthUser|null>(null);
 async function login(email:string,password:string){
  const response=await fetch(`${API_BASE_URL}/auth/login`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password}),cache:"no-store"});
  const payload=await response.json().catch(()=>null);
  if(!response.ok) throw new Error(typeof payload?.message==="string"?payload.message:"Sign in failed");
  if(!payload?.accessToken||!payload?.user) throw new Error("Unexpected authentication response");
  setToken(payload.accessToken);setUser(payload.user);
 }
 async function logout(){
  const currentToken=token;
  try {
   if(currentToken) await fetch(`${API_BASE_URL}/auth/logout`,{method:"POST",headers:{Authorization:`Bearer ${currentToken}`},cache:"no-store"});
  } finally { setToken(null);setUser(null); }
 }
 return <AuthContext.Provider value={{token,user,login,logout}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error("useAuth must be used inside AuthProvider");return value;}
