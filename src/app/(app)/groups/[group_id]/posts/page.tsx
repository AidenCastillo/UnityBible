"use client";

import { GroupPost, Group, User } from "@/lib/Types";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./page.module.css";
import { Icon } from "@iconify/react";
import OptionsOverlay from "@/components/OptionsOverlay";

export default function GroupPostsPage() {
	const params = useParams();
	const groupId = params.group_id;

	const [posts, setPosts] = useState<GroupPost[]>([]);
	const [group, setGroup] = useState<Group | null>(null);
	const [user, setUser] = useState<User | null>(null);
	const [composerOpen, setComposerOpen] = useState(false);
	const [newPost, setNewPost] = useState("");
	const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
	const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
	const [loading, setLoading] = useState(true);

	function handleCreatePost() {
		if (!newPost.trim()) return;

		fetch(`/api/groups/${groupId}/posts`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
			body: JSON.stringify({ content: newPost }),
		})
			.then((res) => {
				if (!res.ok) throw new Error("Failed to create post");
				return res.json();
			})
			.then((createdPost: GroupPost) => {
				setPosts((prevPosts) => [createdPost, ...prevPosts]);
				setNewPost("");
				setComposerOpen(false);
			})
			.catch((err) => {
				console.error(err);
				alert("Failed to create post");
			});
	}

	/* Load group */
	useEffect(() => {
		async function fetchGroup() {
			const res = await fetch(`/api/groups/${groupId}`);
			if (res.ok) setGroup(await res.json());
		}
		fetchGroup();
	}, [groupId]);

	/* Load user */
	useEffect(() => {
		async function fetchUser() {
			const res = await fetch(`/api/users/${user?.id}`, {
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});
			if (res.ok) setUser(await res.json());
		}
		fetchUser();
		console.log("Fetching user data for user ID:", user?.id);
	}, []);

	/* Load posts */
	useEffect(() => {
		async function fetchPosts() {
			const res = await fetch(`/api/groups/${groupId}/posts`, {
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});
			if (res.ok) setPosts(await res.json());
			setLoading(false);
		}
		fetchPosts();
	}, [groupId]);

	if (loading) {
		return <div className={styles.loading}>Loading...</div>;
	}

	return (
		<div className={styles.container}>
			<h1 className={styles.title}>Group Posts</h1>
			{group && <h2 className={styles.groupName}>{group.name}</h2>}
			<button
				className={styles.fab}
				onClick={() => setComposerOpen(true)}
			>
				✎
			</button>

			<OptionsOverlay
				visible={composerOpen}
				title="Create Post"
				onClose={() => setComposerOpen(false)}
			>
				<textarea
					className={styles.textarea}
					placeholder="Write something..."
					value={newPost}
					onChange={(e) => setNewPost(e.target.value)}
				/>

				<button
					className={styles.primaryButton}
					onClick={handleCreatePost}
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

			<OptionsOverlay
				visible={settingsMenuOpen}
				title="Post Settings"
				onClose={() => setSettingsMenuOpen(false)}
			>
				<button
					className={styles.redButton}
					onClick={async () => {
						const res = await fetch(
							`/api/groups/${groupId}/posts`,
							{
								method: "DELETE",
								headers: {
									"Content-Type": "application/json",
									Authorization: `Bearer ${localStorage.getItem("token")}`,
								},
								body: JSON.stringify({
									post_id: selectedPostId,
								}),
							},
						);
						if (res.ok) {
							setPosts(
								posts.filter(
									(post) => post.id !== selectedPostId,
								),
							);
							setSettingsMenuOpen(false);
						}
					}}
				>
					Delete
				</button>
			</OptionsOverlay>

			<div className={styles.feed}>
				{posts.length === 0 ? (
					<p className={styles.noPosts}>No posts yet.</p>
				) : (
					posts.map((post) => (
						<div key={post.id} className={styles.postCard}>
							<div className={styles.postHeader}>
								<div className={styles.avatar}></div>
								<div>
									<p className={styles.authorName}>
										{post.author_display_name}
									</p>
									<p className={styles.timestamp}>
										{new Date(
											post.created_at,
										).toLocaleString()}
									</p>
								</div>
								{/* Opens the settings screen to handle messages */}
								<button
									className={styles.settingsButton}
									onClick={() => {
										setSelectedPostId(post.id);
										setSettingsMenuOpen(true);
									}}
								>
									<Icon icon="material-symbols:settings-outline" />
								</button>
							</div>

							<p className={styles.postContent}>{post.content}</p>

							<div className={styles.actions}>
								<button className={styles.actionButton}>
									👍 Like
								</button>
								<button className={styles.actionButton}>
									💬 Comment
								</button>
								<button className={styles.actionButton}>
									↗ Share
								</button>
							</div>
						</div>
					))
				)}
			</div>
		</div>
	);
}
