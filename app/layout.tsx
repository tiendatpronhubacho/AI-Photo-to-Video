import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "MotionLab AI — Photo to Video", description: "Turn a still photo into a cinematic AI video." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="vi"><body>{children}</body></html>; }
