"use client";

import { useState } from "react";
import styles from "./page.module.css";

export default function JoinGroupPage() {
	const [groupCode, setGroupCode] = useState("");
	const [message, setMessage] = useState("");
	const [error, setError] = useState("");

	async function joinGroup(e: React.FormEvent) {
		e.preventDefault();
		setMessage("");
		setError("");

		const token = localStorage.getItem("token");
		if (!token) {
			setError("You must be logged in.");
			return;
		}

		const res = await fetch("/api/groups/join", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
			body: JSON.stringify({ groupCode }),
		});

		let data = null;

		try {
			data = await res.json();
		} catch {
			setError("Server returned an invalid response.");
			return;
		}

		if (!res.ok) {
			setError(data.error || "Failed to join group.");
			return;
		}

		setMessage(data.message);

		if (res.ok) {
			// navigate to the group page
			// Group leader must approve the request before the user can access the group, so redirect to the groups page
			window.location.href = "/groups/";
		}
	}

	return (
		<div className={styles.container}>
			<h1 className={styles.title}>Join a Group</h1>
			<p className={styles.subtitle}>
				Enter a group code to join an existing group.
			</p>

			<form className={styles.form} onSubmit={joinGroup}>
				<input
					type="text"
					name="groupCode"
					placeholder="Group Code"
					className={styles.input}
					value={groupCode}
					onChange={(e) => setGroupCode(e.target.value)}
					required
				/>

				<button type="submit" className={styles.primaryButton}>
					Join Group
				</button>
			</form>

			{message && <p className={styles.success}>{message}</p>}
			{error && <p className={styles.error}>{error}</p>}
		</div>
	);
}
