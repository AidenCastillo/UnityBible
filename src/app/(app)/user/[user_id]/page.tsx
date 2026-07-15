"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./page.module.css";
import { Icon } from "@iconify/react";
import { User } from "@/lib/Types";

export default function UserPage() {
	const [userData, setUserData] = useState<User | null>(null);
	const [loading, setLoading] = useState(true);
	const [currentUserId, setCurrentUserId] = useState<string | null>(null);

	const params = useParams();
	const userId = params.user_id;

	function handleSettingsClick() {}

	useEffect(() => {
		// fetch user data from params
		async function fetchUserData() {
			const res = await fetch(`/api/users?user_id=${userId}`, {
				method: "GET",
				headers: {
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
			});
			const data = await res.json();
			setUserData(data);
			console.log("Fetched user data:", data);
			setLoading(false);
		}

		async function fetchCurrentUserId() {
			const token = localStorage.getItem("token");
			if (!token) {
				setCurrentUserId(null);
				return;
			}
			const res = await fetch("/api/auth/me", {
				method: "GET",
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});
			if (res.ok) {
				const data = await res.json();
				setCurrentUserId(data.id);
			} else {
				setCurrentUserId(null);
			}
		}
		fetchUserData();
		fetchCurrentUserId();
	}, [userId, currentUserId]);

	if (loading || !userData) {
		return <p>Loading...</p>;
	}

	return (
		<div>
			<div className={styles.userDetails}>
				<div className={styles.userHeader}>
					<h1>{userData.display_name}</h1>
					<div className={styles.profilePicture}>
						<Icon
							icon="mdi:account-circle"
							className={styles.profileIcon}
						/>
					</div>
				</div>
				<div className={styles.darkCard}>
					<div className={styles.churchIcon}></div>
					<div className={styles.churchInfo}>
						{userData.church_name ? (
							<p>
								<strong>Church:</strong> {userData.church_name}
							</p>
						) : (
							<p>
								<strong>Church:</strong> Not specified
							</p>
						)}
					</div>
				</div>
			</div>
			{userData.id === currentUserId && (
				<div className={styles.userActions}>
					<button
						className={styles.blankButton}
						onClick={() => alert("Pray button clicked!")}
					>
						<Icon
							icon="fa7-solid:praying-hands"
							className={styles.prayerIcon}
						/>
						<span className={styles.prayerText}>Pray</span>
					</button>
					<button
						className={styles.blankButton}
						onClick={handleSettingsClick}
					>
						<Icon
							icon="material-symbols:settings-outline"
							className={styles.settingsIcon}
						/>
					</button>
				</div>
			)}
		</div>
	);
}
