"use client";

import { Group } from "@/lib/Types";
import { useState } from "react";
import styles from "./page.module.css";
import Link from "next/link";
import { Icon } from "@iconify/react";
import OptionsOverlay from "@/components/OptionsOverlay";

export default function GroupList() {
	const [groups, setGroups] = useState<Group[]>([]);
	const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
	const [showSettings, setShowSettings] = useState(false);
	const [message, setMessage] = useState("");

	async function leaveGroup(groupId: string) {
		const token = localStorage.getItem("token");
		if (!token) {
			console.error("You must be logged in.");
			return;
		}

		const res = await fetch(`/api/groups/${groupId}/leave`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
		});
		const data = await res.json();

		if (!res.ok) {
			setMessage(data.error || "Failed to leave group");
			console.error("Failed to leave group");
			return;
		}

		setMessage(data.message);
		setGroups((prevGroups) =>
			prevGroups.filter((group) => group.id !== groupId),
		);
	}

	useState(() => {
		async function fetchGroups() {
			const res = await fetch("/api/groups", {
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});
			if (!res.ok) {
				console.error("Failed to fetch groups");
				return;
			}
			const data = await res.json();
			setGroups(data);
		}
		fetchGroups();
	});

	return (
		<div>
			{groups.length === 0 ? (
				<div>
					<p>You are not a member of any groups.</p>
					<p>
						If you have applied to join a group, it will appear here
						once approved. Please give time for your group leader to
						review your application.
					</p>
				</div>
			) : (
				<div>
					<ul className={styles.groupList}>
						{groups.map((group: Group) => (
							<div
								key={group.id}
								className={styles.groupItemContainer}
							>
								<li className={styles.groupItem} key={group.id}>
									<Link
										href={`/groups/${group.id}`}
										className={styles.groupName}
									>
										{group.name}
									</Link>
								</li>
								<button
									className={styles.settingsButton}
									onClick={() => {
										setSelectedGroupId(group.id);
										setShowSettings((prev) => !prev);
									}}
								>
									<Icon
										icon="material-symbols:settings-outline"
										className={styles.settingsIcon}
									/>
								</button>
							</div>
						))}
					</ul>

					<OptionsOverlay
						visible={showSettings}
						title="Group Settings"
						onClose={() => setShowSettings(false)}
					>
						{message && <p className={styles.message}>{message}</p>}
						<button
							className={styles.leaveButton}
							onClick={() =>
								leaveGroup(
									groups.find((g) => g.id === selectedGroupId)
										?.id || "",
								)
							}
						>
							Leave{" "}
							{groups.find((g) => g.id === selectedGroupId)?.name}
						</button>
					</OptionsOverlay>
				</div>
			)}
		</div>
	);
}
