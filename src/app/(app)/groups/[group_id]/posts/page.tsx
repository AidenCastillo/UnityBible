"use client";

import {
	GroupPost,
	GroupPostLike,
	GroupPostComment,
	Group,
	User,
} from "@/lib/Types";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./page.module.css";
import { Icon } from "@iconify/react";
import OptionsOverlay from "@/components/OptionsOverlay";

export default function GroupPostsPage() {
	const params = useParams();
	const groupId = params.group_id;

	const [posts, setPosts] = useState<GroupPost[]>([]);
	const [postComments, setPostComments] = useState<GroupPostComment[]>([]);
	const [postLikes, setPostLikes] = useState<GroupPostLike[]>([]);
	const [group, setGroup] = useState<Group | null>(null);
	const [user, setUser] = useState<User | null>(null);
	const [composerOpen, setComposerOpen] = useState(false);
	const [commentComposerOpen, setCommentComposerOpen] =
		useState<boolean>(false);
	const [newPost, setNewPost] = useState("");
	const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
	const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
	const [loading, setLoading] = useState(true);
	const [newCommentContent, setNewCommentContent] = useState("");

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

	async function handleLikePost(postId: string) {
		const existingLike = postLikes.find((like) => like.post_id === postId);
		if (existingLike) {
			// Unlike
			const res = await fetch(
				`/api/groups/${groupId}/posts/${postId}/like`,
				{
					method: "DELETE",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (res.ok) {
				setPostLikes((prevLikes) =>
					prevLikes.filter((like) => like.post_id !== postId),
				);
			}
		} else {
			// Like
			const res = await fetch(
				`/api/groups/${groupId}/posts/${postId}/like`,
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (res.ok) {
				const newLike: GroupPostLike = await res.json();

				setPostLikes((prevLikes) => [...prevLikes, newLike]);
			}
		}
	}

	async function handleCreateComment(postId: string, content: string) {
		const res = await fetch(
			`/api/groups/${groupId}/posts/${postId}/comment`,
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
			const newComment: GroupPostComment = await res.json();
			setPostComments((prevComments) => [...prevComments, newComment]);
		}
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

			<OptionsOverlay
				visible={commentComposerOpen}
				title="Comments"
				onClose={() => setCommentComposerOpen(false)}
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
								if (selectedPostId) {
									handleCreateComment(
										selectedPostId,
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
						{postComments
							.filter(
								(comment) => comment.post_id === selectedPostId,
							)
							.map((comment) => (
								<div
									key={comment.id}
									className={styles.commentCard}
								>
									<p className={styles.commentAuthor}>
										{comment.author_display_name}
									</p>
									<p className={styles.commentContent}>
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
								<button
									className={styles.actionButton}
									onClick={() => handleLikePost(post.id)}
								>
									<Icon icon="mdi:thumb-up-outline" />
								</button>
								<p className={styles.likeCount}>
									{
										postLikes.filter(
											(like) => like.post_id === post.id,
										).length
									}{" "}
									{postLikes.filter(
										(like) => like.post_id === post.id,
									).length === 1
										? "Like"
										: "Likes"}
								</p>
								<button
									className={styles.actionButton}
									onClick={() => {
										setSelectedPostId(post.id);
										setCommentComposerOpen(true);
									}}
								>
									<Icon icon="mdi:comment-outline" />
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
