"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import FAB from "@/components/FAB";
import styles from "./page.module.css";

interface ResourceFile {
	id: string;
	name: string;
	type: "file" | "folder";
	parent_id: string | null;
	size?: number;
	created_at: string;
}

export default function GroupResourcesPage() {
	const params = useParams();
	const groupId = params.group_id;

	const [files, setFiles] = useState<ResourceFile[]>([]);
	const [currentFolder, setCurrentFolder] = useState<string | null>(null);
	const [breadcrumb, setBreadcrumb] = useState<
		{ id: string | null; name: string }[]
	>([{ id: null, name: "Resources" }]);

	const [uploadOpen, setUploadOpen] = useState(false);
	const [newFile, setNewFile] = useState<File | null>(null);
	const [loading, setLoading] = useState(true);

	const isMounted = useRef(true);

	// Track mounted state on mount/unmount
	useEffect(() => {
		isMounted.current = true;
		return () => {
			isMounted.current = false;
		};
	}, []);

	const load = useCallback(async () => {
		const res = await fetch(
			`/api/groups/${groupId}/resources?parent=${currentFolder || ""}`,
			{
				method: "GET",
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			},
		);
		if (res.ok) {
			const data = await res.json();
			setFiles(data);
		}
		if (isMounted.current) {
			setLoading(false);
		}
	}, [currentFolder, groupId]);

	useEffect(() => {
		function fetchData() {
			load();
		}
		fetchData();
	}, [load]);

	function openFolder(folder: ResourceFile) {
		setCurrentFolder(folder.id);
		setBreadcrumb((prev) => [
			...prev,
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

		await fetch(`/api/groups/${groupId}/resources/upload`, {
			method: "POST",
			body: formData,
			headers: {
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
		});

		setUploadOpen(false);
		setNewFile(null);
		load();
	}

	if (loading) return <p>Loading...</p>;

	return (
		<div className={styles.container}>
			<h1 className={styles.title}>Resources</h1>
			<p className={styles.subtitle}>Shared files for your group</p>

			{/* File Browser Box */}
			<div className={styles.browserBox}>
				{/* Breadcrumb */}
				<div className={styles.breadcrumb}>
					{breadcrumb.map((crumb, i) => (
						<span
							key={crumb.id || "root"}
							className={styles.breadcrumbItem}
							onClick={() => goToBreadcrumb(i)}
						>
							{crumb.name}
							{i < breadcrumb.length - 1 && " / "}
						</span>
					))}
				</div>

				<div className={styles.fileArea}>
					{files.length === 0 ? (
						<p className={styles.noFiles}>This folder is empty.</p>
					) : (
						files.map((file) => (
							<div
								key={file.id}
								className={styles.fileRow}
								onClick={() =>
									file.type === "folder" && openFolder(file)
								}
							>
								<div className={styles.fileIcon}>
									{file.type === "folder" ? "📁" : "📄"}
								</div>

								<div className={styles.fileInfo}>
									<p className={styles.fileName}>
										{file.name}
									</p>
									<p className={styles.fileMeta}>
										{new Date(
											file.created_at,
										).toLocaleString()}
									</p>
								</div>

								<div className={styles.fileActions}>
									<button className={styles.actionButton}>
										Rename
									</button>
									<button className={styles.actionButton}>
										Delete
									</button>
								</div>
							</div>
						))
					)}
				</div>
			</div>

			<FAB
				onClick={() => setUploadOpen(true)}
				icon="⬆"
				ariaLabel="Upload a resource"
			/>

			{uploadOpen && (
				<div className={styles.overlay}>
					<div className={styles.modal}>
						<h2>Upload File</h2>

						<input
							type="file"
							className={styles.fileInput}
							onChange={(e) =>
								setNewFile(e.target.files?.[0] || null)
							}
						/>

						<button
							className={styles.primaryButton}
							onClick={handleUpload}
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
		</div>
	);
}
