"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./page.module.css";
import { Icon } from "@iconify/react";
import { User, Settings } from "@/lib/Types";
import { loadUser } from "@/components/AuthProvider";
import OptionsOverlay from "@/components/OptionsOverlay";

function backButton(setOption: (option: string | null) => void) {
	return (
		<button
			className={styles.secondaryButton}
			onClick={() => setOption("main")}
		>
			Back
		</button>
	);
}

function renderSettingsOptions(
	option: string | null,
	setOption: (option: string | null) => void,
	handleSettingsChange: () => void,
	setUserData: (userData: User | null) => void,
	setDisplayName: (displayName: string) => void,
	setChurchName: (churchName: string) => void,
	setEmail: (email: string) => void,
	setPassword: (password: string) => void,
) {
	switch (option) {
		case "main":
			return (
				<div className={styles.settingsOptions}>
					<button
						className={styles.primaryButton}
						onClick={() => setOption("changeEmailPassword")}
					>
						Change Email/Password
					</button>
					<button
						className={styles.primaryButton}
						onClick={() => {
							setOption("changeDisplayName");
						}}
					>
						Change Display Name
					</button>
					<button
						className={styles.primaryButton}
						onClick={() => {
							setOption("changeChurchName");
						}}
					>
						Change Church Name
					</button>
				</div>
			);
		case "changeEmailPassword":
			return (
				<div className={styles.settingsOptions}>
					<h3>Change Email/Password</h3>
					<label>New Email</label>
					<input
						id="newEmail"
						className={styles.input}
						type="email"
						placeholder="Enter new email"
						onChange={(e) => setEmail(e.target.value)}
					/>
					<label>New Password</label>
					<input
						id="newPassword"
						className={styles.input}
						type="password"
						placeholder="Enter new password"
						onChange={(e) => setPassword(e.target.value)}
					/>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleSettingsChange();
						}}
					>
						Save Changes
					</button>
					{backButton(setOption)}
				</div>
			);
		case "changeDisplayName":
			return (
				<div className={styles.settingsOptions}>
					<h3>Change Display Name</h3>
					<label>New Display Name</label>
					<input
						id="newDisplayName"
						className={styles.input}
						type="text"
						placeholder="Enter new display name"
						onChange={(e) => setDisplayName(e.target.value)}
					/>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleSettingsChange();
						}}
					>
						Save Changes
					</button>
					{backButton(setOption)}
				</div>
			);
		case "changeChurchName":
			return (
				<div className={styles.settingsOptions}>
					<h3>Change Church Name</h3>
					<label>New Church Name</label>
					<input
						id="newChurchName"
						className={styles.input}
						type="text"
						placeholder="Enter new church name"
						onChange={(e) => setChurchName(e.target.value)}
					/>
					<button
						className={styles.primaryButton}
						onClick={() => {
							handleSettingsChange();
						}}
					>
						Save Changes
					</button>
					{backButton(setOption)}
				</div>
			);
		default:
			return null;
	}
}

export default function UserPage() {
	const [userData, setUserData] = useState<User | null>(null);
	const [loading, setLoading] = useState(true);
	const [currentUserId, setCurrentUserId] = useState<string | null>(null);
	const [settingsOptions, setSettingsOptions] = useState<string | null>(
		"main",
	);

	const [display_name, setDisplayName] = useState<string | undefined>(
		undefined,
	);
	const [church_name, setChurchName] = useState<string | undefined>(
		undefined,
	);
	const [email, setEmail] = useState<string | undefined>(undefined);
	const [password, setPassword] = useState<string | undefined>(undefined);

	const params = useParams();
	const userId = params.user_id;

	const [settingsOverlayVisible, setSettingsOverlayVisible] = useState(false);

	async function handleSettingsChange() {
		setLoading(true);
		if (!userId) return;

		const newSettings: Settings = {
			display_name: display_name,
			email: email,
			password: password,
			church_name: church_name,
		};

		console.log("Updating settings for user:", userId, newSettings);

		const res = await fetch(`/api/users?user_id=${userId}`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
			body: JSON.stringify(newSettings),
		});
		if (!res.ok) {
			console.error("Failed to update settings:", await res.text());
			setLoading(false);
			return;
		}

		setSettingsOverlayVisible(false);
		setLoading(false);
	}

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

		async function init() {
			const userData = await loadUser();
			if (userData) {
				setCurrentUserId(userData.id);
			}
		}

		init();
		fetchUserData();
	}, [userId, currentUserId, loading]);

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
						onClick={() => {
							setSettingsOverlayVisible(true);
							setSettingsOptions("main");
						}}
					>
						<Icon
							icon="material-symbols:settings-outline"
							className={styles.settingsIcon}
						/>
					</button>
					<OptionsOverlay
						visible={!!settingsOverlayVisible}
						title="Settings"
						onClose={() => setSettingsOverlayVisible(false)}
					>
						{renderSettingsOptions(
							settingsOptions,
							setSettingsOptions,
							handleSettingsChange,
							setUserData,
							setDisplayName,
							setChurchName,
							setEmail,
							setPassword,
						)}
					</OptionsOverlay>
				</div>
			)}
		</div>
	);
}
