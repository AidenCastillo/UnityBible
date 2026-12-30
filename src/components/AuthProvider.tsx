"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const router = useRouter();
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		async function checkAuth() {
			if (!supabase) {
				const token = localStorage.getItem("token");
				if (!token) {
					router.replace("/login");
					return;
				}
				const res = await fetch("/api/auth/me", {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok) {
					localStorage.removeItem("token");
					router.replace("/login");
					return;
				}
				setLoading(false);
				return;
			}

			// Let Supabase look up the actual authenticated browser context session natively
			const {
				data: { session },
			} = await supabase.auth.getSession();

			// No session found → definitely not logged in
			if (!session) {
				router.replace("/login");
				return;
			}

			// Verify token metadata with your migrated /api/auth/me layout endpoint
			const res = await fetch("/api/auth/me", {
				headers: {
					Authorization: `Bearer ${session.access_token}`,
				},
			});

			if (!res.ok) {
				// Session or token is malformed, dead, or RLS blocked
				await supabase.auth.signOut();
				router.replace("/login");
				return;
			}

			// User is safely validated! Clear the loading screen blocker
			setLoading(false);
		}

		checkAuth();
	}, [router]);

	if (loading) return null;

	return <>{children}</>;
}

export async function loadUser() {
	if (!supabase) {
		const token = localStorage.getItem("token");
		if (!token) {
			window.location.href = "/login";
			return null;
		}
		const res = await fetch("/api/auth/me", {
			headers: { Authorization: `Bearer ${token}` },
		});
		if (!res.ok) {
			localStorage.removeItem("token");
			window.location.href = "/login";
			return null;
		}
		const data = await res.json();
		localStorage.setItem("userData", JSON.stringify(data));
		return data;
	}

	const {
		data: { session },
	} = await supabase.auth.getSession();

	if (!session) {
		window.location.href = "/login";
		return null;
	}

	const res = await fetch("/api/auth/me", {
		headers: {
			Authorization: `Bearer ${session.access_token}`,
		},
	});

	if (!res.ok) {
		await supabase.auth.signOut();
		localStorage.removeItem("token");
		window.location.href = "/login";
		return null;
	}

	const data = await res.json();
	localStorage.setItem("userData", JSON.stringify(data));
	return data;
}
