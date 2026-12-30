"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import styles from "./page.module.css";
import MemberGridStyles from "../members/MemberGrid.module.css";
import { Group, User } from "@/lib/Types";
import UserDetailsModal from "./UserDetailsModal";
import { loadUser } from "@/components/AuthProvider";

export default function GroupSettingsPage() {
	const params = useParams();
	const groupId = params.group_id;

	const [group, setGroup] = useState<Group | null>(null);
	const [members, setMembers] = useState<User[]>([]);
	const [user, setUser] = useState<User | null>(null);
	const [isAdmin, setIsAdmin] = useState(false);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState("");

	const [newName, setNewName] = useState("");
	const [newCode, setNewCode] = useState("");
	const [newDescription, setNewDescription] = useState("");

	const [selectedUser, setSelectedUser] = useState<User | null>(null);

	const isMounted = useRef(true);

	// Track mounted state on mount/unmount
	useEffect(() => {
		isMounted.current = true;
		return () => {
			isMounted.current = false;
		};
	}, []);

	// callback
	const load = useCallback(async () => {
		try {
			const userData = await loadUser();
			if (!userData) return;

			setUser(userData);
			if (userData.group) {
				const groupData = userData.group.find(
					(g: Group) => g.id === groupId,
				);
				if (groupData) {
					setGroup(groupData);
					setNewName(groupData.name);
					setNewCode(groupData.code);
					setNewDescription(groupData.description);
				}
			}

			const token = localStorage.getItem("token");
			const membersRes = await fetch(`/api/groups/${groupId}/members`, {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!membersRes.ok) {
				throw new Error(
					`Failed to fetch group members (${membersRes.status})`,
				);
			}
			const membersData = await membersRes.json();
			setMembers(membersData);
			for (const member of membersData) {
				if (member.id === userData.id && member.role === "admin") {
					setIsAdmin(true);
					break;
				}
			}
		} catch (error) {
			console.error("Failed to load group settings", error);
			setLoadError("Failed to load group settings. Please try again.");
		} finally {
			if (isMounted.current) {
				setLoading(false);
			}
		}
	}, [groupId]);

	// Load group + user
	useEffect(() => {
		void load();
	}, [load]);

	// Update group name
	async function updateName() {
		const token = localStorage.getItem("token");
		const res = await fetch(`/api/groups/${groupId}?name=${newName}`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
		});

		if (res.ok) {
			alert("Group name updated!");
		} else {
			alert("Failed to update name.");
		}
		if (isMounted.current) {
			await load(); // Refresh group data
		}
	}

	// Update group code
	async function updateCode() {
		const token = localStorage.getItem("token");
		const res = await fetch(`/api/groups/${groupId}?code=${newCode}`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
		});

		if (res.ok) {
			alert("Group code updated!");
		} else {
			alert("Failed to update code.");
		}
		if (isMounted.current) {
			await load(); // Refresh group data
		}
	}

	async function updateDescription() {
		const token = localStorage.getItem("token");
		const res = await fetch(
			`/api/groups/${groupId}?description=${newDescription}`,
			{
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
			},
		);

		if (res.ok) {
			alert("Group description updated!");
		} else {
			alert("Failed to update description.");
		}
		if (isMounted.current) {
			await load(); // Refresh group data
		}
	}

	if (loading) return <p>Loading...</p>;
	if (loadError) return <p>{loadError}</p>;
	if (!group) return <p>Group not found.</p>;
	if (!isAdmin) return <p>You do not have permission to view this page.</p>;

	return (
		<div className={styles.container}>
			<h1 className={styles.title}>Group Settings</h1>

			<div className={styles.section}>
				<h2>Group Info</h2>

				<label className={styles.label}>Group Name</label>
				<input
					className={styles.input}
					value={newName}
					onChange={(e) => setNewName(e.target.value)}
				/>
				<button className={styles.primaryButton} onClick={updateName}>
					Update Name
				</button>

				<label className={styles.label}>Group Code</label>
				<div className={styles.groupCodeContainer}>
					<input
						className={styles.input}
						value={newCode}
						onChange={(e) => setNewCode(e.target.value)}
					/>
					<button
						className={styles.generateCodeButton}
						onClick={() => {
							// Generate a random 6-character alphanumeric code
							const randomCode = Math.random()
								.toString(36)
								.substring(2, 8)
								.toUpperCase();
							setNewCode(randomCode);
						}}
					>
						Generate Code
					</button>
					<button
						className={styles.copyCodeButton}
						onClick={() => {
							navigator.clipboard.writeText(newCode);
							alert("Group code copied to clipboard!");
						}}
					>
						Copy Code
					</button>
				</div>
				<button className={styles.primaryButton} onClick={updateCode}>
					Update Code
				</button>

				<label className={styles.label}>Group Description</label>
				<textarea
					className={styles.textarea}
					value={newDescription}
					onChange={(e) => setNewDescription(e.target.value)}
				/>
				<button
					className={styles.primaryButton}
					onClick={updateDescription}
				>
					Update Description
				</button>
			</div>

			<div className={styles.section}>
				<div className={MemberGridStyles.memberGrid}>
					<h2 className={MemberGridStyles.memberGridTitle}>
						Members
					</h2>
					<p>Click on a member to view details.</p>
					<ul className={MemberGridStyles.memberList}>
						{members.map((member: User) => (
							<li
								key={member.id}
								className={MemberGridStyles.memberItem}
								onClick={() => setSelectedUser(member)}
							>
								{member.display_name} ({member.role})
							</li>
						))}
					</ul>
				</div>
			</div>

			<UserDetailsModal
				visible={!!selectedUser}
				user={selectedUser}
				onClose={() => setSelectedUser(null)}
			/>
		</div>
	);
}
