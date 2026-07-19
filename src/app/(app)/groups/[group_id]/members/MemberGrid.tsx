import { useState, useEffect } from "react";
import { Group, GroupMember } from "@/lib/Types";
import styles from "./MemberGrid.module.css";
export default function MemberGrid({ group }: { group: Group | null }) {
	const [members, setMembers] = useState<GroupMember[]>([]);
	const [loading, setLoading] = useState(true);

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
			<ul className={styles.memberList}>
				{members.map((member) => (
					<li key={member.id} className={styles.memberItem}>
						{member.display_name} - {member.role}
					</li>
				))}
			</ul>
		</div>
	);
}
