"use client";

import { useState, useEffect } from "react";
import { Prayer, Group, User } from "@/lib/Types";

import styles from "./page.module.css";
import OptionsOverlay from "@/components/OptionsOverlay";
import { useParams } from "next/navigation";

export default function PrayerPage() {
	const params = useParams();
	const groupId = params.group_id;

	const [prayers, setPrayers] = useState<Prayer[]>([]);
	const [group, setGroup] = useState<Group | null>(null);
	const [user, setUser] = useState<User | null>(null);
	const [composerOpen, setComposerOpen] = useState(false);
	const [newPrayer, setNewPrayer] = useState<Prayer>({
		content: "",
		type: 0,
	} as Prayer);
	const [selectedPrayerId, setSelectedPrayerId] = useState<string | null>(
		null,
	);
	const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
	const [loading, setLoading] = useState(true);

	/* Load group */
	useEffect(() => {
		async function fetchGroup() {
			const res = await fetch(`/api/groups/${groupId}`);
			if (res.ok) setGroup(await res.json());
		}
		fetchGroup();
	}, [groupId]);

	useEffect(() => {
		async function fetchPrayers() {
			const res = await fetch(`/api/groups/${groupId}/prayers`, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});
			if (res.ok) {
				const prayersData = await res.json();
				setPrayers(prayersData);
			}
			setLoading(false);
		}
		fetchPrayers();
	}, [groupId]);

	function handleCreatePrayer() {
		if (!newPrayer) return;

		fetch(`/api/groups/${groupId}/prayers`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
			body: JSON.stringify({
				content: newPrayer.content,
				type: newPrayer.type,
			}),
		})
			.then((res) => {
				if (!res.ok) throw new Error("Failed to create prayer");
				return res.json();
			})
			.then((createdPrayer: Prayer) => {
				setPrayers((prevPrayers) => [createdPrayer, ...prevPrayers]);
				setNewPrayer({ content: "", type: 0 } as Prayer);
				setComposerOpen(false);
			})
			.catch((err) => {
				console.error(err);
				alert("Failed to create prayer");
			});
	}

	if (loading) {
		return <div className={styles.loading}>Loading...</div>;
	}

	return (
		<div className={styles.container}>
			<h1 className={styles.title}>Prayer Page</h1>

			<button
				className={styles.fab}
				onClick={() => setComposerOpen(true)}
			>
				✎
			</button>

			<OptionsOverlay
				visible={composerOpen}
				title="New Prayer"
				onClose={() => setComposerOpen(false)}
			>
				<textarea
					className={styles.textarea}
					placeholder="Write something..."
					value={newPrayer?.content || ""}
					onChange={(e) =>
						setNewPrayer({
							...newPrayer,
							content: e.target.value,
						} as Prayer)
					}
				/>

				<div className={styles.flagCheckboxContainer}>
					<label className={styles.flagCheckboxLabel}>
						<input
							type="checkbox"
							checked={
								(newPrayer?.type || 0) & 0x0001 ? true : false
							}
							onChange={(e) =>
								setNewPrayer({
									...newPrayer,
									type: e.target.checked
										? (newPrayer?.type || 0) | 0x0001
										: (newPrayer?.type || 0) & ~0x0001,
								} as Prayer)
							}
						/>
						Show my name
					</label>
				</div>

				<button
					className={styles.primaryButton}
					onClick={handleCreatePrayer}
				>
					Post
				</button>

				<button
					className={styles.closeButton}
					onClick={() => setComposerOpen(false)}
				>
					Cancel
				</button>
			</OptionsOverlay>

			<div className={styles.feed}>
				{prayers.length === 0 ? (
					<p className={styles.noPosts}>No prayers yet.</p>
				) : (
					prayers.map((prayer) => (
						<div key={prayer.id} className={styles.postCard}>
							<div className={styles.postHeader}>
								<div className={styles.avatar}></div>
								<div>
									<p className={styles.authorName}>
										{prayer.author_display_name}
									</p>
									<p className={styles.timestamp}>
										{new Date(
											prayer.created_at,
										).toLocaleString()}
									</p>
								</div>
							</div>
							<p className={styles.postContent}>
								{prayer.content}
							</p>
						</div>
					))
				)}
			</div>
		</div>
	);
}
