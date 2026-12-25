import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HR Hub Services | HRMS",
  description: "Human Resources Hub Services internal HRMS"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
