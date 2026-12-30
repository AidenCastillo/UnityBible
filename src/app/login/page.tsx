"use client";

import { useState } from "react";
import styles from "./page.module.css";
import authStyles from "@/components/AuthForm.module.css";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const login = async () => {
		setLoading(true);
		setError("");

		try {
			if (!supabase) {
				const response = await fetch("/api/auth/login", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ email, password }),
				});
				const data = await response.json();
				if (!response.ok) {
					setError(data.error || "Login failed");
					setLoading(false);
					return;
				}
				localStorage.setItem("token", data.token);
				window.location.href = "/home";
				return;
			}

			const { data, error: authError } =
				await supabase.auth.signInWithPassword({
					email: email,
					password: password,
				});

			if (authError) {
				setError(authError.message || "Login failed");
				setLoading(false);
				return;
			}

			if (data?.session) {
				localStorage.setItem("token", data.session.access_token);
			}

			// Redirect to app
			window.location.href = "/home";
		} catch (err) {
			setError("Something went wrong");
		}

		setLoading(false);
	};

	return (
		<div className={authStyles.page}>
			<h1 className={authStyles.title}>Sign In</h1>

			<input
				type="email"
				placeholder="Email"
				className={authStyles.input}
				value={email}
				onChange={(e) => setEmail(e.target.value)}
			/>

			<input
				type="password"
				placeholder="Password"
				className={authStyles.input}
				value={password}
				onChange={(e) => setPassword(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === "Enter") {
						login();
					}
				}}
			/>

			{error && <p className={styles.error}>{error}</p>}

			<button
				onClick={login}
				className={authStyles.primaryButton}
				disabled={loading}
			>
				{loading ? "Signing in..." : "Sign In"}
			</button>

			<p className={styles.registerText}>
				{"Don't have an account?"}{" "}
				<a href="/register" className={styles.signupLink}>
					Sign Up
				</a>
			</p>
		</div>
	);
}
