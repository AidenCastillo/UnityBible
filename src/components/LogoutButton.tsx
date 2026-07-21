"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
	const router = useRouter();

	const logout = async () => {
		localStorage.removeItem("token");
		localStorage.removeItem("userData");
		router.replace("/login");
	};

	return (
		<button
			onClick={logout}
			style={{
				backgroundColor: "var(--first-color)",
				color: "var(--fourth-color)",
				padding: "0.5rem 1rem",
				borderRadius: "4px",
				border: "none",
				cursor: "pointer",
			}}
		>
			Logout
		</button>
	);
}
