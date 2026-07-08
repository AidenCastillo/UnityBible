import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import styles from "./page.module.css";
// import type { Viewport } from 'next'
import RegisterSW from "./register-sw"
import AuthProvider from "@/components/AuthProvider";
import LogoutButton from "@/components/LogoutButton";
import NavBar from "@/components/Navbar";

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


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className={styles.appWrapper}>
        <RegisterSW />
        <AuthProvider>
          <NavBar />
          <main className={styles.appContent}>
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
