"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "../context/auth-context";
import { AuthGate } from "./auth-gate";

export function AppProviders({children}:{children:ReactNode}){
 return <AuthProvider><AuthGate>{children}</AuthGate></AuthProvider>;
}
