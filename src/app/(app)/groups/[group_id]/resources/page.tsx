"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useParams } from "next/navigation";
import FAB from "@/components/FAB";
import styles from "./page.module.css";

interface ResourceFile {
	id: string;
	name: string;
	type: "file" | "folder";
	parent_id: string | null;
	size: number | null;
	mime_type: string | null;
	created_at: string;
}

interface MarkdownDocument {
	id: string | null;
	name: string;
	content: string;
}

async function responseError(response: Response) {
	try {
		const body = await response.json();
		if (typeof body.error === "string") return body.error;
	} catch {
		// Fall back to the HTTP status when the response is not JSON.
	}
	return `Request failed (${response.status})`;
}

export default function GroupResourcesPage() {
	const params = useParams();
	const groupId = String(params.group_id);
	const [files, setFiles] = useState<ResourceFile[]>([]);
	const [currentFolder, setCurrentFolder] = useState<string | null>(null);
	const [breadcrumb, setBreadcrumb] = useState<
		{ id: string | null; name: string }[]
	>([{ id: null, name: "Resources" }]);
	const [isLeader, setIsLeader] = useState(false);
	const [uploadOpen, setUploadOpen] = useState(false);
	const [newFile, setNewFile] = useState<File | null>(null);
	const [markdown, setMarkdown] = useState<MarkdownDocument | null>(null);
	const [editingMarkdown, setEditingMarkdown] = useState(false);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const isMounted = useRef(true);

	useEffect(() => {
		isMounted.current = true;
		return () => {
			isMounted.current = false;
		};
	}, []);

	const load = useCallback(async () => {
		try {
			const response = await fetch(
				`/api/groups/${groupId}/resources?parent=${currentFolder || ""}`,
				{
					headers: {
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (!response.ok) throw new Error(await responseError(response));
			const data: { files: ResourceFile[]; isLeader: boolean } =
				await response.json();
			if (isMounted.current) {
				setFiles(data.files);
				setIsLeader(data.isLeader);
				setError("");
			}
		} catch (cause) {
			if (isMounted.current) {
				setError(cause instanceof Error ? cause.message : "Unable to load resources");
			}
		} finally {
			if (isMounted.current) setLoading(false);
		}
	}, [currentFolder, groupId]);

	useEffect(() => {
		let active = true;
		fetch(
			`/api/groups/${groupId}/resources?parent=${currentFolder || ""}`,
			{
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			},
		)
			.then(async (response) => {
				if (!response.ok) throw new Error(await responseError(response));
				return (await response.json()) as {
					files: ResourceFile[];
					isLeader: boolean;
				};
			})
			.then((data) => {
				if (!active) return;
				setFiles(data.files);
				setIsLeader(data.isLeader);
				setError("");
			})
			.catch((cause: unknown) => {
				if (active) {
					setError(
						cause instanceof Error
							? cause.message
							: "Unable to load resources",
					);
				}
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
		};
	}, [currentFolder, groupId]);

	function openFolder(folder: ResourceFile) {
		setCurrentFolder(folder.id);
		setBreadcrumb((previous) => [
			...previous,
			{ id: folder.id, name: folder.name },
		]);
	}

	function goToBreadcrumb(index: number) {
		const target = breadcrumb[index];
		setCurrentFolder(target.id);
		setBreadcrumb(breadcrumb.slice(0, index + 1));
	}

	async function handleUpload() {
		if (!newFile) return;
		const formData = new FormData();
		formData.append("file", newFile);
		formData.append("parent", currentFolder || "");
		try {
			const response = await fetch(
				`/api/groups/${groupId}/resources/upload`,
				{
					method: "POST",
					body: formData,
					headers: {
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (!response.ok) throw new Error(await responseError(response));
			setUploadOpen(false);
			setNewFile(null);
			await load();
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : "Unable to upload file");
		}
	}

	async function openMarkdown(file: ResourceFile) {
		try {
			const response = await fetch(
				`/api/groups/${groupId}/resources/${file.id}`,
				{
					headers: {
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (!response.ok) throw new Error(await responseError(response));
			const document: MarkdownDocument = await response.json();
			setMarkdown(document);
			setEditingMarkdown(false);
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : "Unable to open Markdown");
		}
	}

	async function downloadPdf(file: ResourceFile) {
		try {
			const response = await fetch(
				`/api/groups/${groupId}/resources/${file.id}`,
				{
					headers: {
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (!response.ok) throw new Error(await responseError(response));
			const objectUrl = URL.createObjectURL(await response.blob());
			const link = document.createElement("a");
			link.href = objectUrl;
			link.download = file.name;
			link.click();
			window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : "Unable to download PDF");
		}
	}

	async function saveMarkdown() {
		if (!markdown) return;
		const url = markdown.id
			? `/api/groups/${groupId}/resources/${markdown.id}`
			: `/api/groups/${groupId}/resources`;
		try {
			const response = await fetch(url, {
				method: markdown.id ? "PUT" : "POST",
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify(
					markdown.id
						? { name: markdown.name, content: markdown.content }
						: {
								name: markdown.name,
								type: "markdown",
								content: markdown.content,
								parent_id: currentFolder,
							},
				),
			});
			if (!response.ok) throw new Error(await responseError(response));
			setMarkdown(null);
			setEditingMarkdown(false);
			await load();
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : "Unable to save Markdown");
		}
	}

	async function renameResource(file: ResourceFile) {
		const name = window.prompt("Enter a new name", file.name);
		if (!name || name === file.name) return;
		try {
			const response = await fetch(
				`/api/groups/${groupId}/resources/${file.id}`,
				{
					method: "PUT",
					headers: {
						Authorization: `Bearer ${localStorage.getItem("token")}`,
						"Content-Type": "application/json",
					},
					body: JSON.stringify({ name }),
				},
			);
			if (!response.ok) throw new Error(await responseError(response));
			await load();
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : "Unable to rename resource");
		}
	}

	async function deleteResource(file: ResourceFile) {
		if (!window.confirm(`Delete "${file.name}"?`)) return;
		try {
			const response = await fetch(
				`/api/groups/${groupId}/resources/${file.id}`,
				{
					method: "DELETE",
					headers: {
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
				},
			);
			if (!response.ok) throw new Error(await responseError(response));
			await load();
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : "Unable to delete resource");
		}
	}

	function createFolder() {
		const name = window.prompt("Name this folder");
		if (!name) return;
		void (async () => {
			try {
				const response = await fetch(`/api/groups/${groupId}/resources`, {
					method: "POST",
					headers: {
						Authorization: `Bearer ${localStorage.getItem("token")}`,
						"Content-Type": "application/json",
					},
					body: JSON.stringify({
						name,
						type: "folder",
						parent_id: currentFolder,
					}),
				});
				if (!response.ok) throw new Error(await responseError(response));
				await load();
			} catch (cause) {
				setError(cause instanceof Error ? cause.message : "Unable to create folder");
			}
		})();
	}

	if (loading) return <p>Loading...</p>;

	return (
		<div className={styles.container}>
			<h1 className={styles.title}>Resources</h1>
			<p className={styles.subtitle}>Shared files for your group</p>

			{error && <p className={styles.error} role="alert">{error}</p>}

			<div className={styles.browserBox}>
				<div className={styles.browserHeader}>
					<div className={styles.breadcrumb}>
						{breadcrumb.map((crumb, index) => (
							<span
								key={crumb.id || "root"}
								className={styles.breadcrumbItem}
								onClick={() => goToBreadcrumb(index)}
							>
								{crumb.name}
								{index < breadcrumb.length - 1 && " / "}
							</span>
						))}
					</div>
					{isLeader && (
						<div className={styles.leaderActions}>
							<button
								className={styles.actionButton}
								onClick={() => {
									setMarkdown({
										id: null,
										name: "Untitled.md",
										content: "",
									});
									setEditingMarkdown(true);
								}}
							>
								New Markdown
							</button>
							<button className={styles.actionButton} onClick={createFolder}>
								New Folder
							</button>
						</div>
					)}
				</div>

				<div className={styles.fileArea}>
					{files.length === 0 ? (
						<p className={styles.noFiles}>This folder is empty.</p>
					) : (
						files.map((file) => (
							<div
								key={file.id}
								className={styles.fileRow}
								onClick={() => file.type === "folder" && openFolder(file)}
							>
								<div className={styles.fileIcon}>
									{file.type === "folder"
										? "📁"
										: file.mime_type === "application/pdf"
											? "📕"
											: "📄"}
								</div>
								<div className={styles.fileInfo}>
									<p className={styles.fileName}>{file.name}</p>
									<p className={styles.fileMeta}>
										{new Date(file.created_at).toLocaleString()}
										{file.size !== null &&
											` · ${(file.size / 1024).toFixed(1)} KB`}
									</p>
								</div>
								<div className={styles.fileActions}>
									{file.type === "file" && (
										<button
											className={styles.actionButton}
											onClick={(event) => {
												event.stopPropagation();
												if (file.mime_type === "text/markdown") {
													void openMarkdown(file);
												} else {
													void downloadPdf(file);
												}
											}}
										>
											{file.mime_type === "text/markdown"
												? "View"
												: "Download"}
										</button>
									)}
									{isLeader && (
										<>
											<button
												className={styles.actionButton}
												onClick={(event) => {
													event.stopPropagation();
													void renameResource(file);
												}}
											>
												Rename
											</button>
											<button
												className={styles.actionButton}
												onClick={(event) => {
													event.stopPropagation();
													void deleteResource(file);
												}}
											>
												Delete
											</button>
										</>
									)}
								</div>
							</div>
						))
					)}
				</div>
			</div>

			{isLeader && (
				<FAB
					onClick={() => setUploadOpen(true)}
					icon="⬆"
					ariaLabel="Upload a PDF or Markdown resource"
				/>
			)}

			{uploadOpen && (
				<div className={styles.overlay}>
					<div className={styles.modal}>
						<h2>Upload PDF or Markdown</h2>
						<input
							type="file"
							accept=".pdf,.md,application/pdf,text/markdown"
							className={styles.fileInput}
							onChange={(event) =>
								setNewFile(event.target.files?.[0] || null)
							}
						/>
						<button
							className={styles.primaryButton}
							onClick={() => void handleUpload()}
							disabled={!newFile}
						>
							Upload
						</button>
						<button
							className={styles.closeButton}
							onClick={() => setUploadOpen(false)}
						>
							Cancel
						</button>
					</div>
				</div>
			)}

			{markdown && (
				<div className={styles.overlay}>
					<div className={`${styles.modal} ${styles.markdownModal}`}>
						{editingMarkdown ? (
							<>
								<h2>{markdown.id ? "Edit Markdown" : "New Markdown"}</h2>
								<label className={styles.editorLabel}>
									File name
									<input
										className={styles.nameInput}
										value={markdown.name}
										onChange={(event) =>
											setMarkdown({ ...markdown, name: event.target.value })
										}
									/>
								</label>
								<label className={styles.editorLabel}>
									Markdown
									<textarea
										className={styles.markdownEditor}
										value={markdown.content}
										onChange={(event) =>
											setMarkdown({ ...markdown, content: event.target.value })
										}
									/>
								</label>
								<button
									className={styles.primaryButton}
									onClick={() => void saveMarkdown()}
								>
									Save
								</button>
							</>
						) : (
							<>
								<h2>{markdown.name}</h2>
								<div className={styles.markdownContent}>
									<ReactMarkdown>{markdown.content}</ReactMarkdown>
								</div>
								{isLeader && (
									<button
										className={styles.primaryButton}
										onClick={() => setEditingMarkdown(true)}
									>
										Edit
									</button>
								)}
							</>
						)}
						<button
							className={styles.closeButton}
							onClick={() => {
								setMarkdown(null);
								setEditingMarkdown(false);
							}}
						>
							Close
						</button>
					</div>
				</div>
			)}
		</div>
	);
}
