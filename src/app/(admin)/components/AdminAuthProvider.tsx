"use client"

import { useState } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Role, ROLE_PERMISSIONS } from "./permissions";
import { redirect } from "next/navigation";

export default function AdminAuthProvider({ children }: { children: React.ReactNode }) {
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        async function checkAdminAuth() {
            const token = localStorage.getItem("token");

            if (!token) {
                router.replace("/login");
                return;
            }

            const res = await fetch("/api/auth/me", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!res.ok) {
                localStorage.removeItem("token");
                router.replace("/login");
                return;
            }

            const userData = await res.json();

            const userRole: Role | null = userData.role;
            console.log("User role:", userRole);
            if (!userRole || !ROLE_PERMISSIONS[userRole].includes('view:dashboard')) {
                router.replace("/login");
                return;
            }

            setLoading(false);
        }

        checkAdminAuth();
    }, [router]);

    if (loading) return null;

    return <>{children}</>;
}
