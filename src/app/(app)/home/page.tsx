"use client";

import { useEffect, useState } from "react";
import LogoutButton from "@/components/LogoutButton";
import {
	GroupNavigationCard,
	GroupNavigationGrid,
} from "@/components/groups/GroupNavigationCards";
import { Group } from "@/lib/Types";
import styles from "./page.module.css";
import { loadUser } from "@/components/AuthProvider";

export default function HomePage() {
	const [user, setUser] = useState(null);
	const [group, setGroup] = useState<Group | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		async function getUserData() {
			const userData = await loadUser();
			if (userData) {
				setUser(userData);
				setGroup(userData.group);
			}
			setLoading(false);
		}

		getUserData();
	}, []);

	if (loading) return <p>Loading...</p>;

	return (
		<div className={styles.page}>
			<h1 className={styles.title}>Welcome back</h1>
			<>
				{/* if no group, show join option */}
				{!group && (
					<div>
						<div className={styles.subtitle}>
							You are not part of a group yet. Join or create a
							group to get started.
						</div>
						<GroupNavigationGrid>
							<GroupNavigationCard
								href="/groups/join"
								title="Join a Group"
								description="Enter a group code to join an existing group."
							/>
							<GroupNavigationCard
								href="/groups/create"
								title="Create a Group"
								description="Start a new group and invite others to join."
							/>
						</GroupNavigationGrid>
					</div>
				)}

				<GroupNavigationGrid>
					<GroupNavigationCard
						href="/bible"
						title="Bible"
						description="Read offline anytime"
					/>
					{/* <GroupNavigationCard
						href="/notes"
						title="Notes"
						description="Share thoughts with your group"
					/> */}
					{/* <GroupNavigationCard
						href="/prayers"
						title="Prayers"
						description="Pray together"
					/> */}
					{/* <GroupNavigationCard
						href="/discussion"
						title="Discussion"
						description="Group conversations"
					/> */}
					{/* <GroupNavigationCard
						href="/verses"
						title="Verse Links"
						description="Cross‑reference scripture"
					/> */}
					<GroupNavigationCard
						href="/roadmap"
						title="UnityBible"
						description="Discover new content"
					/>
				</GroupNavigationGrid>
			</>

			<LogoutButton />
		</div>
	);
}
