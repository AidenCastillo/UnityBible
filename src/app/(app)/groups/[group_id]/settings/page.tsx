"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import styles from "./page.module.css";
import MemberGridStyles from "../members/MemberGrid.module.css";
import { User } from "@/lib/Types";
import UserDetailsModal from "./UserDetailsModal";
import { loadUser } from "@/components/AuthProvider";
import OptionsOverlay from "@/components/OptionsOverlay";

interface GroupJoinRequest {
	id: string;
	display_name: string;
	email: string;
	user_id: string;
	group_id: string;
	status: "pending" | "approved" | "rejected";
	created_at: string;
}

export default function GroupSettingsPage() {
	const params = useParams();
	const groupId = params.group_id;

	const [group, setGroup] = useState(null);
	const [members, setMembers] = useState<User[]>([]);
	const [user, setUser] = useState<User | null>(null);
	const [isAdmin, setIsAdmin] = useState(false);
	const [loading, setLoading] = useState(true);

	const [newName, setNewName] = useState("");
	const [newCode, setNewCode] = useState("");
	const [requests, setRequests] = useState<GroupJoinRequest[]>([]);
	const [newDescription, setNewDescription] = useState("");

	const [selectedUser, setSelectedUser] = useState<User | null>(null);
	const [selectedJoinRequest, setSelectedJoinRequest] =
		useState<GroupJoinRequest | null>(null);
	const [showJoinRequestModal, setShowJoinRequestModal] = useState(false);

	async function load() {
		const userData = await loadUser();
		if (!userData) {
			setLoading(false);
			return;
		}
		setUser(userData);
		if (userData.group) {
			const groupData = userData.group.find((g) => g.id === groupId);
			if (groupData) {
				setGroup(groupData);
				setNewName(groupData.name);
				setNewCode(groupData.code);
				setNewDescription(groupData.description);
			}
		}

		const token = localStorage.getItem("token");
		// Fetch members to check admin role
		const membersRes = await fetch(`/api/groups/${groupId}/members`, {
			headers: { Authorization: `Bearer ${token}` },
		});
		if (membersRes.ok) {
			const membersData = await membersRes.json();
			setMembers(membersData);
			for (const member of membersData) {
				console.log("Member:", member);
				if (member.id === userData.id && member.role === "admin") {
					setIsAdmin(true);
					break;
				}
			}
		}

		// Fetch join requests
		const reqRes = await fetch(`/api/groups/${groupId}/requests`, {
			headers: { Authorization: `Bearer ${token}` },
		});
		if (reqRes.ok) {
			const reqData = await reqRes.json();
			console.log("Join requests:", reqData);
			setRequests(reqData);
		}

		setLoading(false);
	}
	// Load group + user
	useEffect(() => {
		load();
	}, [groupId, selectedUser]);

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
		await load(); // Refresh group data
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
		await load(); // Refresh group data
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
		await load(); // Refresh group data
	}

	// Approve / reject join requests
	async function handleRequest(
		id: string,
		action: "approve" | "reject" | "reject_reapply",
	) {
		const token = localStorage.getItem("token");
		const res = await fetch(
			`/api/groups/${groupId}/requests?id=${id}&action=${action}`,
			{
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
			},
		);

		if (res.ok) {
			setRequests((req) => req.filter((r) => r.id !== id));
		} else {
			alert("Failed to update request.");
		}
		await load(); // Refresh group data
	}

	if (loading) return <p>Loading...</p>;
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
				<input
					className={styles.input}
					value={newCode}
					onChange={(e) => setNewCode(e.target.value)}
				/>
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
						{members.map((member: any) => (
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

			<div className={styles.section}>
				<div className={MemberGridStyles.memberGrid}>
					<h2 className={MemberGridStyles.memberGridTitle}>
						Join Requests
					</h2>
					<p>Click on a request to approve or reject it.</p>

					{requests.length === 0 ? (
						<p>No pending requests.</p>
					) : (
						<ul className={MemberGridStyles.memberList}>
							{requests.map((req: GroupJoinRequest) => (
								<li
									key={req.id}
									className={MemberGridStyles.memberItem}
									onClick={() => {
										setSelectedJoinRequest(req);
										setShowJoinRequestModal(true);
									}}
								>
									{req.display_name} ({req.email})
								</li>
							))}
						</ul>
					)}
				</div>
			</div>

			<OptionsOverlay
				visible={showJoinRequestModal}
				title="Join Request"
				onClose={() => setShowJoinRequestModal(false)}
			>
				<div>
					<button
						className={styles.primaryButton}
						onClick={() =>
							handleRequest(selectedJoinRequest!.id, "approve")
						}
					>
						Approve
					</button>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleRequest(
								selectedJoinRequest!.id,
								"reject_reapply",
							);
							setShowJoinRequestModal(false);
						}}
					>
						Reject but allow to reapply
					</button>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleRequest(selectedJoinRequest!.id, "reject");
							setShowJoinRequestModal(false);
						}}
					>
						Reject
					</button>
				</div>
			</OptionsOverlay>
		</div>
	);
}
