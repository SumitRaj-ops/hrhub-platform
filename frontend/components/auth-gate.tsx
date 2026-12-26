"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "../context/auth-context";

export function AuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { token, ready } = useAuth();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (pathname === "/login") {
      setChecked(true);
      return;
    }
    if (!token) {
      router.replace("/login");
      return;
    }
    setChecked(true);
  }, [pathname, token, ready, router]);

  if (!ready || (pathname !== "/login" && (!token || !checked))) {
    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "Arial, sans-serif" }}>
        <p>Checking your HR Hub session…</p>
      </main>
    );
  }

  return <>{children}</>;
}
