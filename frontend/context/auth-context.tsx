"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { API_BASE_URL, setActiveAccessToken } from "../lib/api";

type AuthUser = {id:string;email:string;roles:string[]};
type AuthContextValue = {token:string|null;user:AuthUser|null;ready:boolean;login:(email:string,password:string)=>Promise<void>;logout:()=>Promise<void>};
const AuthContext=createContext<AuthContextValue|undefined>(undefined);

export function AuthProvider({children}:{children:ReactNode}){
 const [token,setToken]=useState<string|null>(null);
 const [user,setUser]=useState<AuthUser|null>(null);
 const [ready,setReady]=useState(false);

 useEffect(()=>{
  let active=true;
  const applyToken=(next:string|null)=>{setActiveAccessToken(next);setToken(next);};
  const onToken=(event:Event)=>{const next=(event as CustomEvent<string>).detail;if(typeof next==="string"){applyToken(next);}};
  window.addEventListener("hrhub:token",onToken);
  async function restore(){
   try{
    const renewed=await fetch(API_BASE_URL+"/auth/refresh",{method:"POST",credentials:"include",cache:"no-store"});
    if(renewed.ok){
     const payload=await renewed.json();
     if(typeof payload?.accessToken==="string"){
      const response=await fetch(API_BASE_URL+"/auth/me",{headers:{Authorization:"Bearer "+payload.accessToken},cache:"no-store"});
      if(!response.ok)throw new Error("Session expired");
      const current=await response.json();
      if(active){window.sessionStorage.setItem("hrhub_access_token",payload.accessToken);applyToken(payload.accessToken);setUser({id:current.userId,email:current.email,roles:current.roles||[]});}
      return;
     }
    }
    const saved=window.sessionStorage.getItem("hrhub_access_token");
    if(saved){
     const response=await fetch(API_BASE_URL+"/auth/me",{headers:{Authorization:"Bearer "+saved},cache:"no-store"});
     if(response.ok){const current=await response.json();if(active){applyToken(saved);setUser({id:current.userId,email:current.email,roles:current.roles||[]});}return;}
    }
    window.sessionStorage.removeItem("hrhub_access_token");
    if(active){applyToken(null);setUser(null);}
   }catch{
    window.sessionStorage.removeItem("hrhub_access_token");
    if(active){applyToken(null);setUser(null);}
   }finally{if(active)setReady(true);}
  }
  void restore();
  return()=>{active=false;window.removeEventListener("hrhub:token",onToken);};
 },[]);

 async function login(email:string,password:string){
  const response=await fetch(API_BASE_URL+"/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"include",body:JSON.stringify({email,password}),cache:"no-store"});
  const payload=await response.json().catch(()=>null);
  if(!response.ok)throw new Error(typeof payload?.message==="string"?payload.message:"Sign in failed");
  if(!payload?.accessToken||!payload?.user)throw new Error("Unexpected authentication response");
  window.sessionStorage.setItem("hrhub_access_token",payload.accessToken);
  setActiveAccessToken(payload.accessToken);setToken(payload.accessToken);setUser(payload.user);
 }

 async function logout(){
  const currentToken=token;
  try{
   if(currentToken)await fetch(API_BASE_URL+"/auth/logout",{method:"POST",headers:{Authorization:"Bearer "+currentToken},credentials:"include",cache:"no-store"});
   else await fetch(API_BASE_URL+"/auth/logout",{method:"POST",credentials:"include",cache:"no-store"});
  }finally{
   window.sessionStorage.removeItem("hrhub_access_token");setActiveAccessToken(null);setToken(null);setUser(null);
  }
 }
 return <AuthContext.Provider value={{token,user,ready,login,logout}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error("useAuth must be used inside AuthProvider");return value;}
