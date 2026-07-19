"use client";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Group, User } from "@/lib/Types";
import { loadUser } from "@/components/AuthProvider";
import MemberGrid from "./MemberGrid";

import styles from "./page.module.css";
export default function GroupMembersPage() {
	const [group, setGroup] = useState<Group | null>(null);
	const params = useParams();

	useEffect(() => {
		async function init() {
			const userData = await loadUser();
			if (userData && userData.group) {
				const groupData = userData.group.find(
					(g) => g.id === params.group_id,
				);
				if (groupData) {
					setGroup(groupData);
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
				<MemberGrid group={group} />
			</div>
		</div>
	);
}
