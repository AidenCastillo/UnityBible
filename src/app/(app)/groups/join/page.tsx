"use client";

import { useState } from "react";
import styles from "./page.module.css";
import formStyles from "@/components/GroupForm.module.css";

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
		<div className={formStyles.container}>
			<h1 className={formStyles.title}>Join a Group</h1>
			<p className={formStyles.subtitle}>
				Enter a group code to join an existing group.
			</p>

			<form className={formStyles.form} onSubmit={joinGroup}>
				<input
					type="text"
					name="groupCode"
					placeholder="Group Code"
					className={formStyles.input}
					value={groupCode}
					onChange={(e) => setGroupCode(e.target.value)}
					required
				/>

				<button type="submit" className={formStyles.primaryButton}>
					Join Group
				</button>
			</form>

			{message && <p className={styles.success}>{message}</p>}
			{error && <p className={styles.error}>{error}</p>}
		</div>
	);
}
