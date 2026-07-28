"use client";
import { useState, useEffect } from "react";
import { Group, GroupJoinRequest, GroupMember } from "@/lib/Types";
import styles from "./MemberGrid.module.css";
import { loadUser } from "@/components/AuthProvider";
import OptionsOverlay from "@/components/OptionsOverlay";
import MemberGridStyles from "./MemberGrid.module.css";

export default function RequestsGrid({
	group,
	current_user,
}: {
	group: Group | null;
	current_user: GroupMember | null;
}) {
	const [requests, setRequests] = useState<GroupJoinRequest[]>([]);
	const [loading, setLoading] = useState(true);
	const [selectedRequest, setSelectedRequest] =
		useState<GroupJoinRequest | null>(null);
	const [showRequestOptions, setShowRequestOptions] = useState(false);
	const [message, setMessage] = useState<string | null>(null);

	useEffect(() => {
		async function fetchRequests() {
			if (!group) return;
			// Fetch join requests
			const res = await fetch(`/api/groups/${group.id}/requests`, {
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});
			if (!res.ok) {
				console.error("Failed to fetch join requests");
				return;
			}
			const data = await res.json();
			setRequests(data);
			setLoading(false);
		}

		fetchRequests();
	}, [group]);

	function handleRequest(
		requestId: string,
		action: "approve" | "reject" | "reject_reapply",
	) {
		if (!group) return;
		fetch(
			`/api/groups/${group.id}/requests?id=${requestId}&action=${action}`,
			{
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			},
		)
			.then((res) => {
				if (!res.ok) {
					throw new Error("Failed to process request");
				}
				// Update the requests state to reflect the change
				setRequests((prevRequests) =>
					prevRequests.filter((req) => req.id !== requestId),
				);
				setMessage(`Request ${action}ed successfully.`);
			})
			.catch((err) => {
				console.error(err);
				setMessage("Failed to process request. Please try again.");
			});
	}

	if (loading) return <p>Loading...</p>;

	return (
		<div>
			{message && <p>{message}</p>}
			<div className={styles.section}>
				<div className={MemberGridStyles.memberGrid}>
					<h2 className={MemberGridStyles.memberGridTitle}>
						Join Requests
					</h2>
					<p>Click on a request to approve or reject it.</p>

					{requests.length === 0 ? (
						<p>No pending requests.</p>
					) : (
						<ul className={MemberGridStyles.memberList}>
							{requests.map((req: GroupJoinRequest) => (
								<li
									key={req.id}
									className={MemberGridStyles.memberItem}
									onClick={() => {
										setSelectedRequest(req);
										setShowRequestOptions(true);
									}}
								>
									{req.display_name} ({req.email})
								</li>
							))}
						</ul>
					)}
				</div>
			</div>
			<OptionsOverlay
				visible={showRequestOptions}
				title="Join Request"
				onClose={() => setShowRequestOptions(false)}
			>
				<div>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleRequest(selectedRequest!.id, "approve");
							setShowRequestOptions(false);
						}}
					>
						Approve
					</button>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleRequest(
								selectedRequest!.id,
								"reject_reapply",
							);
							setShowRequestOptions(false);
						}}
					>
						Reject but allow to reapply
					</button>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleRequest(selectedRequest!.id, "reject");
							setShowRequestOptions(false);
						}}
					>
						Reject
					</button>
				</div>
			</OptionsOverlay>
		</div>
	);
}
