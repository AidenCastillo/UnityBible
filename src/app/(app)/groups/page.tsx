import styles from "./page.module.css";
import {
	GroupNavigationCard,
	GroupNavigationGrid,
} from "@/components/groups/GroupNavigationCards";
import GroupList from "./GroupList";

export default function GroupsPage() {
	return (
		<div className={styles.container}>
			<h1 className={styles.title}>Groups</h1>
			<p className={styles.subtitle}>Manage your groups here.</p>
			<GroupNavigationGrid>
				<GroupNavigationCard
					href="/groups/create"
					title="Create a Group"
					description="Start a new group and invite members."
				/>
				<GroupNavigationCard
					href="/groups/join"
					title="Join a Group"
					description="Enter a group code to join an existing group."
				/>
			</GroupNavigationGrid>
			<div className={styles.groupList}>
				<div className={styles.groupListHeader}>
					<h2>Your Groups</h2>
				</div>
				<GroupList />
			</div>
		</div>
	);
}
