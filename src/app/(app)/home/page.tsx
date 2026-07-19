"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
import { Group } from "@/lib/Types";
import styles from "./page.module.css";

export default function HomePage() {
	const [user, setUser] = useState(null);
	const [group, setGroup] = useState<Group | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		async function loadUser() {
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
			setUser(data);

			setGroup(data.group);
			localStorage.setItem("userData", JSON.stringify(data));
			setLoading(false);
		}

		loadUser();
	}, []);

	if (loading) return <p>Loading...</p>;

	return (
		<div className={styles.page}>
			<h1 className={styles.title}>Welcome back</h1>
			<>
				{/* if no group, show join option */}
				{!group && (
					<div>
						<div className={styles.subtitle}>
							You are not part of a group yet. Join or create a
							group to get started.
						</div>
						<div className={styles.cardGrid}>
							<Link href="/groups/join" className={styles.card}>
								<h3>Join a Group</h3>
								<p>
									Enter a group code to join an existing
									group.
								</p>
							</Link>
							<Link href="/groups/create" className={styles.card}>
								<h3>Create a Group</h3>
								<p>
									Start a new group and invite others to join.
								</p>
							</Link>
						</div>
					</div>
				)}

				<div className={styles.cardGrid}>
					<Link href="/bible" className={styles.card}>
						<h3>Bible</h3>
						<p>Read offline anytime</p>
					</Link>

					<Link href="/notes" className={styles.card}>
						<h3>Notes</h3>
						<p>Share thoughts with your group</p>
					</Link>

					<Link href="/prayers" className={styles.card}>
						<h3>Prayers</h3>
						<p>Pray together</p>
					</Link>

					<Link href="/discussion" className={styles.card}>
						<h3>Discussion</h3>
						<p>Group conversations</p>
					</Link>

					<Link href="/verses" className={styles.card}>
						<h3>Verse Links</h3>
						<p>Cross‑reference scripture</p>
					</Link>
					<Link href="/" className={styles.card}>
						<h3>UnityBible</h3>
						<p>Discover new content</p>
					</Link>
				</div>
			</>

			<LogoutButton />
		</div>
	);
}
