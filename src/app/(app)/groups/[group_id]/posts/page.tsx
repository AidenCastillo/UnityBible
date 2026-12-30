"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { useParams } from "next/navigation";
import MarkdownContent from "@/components/MarkdownContent";
import OptionsOverlay from "@/components/OptionsOverlay";
import { loadUser } from "@/components/AuthProvider";
import type {
	Group,
	GroupPost,
	GroupPostComment,
	GroupPostLike,
	GroupPostPoll,
	User,
} from "@/lib/Types";
import styles from "./page.module.css";

type ComposerMode = "post" | "poll";

function GroupPoll({
	poll,
	disabled,
	onVote,
}: {
	poll: GroupPostPoll;
	disabled: boolean;
	onVote: (optionIndex: number) => void;
}) {
	const totalVotes = poll.options.reduce((total, option) => total + option.votes, 0);

	return (
		<section className={styles.poll} aria-label="Group poll">
			<h2 className={styles.pollQuestion}>{poll.question}</h2>
			{poll.options.map((option, optionIndex) => {
				const percentage = totalVotes
					? Math.round((option.votes / totalVotes) * 100)
					: 0;
				const selected = poll.myVote === optionIndex;
				return (
					<button
						className={`${styles.pollOption} ${selected ? styles.selectedPollOption : ""}`}
						key={optionIndex}
						type="button"
						onClick={() => onVote(optionIndex)}
						disabled={disabled}
						aria-pressed={selected}
					>
						<span className={styles.pollOptionLabel}>
							<span>{option.label}</span>
							<span>{percentage}% · {option.votes}</span>
						</span>
						<span className={styles.pollTrack} aria-hidden="true">
							<span
								className={styles.pollBar}
								style={{ width: `${percentage}%` }}
							/>
						</span>
					</button>
				);
			})}
			<p className={styles.pollSummary} aria-live="polite">
				{totalVotes} votes
				{poll.myVote !== null &&
					" · Your vote is in. Select another option to change it."}
			</p>
		</section>
	);
}

export default function GroupPostsPage() {
	const params = useParams();
	const routeGroupId = params.group_id;
	const groupId = Array.isArray(routeGroupId)
		? routeGroupId[0] || ""
		: routeGroupId || "";
	const groupPath = `/api/groups/${encodeURIComponent(groupId)}`;

	const [posts, setPosts] = useState<GroupPost[]>([]);
	const [postComments, setPostComments] = useState<GroupPostComment[]>([]);
	const [postLikes, setPostLikes] = useState<GroupPostLike[]>([]);
	const [group, setGroup] = useState<Group | null>(null);
	const [user, setUser] = useState<User | null>(null);
	const [composerOpen, setComposerOpen] = useState(false);
	const [composerMode, setComposerMode] = useState<ComposerMode>("post");
	const [commentComposerOpen, setCommentComposerOpen] = useState(false);
	const [newPost, setNewPost] = useState("");
	const [pollQuestion, setPollQuestion] = useState("");
	const [pollOptions, setPollOptions] = useState(["", ""]);
	const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
	const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
	const [loading, setLoading] = useState(true);
	const [posting, setPosting] = useState(false);
	const [votingPostId, setVotingPostId] = useState<string | null>(null);
	const [newCommentContent, setNewCommentContent] = useState("");
	const [error, setError] = useState("");
	const [composerError, setComposerError] = useState("");

	const loadPosts = useCallback(async () => {
		const response = await fetch(`${groupPath}/posts`, {
			headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
		});
		if (!response.ok) throw new Error("Could not load group posts.");
		setPosts((await response.json()) as GroupPost[]);
	}, [groupPath]);

	useEffect(() => {
		async function loadPage() {
			try {
				const [groupResponse, loadedUser] = await Promise.all([
					fetch(groupPath),
					loadUser(),
				]);
				if (groupResponse.ok) setGroup((await groupResponse.json()) as Group);
				if (loadedUser) setUser(loadedUser as User);
				await loadPosts();
			} catch (loadError) {
				setError(
					loadError instanceof Error
						? loadError.message
						: "Could not load group posts.",
				);
			} finally {
				setLoading(false);
			}
		}

		void loadPage();
	}, [groupPath, loadPosts]);

	useEffect(() => {
		if (!commentComposerOpen || !selectedPostId) return;
		const postId = selectedPostId;
		const controller = new AbortController();
		async function loadComments() {
			try {
				const response = await fetch(
					`${groupPath}/posts/${encodeURIComponent(postId)}/comment`,
					{
						headers: {
							Authorization: `Bearer ${localStorage.getItem("token")}`,
						},
						signal: controller.signal,
					},
				);
				if (!response.ok) throw new Error("Could not load post comments.");
				const comments = (await response.json()) as GroupPostComment[];
				setPostComments((current) => [
					...current.filter((comment) => comment.post_id !== postId),
					...comments,
				]);
			} catch (loadError) {
				if (loadError instanceof DOMException && loadError.name === "AbortError") {
					return;
				}
				setError(
					loadError instanceof Error
						? loadError.message
						: "Could not load post comments.",
				);
			}
		}

		void loadComments();
		return () => controller.abort();
	}, [commentComposerOpen, groupPath, selectedPostId]);

	async function handleCreatePost(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setComposerError("");
		const content = newPost.trim();
		const options = pollOptions.map((option) => option.trim());
		if (composerMode === "post" && !content) {
			setComposerError("Write something before sharing your post.");
			return;
		}
		if (
			composerMode === "poll" &&
			(!pollQuestion.trim() ||
				options.length < 2 ||
				options.some((option) => !option) ||
				new Set(options.map((option) => option.toLowerCase())).size !==
					options.length)
		) {
			setComposerError("Add a question and at least two distinct poll options.");
			return;
		}

		setPosting(true);
		try {
			const response = await fetch(`${groupPath}/posts`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
				body: JSON.stringify({
					content,
					poll:
						composerMode === "poll"
							? { question: pollQuestion.trim(), options }
							: null,
				}),
			});
			const result = (await response.json().catch(() => null)) as
				| { error?: string }
				| null;
			if (!response.ok) {
				throw new Error(result?.error || "Could not create your post.");
			}
			const createdPost = result as GroupPost;
			setPosts((current) => [createdPost, ...current]);
			setNewPost("");
			setPollQuestion("");
			setPollOptions(["", ""]);
			setComposerOpen(false);
		} catch (createError) {
			setComposerError(
				createError instanceof Error
					? createError.message
					: "Could not create your post.",
			);
		} finally {
			setPosting(false);
		}
	}

	async function handleLikePost(postId: string) {
		const existingLike = postLikes.find((like) => like.post_id === postId);
		try {
			const response = await fetch(
				`${groupPath}/posts/${encodeURIComponent(postId)}/like`,
				{
					method: existingLike ? "DELETE" : "POST",
					headers: {
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (!response.ok) throw new Error("Could not update your like.");
			if (existingLike) {
				setPostLikes((current) =>
					current.filter((like) => like.post_id !== postId),
				);
			} else {
				const newLike = (await response.json()) as GroupPostLike;
				setPostLikes((current) => [...current, newLike]);
			}
		} catch (likeError) {
			setError(
				likeError instanceof Error ? likeError.message : "Could not update your like.",
			);
		}
	}

	async function handleVote(postId: string, optionIndex: number) {
		setVotingPostId(postId);
		setError("");
		try {
			const response = await fetch(
				`${groupPath}/posts/${encodeURIComponent(postId)}/poll`,
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
					body: JSON.stringify({ optionIndex }),
				},
			);
			const result = (await response.json().catch(() => null)) as
				| { error?: string }
				| null;
			if (!response.ok) {
				throw new Error(result?.error || "Could not save your vote.");
			}
			await loadPosts();
		} catch (voteError) {
			setError(
				voteError instanceof Error ? voteError.message : "Could not save your vote.",
			);
		} finally {
			setVotingPostId(null);
		}
	}

	async function handleCreateComment(postId: string) {
		const content = newCommentContent.trim();
		if (!content) return;
		try {
			const response = await fetch(
				`${groupPath}/posts/${encodeURIComponent(postId)}/comment`,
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
			if (!response.ok) throw new Error("Could not post your comment.");
			const newComment = (await response.json()) as GroupPostComment;
			setPostComments((current) => [...current, newComment]);
			setNewCommentContent("");
		} catch (commentError) {
			setError(
				commentError instanceof Error
					? commentError.message
					: "Could not post your comment.",
			);
		}
	}

	async function handleDeletePost() {
		if (!selectedPostId) return;
		try {
			const response = await fetch(`${groupPath}/posts`, {
				method: "DELETE",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
				body: JSON.stringify({ post_id: selectedPostId }),
			});
			if (!response.ok) throw new Error("You cannot delete this post.");
			setPosts((current) => current.filter((post) => post.id !== selectedPostId));
			setSettingsMenuOpen(false);
		} catch (deleteError) {
			setError(
				deleteError instanceof Error
					? deleteError.message
					: "Could not delete the post.",
			);
		}
	}

	function closeComposer() {
		setComposerOpen(false);
		setComposerError("");
	}

	if (loading) {
		return <div className={styles.loading}>Loading group posts…</div>;
	}

	return (
		<main className={styles.container}>
			<header className={styles.pageHeader}>
				<div>
					<p className={styles.eyebrow}>Group conversation</p>
					<h1 className={styles.title}>Posts</h1>
					{group && <p className={styles.groupName}>{group.name}</p>}
				</div>
				<button
					className={styles.createButton}
					type="button"
					onClick={() => setComposerOpen(true)}
				>
					<Icon icon="mdi:plus" />
					<span>Create post</span>
				</button>
			</header>

			{error && (
				<p className={styles.errorMessage} role="alert">
					{error}
				</p>
			)}

			<OptionsOverlay
				visible={composerOpen}
				title="Share with your group"
				onClose={closeComposer}
			>
				<form className={styles.composerForm} onSubmit={handleCreatePost}>
					<div className={styles.composerTabs} role="tablist" aria-label="Post type">
						<button
							className={`${styles.composerTab} ${composerMode === "post" ? styles.activeTab : ""}`}
							type="button"
							role="tab"
							aria-selected={composerMode === "post"}
							onClick={() => setComposerMode("post")}
						>
							Post
						</button>
						<button
							className={`${styles.composerTab} ${composerMode === "poll" ? styles.activeTab : ""}`}
							type="button"
							role="tab"
							aria-selected={composerMode === "poll"}
							onClick={() => setComposerMode("poll")}
						>
							Poll
						</button>
					</div>

					{composerMode === "poll" && (
						<>
							<label className={styles.fieldLabel} htmlFor="poll-question">
								Poll question
							</label>
							<input
								id="poll-question"
								className={styles.textInput}
								value={pollQuestion}
								onChange={(event) => setPollQuestion(event.target.value)}
								maxLength={250}
								placeholder="What would you like the group to decide?"
								required
							/>
							<div className={styles.optionEditor}>
								{pollOptions.map((option, index) => (
									<div className={styles.optionRow} key={index}>
										<input
											className={styles.textInput}
											value={option}
											onChange={(event) =>
												setPollOptions((current) =>
													current.map((value, valueIndex) =>
														valueIndex === index
															? event.target.value
															: value,
													),
												)
											}
											maxLength={120}
											placeholder={`Option ${index + 1}`}
											aria-label={`Poll option ${index + 1}`}
											required
										/>
										{pollOptions.length > 2 && (
											<button
												className={styles.removeOption}
												type="button"
												onClick={() =>
													setPollOptions((current) =>
														current.filter(
															(_, valueIndex) => valueIndex !== index,
														),
													)
												}
												aria-label={`Remove option ${index + 1}`}
											>
												<Icon icon="mdi:close" />
											</button>
										)}
									</div>
								))}
								{pollOptions.length < 6 && (
									<button
										className={styles.addOption}
										type="button"
										onClick={() =>
											setPollOptions((current) => [...current, ""])
										}
									>
										<Icon icon="mdi:plus" />
										Add option
									</button>
								)}
							</div>
						</>
					)}

					<label className={styles.fieldLabel} htmlFor="post-content">
						{composerMode === "poll" ? "Add context (optional)" : "Your post"}
					</label>
					<textarea
						id="post-content"
						className={styles.textarea}
						placeholder={
							composerMode === "poll"
								? "Add a note to go with your poll…"
								: "Share an update, question, or encouragement…"
						}
						value={newPost}
						onChange={(event) => setNewPost(event.target.value)}
						maxLength={5000}
						rows={6}
						required={composerMode === "post"}
					/>
					<p className={styles.markdownHint}>
						Markdown works here: **bold**, *italic*, and [links](https://example.com).
					</p>
					{composerError && (
						<p className={styles.errorMessage} role="alert">
							{composerError}
						</p>
					)}
					<div className={styles.formActions}>
						<button
							className={styles.secondaryButton}
							type="button"
							onClick={closeComposer}
							disabled={posting}
						>
							Cancel
						</button>
						<button className={styles.primaryButton} type="submit" disabled={posting}>
							{posting ? "Sharing…" : composerMode === "poll" ? "Create poll" : "Share post"}
						</button>
					</div>
				</form>
			</OptionsOverlay>

			<OptionsOverlay
				visible={settingsMenuOpen}
				title="Post settings"
				onClose={() => setSettingsMenuOpen(false)}
			>
				<p className={styles.settingsDescription}>
					Only the post author or a group admin can remove this post.
				</p>
				<button
					className={styles.dangerButton}
					type="button"
					onClick={handleDeletePost}
				>
					Delete post
				</button>
			</OptionsOverlay>

			<OptionsOverlay
				visible={commentComposerOpen}
				title="Comments"
				onClose={() => setCommentComposerOpen(false)}
			>
				<div className={styles.commentContainer}>
					{selectedPostId && (
						<form
							className={styles.commentForm}
							onSubmit={(event) => {
								event.preventDefault();
								void handleCreateComment(selectedPostId);
							}}
						>
							<textarea
								className={styles.commentTextarea}
								placeholder="Write a comment…"
								value={newCommentContent}
								onChange={(event) => setNewCommentContent(event.target.value)}
								maxLength={2000}
								rows={3}
							/>
							<button
								className={styles.primaryButton}
								type="submit"
								disabled={!newCommentContent.trim()}
							>
								Post comment
								<Icon icon="mdi:comment-outline" />
							</button>
						</form>
					)}
					<div className={styles.commentList}>
						{postComments
							.filter((comment) => comment.post_id === selectedPostId)
							.map((comment) => (
								<article key={comment.id} className={styles.commentCard}>
									<div className={styles.commentHeader}>
										<p className={styles.commentAuthor}>
											{comment.author_display_name}
										</p>
										<time className={styles.commentTimestamp}>
											{new Date(comment.created_at).toLocaleString()}
										</time>
									</div>
									<div className={styles.commentContent}>
										<MarkdownContent text={comment.content} groupId={groupId} />
									</div>
								</article>
							))}
					</div>
				</div>
			</OptionsOverlay>

			<section className={styles.feed} aria-label="Group posts">
				{posts.length === 0 ? (
					<div className={styles.emptyState}>
						<Icon icon="mdi:message-text-outline" />
						<h2>No posts yet</h2>
						<p>Start the conversation with your group.</p>
					</div>
				) : (
					posts.map((post) => (
						<article className={styles.postCard} id={`post-${post.id}`} key={post.id}>
							<header className={styles.postHeader}>
								<div className={styles.avatar} aria-hidden="true">
									{post.author_display_name?.charAt(0).toUpperCase() || "?"}
								</div>
								<div className={styles.authorDetails}>
									<p className={styles.authorName}>{post.author_display_name}</p>
									<time className={styles.timestamp} dateTime={post.created_at}>
										{new Date(post.created_at).toLocaleString()}
									</time>
								</div>
								<button
									className={styles.settingsButton}
									type="button"
									onClick={() => {
										setSelectedPostId(post.id);
										setSettingsMenuOpen(true);
									}}
									aria-label="Open post settings"
								>
									<Icon icon="material-symbols:more-vert" />
								</button>
							</header>

							{post.content && (
								<div className={styles.postContent}>
									<MarkdownContent text={post.content} groupId={groupId} />
								</div>
							)}

							{post.poll && (
								<GroupPoll
									poll={post.poll}
									disabled={votingPostId === post.id}
									onVote={(optionIndex) => void handleVote(post.id, optionIndex)}
								/>
							)}

							<footer className={styles.actions}>
								<button
									className={styles.actionButton}
									type="button"
									onClick={() => void handleLikePost(post.id)}
								>
									<Icon icon="mdi:thumb-up-outline" />
									<span>
										{postLikes.filter((like) => like.post_id === post.id).length}
									</span>
								</button>
								<button
									className={styles.actionButton}
									type="button"
									onClick={() => {
										setSelectedPostId(post.id);
										setCommentComposerOpen(true);
									}}
								>
									<Icon icon="mdi:comment-outline" />
									<span>Comment</span>
								</button>
								<button
									className={styles.actionButton}
									type="button"
									onClick={async () => {
										try {
											await navigator.clipboard.writeText(
												`${window.location.origin}${window.location.pathname}#post-${post.id}`,
											);
											setError("Post link copied.");
										} catch {
											setError("Could not copy the post link.");
										}
									}}
								>
									<Icon icon="mdi:link-variant" />
									<span>Copy link</span>
								</button>
							</footer>
						</article>
					))
				)}
			</section>
		</main>
	);
}
