"use client";

import { useState } from "react";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import styles from "./page.module.css";
import formStyles from "@/components/GroupForm.module.css";

export default function CreateGroupPage() {
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [groupCode, setGroupCode] = useState("");
	const [message, setMessage] = useState("");
	const [error, setError] = useState("");

	async function createGroup(e: React.FormEvent) {
		e.preventDefault();
		setMessage("");
		setError("");

		const res = await fetch("/api/groups/create", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
			body: JSON.stringify({
				name,
				description,
				code: groupCode,
				settings: {},
			}),
		});

		let data = null;

		try {
			data = await res.json();
		} catch {
			setError("Server returned an invalid response.");
			return;
		}

		if (!res.ok) {
			setError(data.error || "Failed to create group.");
			return;
		}

		setMessage(data.message);

		if (res.ok) {
			// reset form fields
			setName("");
			setDescription("");
			setGroupCode("");

			// redirect to the group page
			window.location.href = "/groups";
		}
	}

	return (
		<div className={formStyles.container}>
			<h1 className={formStyles.title}>Create a Group</h1>
			<p className={formStyles.subtitle}>
				Fill out the form below to create a new group.
			</p>

			<form className={formStyles.form} onSubmit={createGroup}>
				<input
					type="text"
					name="name"
					placeholder="Group Name"
					className={formStyles.input}
					value={name}
					onChange={(e) => setName(e.target.value)}
				/>
				<textarea
					name="description"
					placeholder="Group Description"
					className={formStyles.textarea}
					value={description}
					onChange={(e) => setDescription(e.target.value)}
				/>
				<div className={styles.groupCodeContainer}>
					<input
						name="code"
						placeholder="Group Code"
						className={formStyles.input}
						value={groupCode}
						onChange={(e) => setGroupCode(e.target.value)}
					/>
					<button
						type="button"
						className={styles.generateButton}
						onClick={() => {
							// Generate a random 6-character alphanumeric code
							const randomCode = Math.random()
								.toString(36)
								.substring(2, 8)
								.toUpperCase();
							setGroupCode(randomCode);
						}}
					>
						Generate Code
					</button>
				</div>
				<button type="submit" className={formStyles.primaryButton}>
					Create Group
				</button>
			</form>

			{message && <p className={styles.message}>{message}</p>}
		</div>
	);
}
