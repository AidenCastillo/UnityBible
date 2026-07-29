"use client";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Group, User } from "@/lib/Types";
import GroupCalendar from "./GroupCalendar";
import { loadUser } from "@/components/AuthProvider";

export default function GroupEventsPage() {
	const [group, setGroup] = useState<Group | null>(null);
	const [user, setUser] = useState<User | null>(null);

	const params = useParams();

	useEffect(() => {
		async function init() {
			const userData = await loadUser();
			if (userData) {
				setUser(userData);
			}

			if (userData.group) {
				const groupData = userData.group.find(
					(g: Group) => g.id === params.group_id,
				);
				if (groupData) {
					setGroup(groupData);
				}
			}
		}

		init();
	}, [params]);

	return (
		<div>
			<h1>Group Events Page</h1>
			<GroupCalendar group={group} user={user} />
		</div>
	);
}
