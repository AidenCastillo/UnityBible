"use client";

import { useState } from "react";
import styles from "./page.module.css";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default function LoginPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const login = async () => {
		setLoading(true);
		setError("");

		try {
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
		<div className={styles.page}>
			<h1 className={styles.title}>Sign In</h1>

			<input
				type="email"
				placeholder="Email"
				className={styles.input}
				value={email}
				onChange={(e) => setEmail(e.target.value)}
			/>

			<input
				type="password"
				placeholder="Password"
				className={styles.input}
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
				className={styles.primaryButton}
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
