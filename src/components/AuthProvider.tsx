"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const router = useRouter();
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		async function checkAuth() {
			const token = localStorage.getItem("token");

			// No token → not logged in
			if (!token) {
				router.replace("/login");
				return;
			}

			// Verify token with server
			const res = await fetch("/api/auth/me", {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			if (!res.ok) {
				// Token invalid or expired
				localStorage.removeItem("token");
				router.replace("/login");
				return;
			}

			// User is authenticated
			setLoading(false);
		}

		checkAuth();
	}, [router]);

	if (loading) return null;

	return <>{children}</>;
}

export async function loadUser() {
	const token = localStorage.getItem("token");
	if (!token) {
		window.location.href = "/login";
		return;
	}

	const res = await fetch("/api/auth/me", {
		headers: {
			Authorization: `Bearer ${token}`,
		},
	});

	if (!res.ok) {
		localStorage.removeItem("token");
		window.location.href = "/login";
		return;
	}

	const data = await res.json();

	localStorage.setItem("userData", JSON.stringify(data));
	return data;
}
