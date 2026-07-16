"use client";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Group, User } from "@/lib/Types";
import GroupCalendar from "./GroupCalendar";

export default function GroupEventsPage() {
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

	return (
		<div>
			<h1>Group Events Page</h1>
			<GroupCalendar group={group} user={user} />
		</div>
	);
}
