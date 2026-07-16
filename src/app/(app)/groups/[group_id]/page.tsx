"use client";
import { useState, useEffect } from "react";
import { Group, GroupMember, User } from "@/lib/Types";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import styles from "./page.module.css";
import { useParams } from "next/navigation";

export default function GroupPage() {
	const [group, setGroup] = useState<Group | null>(null);
	const [loading, setLoading] = useState(true);
	const [user, setUser] = useState<User | null>(null);
	const [isAdmin, setIsAdmin] = useState(false);

	const params = useParams();

	useEffect(() => {
		async function fetchGroup() {
			const guid = params.group_id;
			const res = await fetch(`/api/groups/${guid}`, {
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});

			if (!res.ok) {
				setLoading(false);
				return;
			}
			const data = await res.json();
			setGroup(data);
			setLoading(false);
		}

		async function fetchUser() {
			const token = localStorage.getItem("token");
			if (!token) {
				window.location.href = "/login";
				return;
			}
			const res = await fetch("/api/auth/me", {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});
			if (!res.ok) {
				localStorage.removeItem("token");
				window.location.href = "/login";
				return;
			}
			const data = await res.json();
			setUser(data);
		}

		fetchGroup();
		fetchUser();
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
			<div className={styles.cardGrid}>
				{isAdmin && (
					<a
						href={`/groups/${group.id}/settings`}
						className={styles.card}
					>
						<h3>Group Settings</h3>
						<p>Manage your group settings here.</p>
					</a>
				)}
				<a href={`/groups/${group.id}/members`} className={styles.card}>
					<h3>Group Members</h3>
					<p>View and manage group members.</p>
				</a>
				<a href={`/groups/${group.id}/posts`} className={styles.card}>
					<h3>Group Posts</h3>
					<p>View and create posts in the group.</p>
				</a>
				<a href={`/groups/${group.id}/prayers`} className={styles.card}>
					<h3>Group Prayers</h3>
					<p>View and manage group prayers.</p>
				</a>
				<a href={`/groups/${group.id}/events`} className={styles.card}>
					<h3>Group Events</h3>
					<p>View and manage group events.</p>
				</a>
				<a
					href={`/groups/${group.id}/resources`}
					className={styles.card}
				>
					<h3>Group Resources</h3>
					<p>View and manage group resources.</p>
				</a>
			</div>
		</div>
	);
}
