"use client";
import { useState, useEffect } from "react";
import { Group, GroupMember, User } from "@/lib/Types";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import styles from "./page.module.css";
import { useParams } from "next/navigation";
import { loadUser } from "@/components/AuthProvider";
import {
	GroupNavigationCard,
	GroupNavigationGrid,
} from "@/components/groups/GroupNavigationCards";

export default function GroupPage() {
	const [group, setGroup] = useState<Group | null>(null);
	const [loading, setLoading] = useState(true);
	const [user, setUser] = useState<User | null>(null);
	const [isAdmin, setIsAdmin] = useState(false);

	const params = useParams();

	useEffect(() => {
		async function init() {
			const userData = await loadUser();
			if (!userData) {
				setLoading(false);
				return;
			}
			setUser(userData);
			if (userData.group) {
				const groupData = userData.group.find(
					(g: Group) => g.id === params.group_id,
				);
				if (groupData) {
					setGroup(groupData);
				}
			}

			setLoading(false);
		}

		init();
	}, [params]);

	useEffect(() => {
		async function checkAdmin() {
			if (!user || !group) return;
			const res = await fetch(`/api/groups/${group.id}/members`, {
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});

			if (!res.ok) {
				console.error("Failed to fetch group members");
				return;
			}

			const members = await res.json();
			const currentUser = members.find(
				(member: GroupMember) => member.id === user.id,
			);
			setIsAdmin(!!currentUser && currentUser.role === "admin");
		}

		checkAdmin();
	}, [user, group]);

	if (loading) return <p>Loading...</p>;
	if (!group) return <p>Group not found.</p>;

	return (
		<div className={styles.container}>
			<h1 className={styles.title}>{group.name}</h1>
			<p className={styles.description}>{group.description}</p>
			<p className={styles.subtitle}>Group Code: {group.code}</p>
			<GroupNavigationGrid>
				{isAdmin && (
					<GroupNavigationCard
						href={`/groups/${group.id}/settings`}
						title="Group Settings"
						description="Manage your group settings here."
					/>
				)}
				<GroupNavigationCard
					href={`/groups/${group.id}/members`}
					title="Group Members"
					description="View and manage group members."
				/>
				<GroupNavigationCard
					href={`/groups/${group.id}/posts`}
					title="Group Posts"
					description="View and create posts in the group."
				/>
				<GroupNavigationCard
					href={`/groups/${group.id}/prayers`}
					title="Group Prayers"
					description="View and manage group prayers."
				/>
				<GroupNavigationCard
					href={`/groups/${group.id}/events`}
					title="Group Events"
					description="View and manage group events."
				/>
				<GroupNavigationCard
					href={`/groups/${group.id}/resources`}
					title="Group Resources"
					description="View and manage group resources."
				/>
			</GroupNavigationGrid>
		</div>
	);
}
