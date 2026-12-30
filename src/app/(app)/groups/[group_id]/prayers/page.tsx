"use client";

import { useState, useEffect } from "react";
import { Prayer, PrayerLike, PrayerComment, Group, User } from "@/lib/Types";

import styles from "./page.module.css";
import OptionsOverlay from "@/components/OptionsOverlay";
import { useParams } from "next/navigation";
import { Icon } from "@iconify/react";
import { GroupFeed, GroupFeedCard } from "@/components/groups/GroupFeed";
import feedStyles from "@/components/groups/GroupFeed.module.css";

export default function PrayerPage() {
	const params = useParams();
	const groupId = params.group_id;

	const [prayers, setPrayers] = useState<Prayer[]>([]);
	const [prayerLikes, setPrayerLikes] = useState<PrayerLike[]>([]);
	const [prayerComments, setPrayerComments] = useState<PrayerComment[]>([]);
	const [group, setGroup] = useState<Group | null>(null);
	const [user, setUser] = useState<User | null>(null);
	const [composerOpen, setComposerOpen] = useState(false);
	const [commentContainerOpen, setCommentContainerOpen] = useState(false);
	const [newPrayer, setNewPrayer] = useState<Prayer>({
		content: "",
		type: 0,
	} as Prayer);
	const [selectedPrayerId, setSelectedPrayerId] = useState<string | null>(
		null,
	);
	const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
	const [newCommentContent, setNewCommentContent] = useState("");
	const [loading, setLoading] = useState(true);

	async function handleLikePrayer(prayerId: string) {
		const existingLike = prayerLikes.find(
			(like) => like.prayer_id === prayerId,
		);
		if (existingLike) {
			// Unlike
			const res = await fetch(
				`/api/groups/${groupId}/prayers/${prayerId}/like`,
				{
					method: "DELETE",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (res.ok) {
				setPrayerLikes((prevLikes) =>
					prevLikes.filter((like) => like.prayer_id !== prayerId),
				);
			}
		} else {
			// Like
			const res = await fetch(
				`/api/groups/${groupId}/prayers/${prayerId}/like`,
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (res.ok) {
				const newLike: PrayerLike = await res.json();

				setPrayerLikes((prevLikes) => [...prevLikes, newLike]);
			}
		}
	}

	async function handleCreateComment(prayerId: string, content: string) {
		const res = await fetch(
			`/api/groups/${groupId}/prayers/${prayerId}/comment`,
			{
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
				body: JSON.stringify({
					content,
					author_display_name: user?.display_name || "Anonymous",
				}),
			},
		);
		if (res.ok) {
			const newComment: PrayerComment = await res.json();
			setPrayerComments((prevComments) => [...prevComments, newComment]);
		}
	}

	/* Load group */
	useEffect(() => {
		async function fetchGroup() {
			const res = await fetch(`/api/groups/${groupId}`);
			if (res.ok) setGroup(await res.json());
		}
		async function fetchUser() {
			const res = await fetch(`/api/auth/me`, {
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});
			if (res.ok) setUser(await res.json());
		}
		fetchGroup();
		fetchUser();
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
		async function fetchPrayerLikes() {
			const res = await fetch(`/api/groups/${groupId}/prayers/likes`, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});
			if (res.ok) {
				const likesData = await res.json();
				setPrayerLikes(likesData);
			}
		}
		async function fetchPrayerComments() {
			const res = await fetch(`/api/groups/${groupId}/prayers/comments`, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});
			if (res.ok) {
				const commentsData = await res.json();
				setPrayerComments(commentsData);
			}
		}
		fetchPrayers();
		fetchPrayerLikes();
		fetchPrayerComments();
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
		<main className={styles.container}>
			<header className={styles.pageHeader}>
				<div>
					<p className={styles.eyebrow}>Group prayer</p>
					<h1 className={styles.title}>Prayers</h1>
					{group && <p className={styles.groupName}>{group.name}</p>}
				</div>
				<button
					className={styles.createButton}
					type="button"
					onClick={() => setComposerOpen(true)}
					aria-label="Create prayer"
				>
					<Icon icon="mdi:plus" />
					<span>Create prayer</span>
				</button>
			</header>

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

			<GroupFeed label="Group prayers">
				{prayers.length === 0 ? (
					<p className={styles.noPosts}>No prayers yet.</p>
				) : (
					prayers.map((prayer) => {
						const likeCount = prayerLikes.filter(
							(like) => like.prayer_id === prayer.id,
						).length;
						return (
							<GroupFeedCard
								key={prayer.id}
								authorName={prayer.author_display_name}
								createdAt={prayer.created_at}
								settingsLabel="Open prayer settings"
								settingsIcon={
									<Icon icon="material-symbols:settings-outline" />
								}
								onSettings={() => {
									setSelectedPrayerId(prayer.id);
									setSettingsMenuOpen(true);
								}}
								contentClassName={styles.prayerContent}
								actions={
									<>
										<button
											className={feedStyles.likeButton}
											type="button"
											onClick={() =>
												handleLikePrayer(prayer.id)
											}
											aria-label={`Like prayer (${likeCount} likes)`}
										>
											<Icon icon="mdi:thumb-up-outline" />
										</button>
										<p className={feedStyles.likeCount}>
											{likeCount}{" "}
											{likeCount === 1 ? "Like" : "Likes"}
										</p>
										<button
											className={feedStyles.commentButton}
											type="button"
											onClick={() => {
												setSelectedPrayerId(prayer.id);
												setCommentContainerOpen(true);
											}}
											aria-label="Open prayer comments"
										>
											<Icon icon="mdi:comment-outline" />
										</button>
									</>
								}
							>
								{prayer.content}
							</GroupFeedCard>
						);
					})
				)}
			</GroupFeed>

			<OptionsOverlay
				visible={commentContainerOpen}
				title="Comments"
				onClose={() => setCommentContainerOpen(false)}
			>
				<div className={styles.commentContainer}>
					<div className={styles.commentInputContainer}>
						<textarea
							className={styles.commentTextarea}
							placeholder="Write a comment..."
							value={newCommentContent}
							onChange={(e) =>
								setNewCommentContent(e.target.value)
							}
						/>
						<button
							className={styles.primaryButton}
							onClick={() => {
								if (selectedPrayerId) {
									handleCreateComment(
										selectedPrayerId,
										newCommentContent,
									);
									setNewCommentContent("");
								}
							}}
						>
							Post Comment
							<Icon icon="mdi:comment-outline" />
						</button>
					</div>
					<div className={styles.commentList}>
						{prayerComments
							.filter(
								(comment) =>
									comment.prayer_id === selectedPrayerId,
							)
							.map((comment) => (
								<div
									key={comment.id}
									className={styles.commentCard}
								>
									<p className={styles.commentAuthor}>
										{comment.author_display_name}
									</p>
									<p
										className={`${feedStyles.content} ${styles.commentContent}`}
									>
										{comment.content}
									</p>
									<p className={styles.commentTimestamp}>
										{new Date(
											comment.created_at,
										).toLocaleString()}
									</p>
								</div>
							))}
					</div>
				</div>
			</OptionsOverlay>

			<OptionsOverlay
				visible={settingsMenuOpen}
				title="Post Settings"
				onClose={() => setSettingsMenuOpen(false)}
			>
				<button
					className={styles.redButton}
					onClick={async () => {
						const res = await fetch(
							`/api/groups/${groupId}/prayers`,
							{
								method: "DELETE",
								headers: {
									"Content-Type": "application/json",
									Authorization: `Bearer ${localStorage.getItem("token")}`,
								},
								body: JSON.stringify({
									prayer_id: selectedPrayerId,
								}),
							},
						);
						if (res.ok) {
							setPrayers(
								prayers.filter(
									(prayer) => prayer.id !== selectedPrayerId,
								),
							);
							setSettingsMenuOpen(false);
						}
					}}
				>
					Delete
				</button>
			</OptionsOverlay>
		</main>
	);
}
