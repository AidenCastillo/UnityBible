"use client";
import { useParams } from "next/navigation";
import { User } from "@/lib/Types";
import styles from "./page.module.css";
import { useState } from "react";
import OptionsOverlay from "@/components/OptionsOverlay";

export default function UserDetailsModal({
	visible,
	user,
	onClose,
}: {
	visible: boolean;
	user: User | null;
	onClose: () => void;
}) {
	const params = useParams();
	const groupId = params.group_id;

	async function removeUser(userId: string) {
		// Removes user.id from the group
		const res = await fetch(`/api/groups/${groupId}/members`, {
			method: "DELETE",
			headers: {
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
			body: JSON.stringify({ userId }),
		});

		if (!res.ok) {
			console.error("Failed to remove user from group");
			return;
		}
	}
	if (!visible || !user) return null;
	return (
		<OptionsOverlay
			visible={visible}
			title="User Details"
			onClose={onClose}
		>
			<p className={styles.entry}>
				<strong>Display Name:</strong> {user.display_name}
			</p>
			<p className={styles.entry}>
				<strong>Email:</strong> {user.email}
			</p>
			<p className={styles.entry}>
				<strong>Role:</strong> {user.role}
			</p>
			<button className={styles.primaryButton} onClick={onClose}>
				Close
			</button>
			<button
				className={styles.redButton}
				onClick={() => {
					removeUser(user.id);
					onClose();
				}}
			>
				Remove User
			</button>
		</OptionsOverlay>
	);
}
