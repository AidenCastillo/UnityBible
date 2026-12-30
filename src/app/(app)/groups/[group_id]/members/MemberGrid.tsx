import { useState, useEffect } from "react";
import { Group, GroupMember, User } from "@/lib/Types";
import styles from "./MemberGrid.module.css";
import { loadUser } from "@/components/AuthProvider";
import OptionsOverlay from "@/components/OptionsOverlay";
export default function MemberGrid({
	group,
	current_user,
}: {
	group: Group | null;
	current_user: GroupMember | null;
}) {
	const [members, setMembers] = useState<GroupMember[]>([]);
	const [loading, setLoading] = useState(true);
	const [selectedMember, setSelectedMember] = useState<GroupMember | null>(
		null,
	);
	const [showMemberOptions, setShowMemberOptions] = useState(false);
	const [message, setMessage] = useState<string | null>(null);

	async function handleRoleChange(memberId: string, role: string) {
		if (role !== "admin" && role !== "member") {
			console.error(
				"Invalid role specified. Must be 'admin' or 'member'.",
			);
			return;
		}
		if (!group) return;
		const res = await fetch(`/api/groups/${group.id}/members`, {
			method: "PATCH",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
			body: JSON.stringify({ userId: memberId, role: role }),
		});
		setMessage(null);

		if (!res.ok) {
			setMessage("Failed to change member role. Please try again.");
			console.error("Failed to change member role:", await res.json());
			return;
		}
		// Update the members state to reflect the change
		setMessage(`Successfully changed role to ${role}.`);
		setMembers((prevMembers) =>
			prevMembers.map((member) =>
				member.id === memberId ? { ...member, role: role } : member,
			),
		);
	}

	async function handleRemoveMember(memberId: string) {
		if (!group) return;

		const res = await fetch(`/api/groups/${group.id}/members`, {
			method: "DELETE",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
			body: JSON.stringify({ userId: memberId }),
		});

		if (!res.ok) {
			setMessage("Failed to remove member. Please try again.");
			console.error("Failed to remove member:", await res.json());
			return;
		}
		// Update the members state to reflect the change
		setMessage("Successfully removed member.");
		setMembers((prevMembers) =>
			prevMembers.filter((member) => member.id !== memberId),
		);
	}

	useEffect(() => {
		async function fetchMembers() {
			if (!group) return;

			const res = await fetch(`/api/groups/${group.id}/members`, {
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});

			if (!res.ok) {
				console.error("Failed to fetch group members");
				return;
			}

			const membersData = await res.json();
			setMembers(membersData);
			setLoading(false);
		}

		fetchMembers();
	}, [group]);

	if (loading) return <p>Loading members...</p>;
	return (
		<div className={styles.memberGrid}>
			<h2 className={styles.subTitle}>Members</h2>
			{current_user && current_user.role === "admin" && (
				<p className={styles.adminNote}>
					You are an admin. Click on a member to manage their role.
				</p>
			)}
			{message && (
				<div className={styles.messageContainer}>
					<p className={styles.message}>{message}</p>
				</div>
			)}
			<ul className={styles.memberList}>
				{members.map((member) => (
					<li
						key={member.id}
						className={styles.memberItem}
						onClick={() => {
							if (current_user && current_user.id === member.id) {
								console.log(
									"Current user clicked on their own member item, ignoring.",
								);
								return;
							}
							if (current_user && current_user.role !== "admin") {
								console.log(
									"Current user is not an admin, ignoring member item click.",
								);
								return;
							}
							setSelectedMember(member);
							setShowMemberOptions(true);
						}}
					>
						{member.display_name} - {member.role}
					</li>
				))}
			</ul>
			<OptionsOverlay
				visible={showMemberOptions}
				title="Member Options"
				onClose={() => setShowMemberOptions(false)}
			>
				<div className={styles.container}>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleRoleChange(selectedMember!.id, "admin");
							setShowMemberOptions(false);
						}}
					>
						Promote to Admin
					</button>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleRoleChange(selectedMember!.id, "member");
							setShowMemberOptions(false);
						}}
					>
						Demote to Member
					</button>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleRemoveMember(selectedMember!.id);
							setShowMemberOptions(false);
						}}
					>
						Remove Member
					</button>
				</div>
			</OptionsOverlay>
		</div>
	);
}
