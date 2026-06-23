import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
// import type { Viewport } from 'next'
import RegisterSW from "./register-sw"
import AuthProvider from "@/components/AuthProvider";
import LogoutButton from "@/components/LogoutButton";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "UnityBible",
  description: "Collaborative Bible study app",
  manifest: "/manifest.json",
  themeColor: "#black"
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
   return (
      <div>
        <RegisterSW />
        <AuthProvider>
          {children}
        </AuthProvider>
        <LogoutButton />
      </div>
  )
}
