"use client";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Group, GroupMember } from "@/lib/Types";
import { loadUser } from "@/components/AuthProvider";
import MemberGrid from "./MemberGrid";
import RequestsGrid from "./RequestsGrid";

import styles from "./page.module.css";
export default function GroupMembersPage() {
	const [member, setMember] = useState<GroupMember | null>(null);
	const [group, setGroup] = useState<Group | null>(null);
	const params = useParams();

	useEffect(() => {
		async function init() {
			const userData = await loadUser();
			if (userData) {
				if (userData.group) {
					const groupData = userData.group.find(
						(g: Group) => g.id === params.group_id,
					);
					if (groupData) {
						setGroup(groupData);
						fetch(`/api/groups/${params.group_id}/members`, {
							headers: {
								Authorization: `Bearer ${localStorage.getItem("token")}`,
							},
						})
							.then((res) => res.json())
							.then((members: GroupMember[]) => {
								const currentMember = members.find(
									(m) => m.id === userData.id,
								);
								if (currentMember) {
									setMember(currentMember);
								}
							})
							.catch((err) => {
								console.error(
									"Failed to fetch group members:",
									err,
								);
							});
					}
				}
			}
		}

		init();
	}, [params]);

	return (
		<div className={styles.container}>
			<h1 className={styles.title}>Group Members</h1>
			<p className={styles.subtitle}>List of members in the group.</p>

			<div className={styles.cardGrid}>
				<MemberGrid group={group} current_user={member} />
			</div>

			<div className={styles.cardGrid}>
				<RequestsGrid group={group} current_user={member} />
			</div>
		</div>
	);
}
