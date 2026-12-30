import Link from "next/link";
import styles from "./page.module.css";

interface GitHubCommit {
	sha: string;
	html_url: string;
	branch?: "master" | "development";
	parents: { sha: string }[];
	commit: {
		message: string;
		author: {
			name: string;
			date: string;
		};
	};
}

interface GitHubIssue {
	id: number;
	number: number;
	title: string;
	html_url: string;
	pull_request?: unknown;
	labels: {
		id: number;
		name: string;
		color: string;
	}[];
}

const API_BASE = "https://api.github.com/repos/AidenCastillo/UnityBible";

async function fetchBranchCommits(
	branch: "master" | "development",
): Promise<GitHubCommit[]> {
	try {
		const res = await fetch(
			`${API_BASE}/commits?sha=${branch}&per_page=5`,
			{
				headers: {
					Accept: "application/vnd.github.v3+json",
					"User-Agent": "Unity-Bible-App",
				},
				next: { revalidate: 3600 },
			},
		);

		if (!res.ok) return [];
		const data: GitHubCommit[] = await res.json();
		return data.map((commit) => ({ ...commit, branch }));
	} catch {
		return [];
	}
}

async function getCombinedCommits(): Promise<GitHubCommit[]> {
	const [masterCommits, devCommits] = await Promise.all([
		fetchBranchCommits("master"),
		fetchBranchCommits("development"),
	]);

	const commitMap = new Map<string, GitHubCommit>();
	for (const commit of [...masterCommits, ...devCommits]) {
		if (!commitMap.has(commit.sha)) {
			commitMap.set(commit.sha, commit);
		}
	}

	return Array.from(commitMap.values())
		.sort(
			(a, b) =>
				new Date(b.commit.author.date).getTime() -
				new Date(a.commit.author.date).getTime(),
		)
		.slice(0, 8);
}

async function getRoadmapIssues(): Promise<GitHubIssue[]> {
	try {
		const res = await fetch(`${API_BASE}/issues?state=open&per_page=6`, {
			headers: {
				Accept: "application/vnd.github.v3+json",
				"User-Agent": "Unity-Bible-App",
			},
			next: { revalidate: 3600 },
		});

		if (!res.ok) return [];
		const data: GitHubIssue[] = await res.json();
		return data.filter((item) => !item.pull_request);
	} catch {
		return [];
	}
}

export default async function RoadmapPage() {
	const [commits, issues] = await Promise.all([
		getCombinedCommits(),
		getRoadmapIssues(),
	]);

	const hasDevCommits = commits.some((c) => c.branch === "development");
	const hasMasterCommits = commits.some((c) => c.branch === "master");

	return (
		<div className={styles.container}>
			<header className={styles.header}>
				<h1 className={styles.logo}>
					<Link href="/">Unity Bible</Link>
				</h1>
				<nav className={styles.nav}>
					<Link href="/roadmap" className={styles.navLink}>
						Roadmap
					</Link>
					<Link href="/login" className={styles.navLink}>
						Login
					</Link>
					<Link href="/register" className={styles.navLink}>
						Register
					</Link>
				</nav>
			</header>

			<section className={styles.hero}>
				<h1 className={styles.heroTitle}>Unity Bible Roadmap</h1>
				<p className={styles.heroDescription}>
					Discover the future of the Unity Bible project and explore
					our upcoming features and plans for enhancing your Bible
					study experience.
				</p>
			</section>
			{/* Two-Track Git Merge Tree */}
			<section className={styles.commitSection}>
				<h2 className={styles.sectionTitle}>
					Recent Development Activity
				</h2>

				{commits.length > 0 ? (
					<>
						<div className={styles.graphLegend}>
							<span className={styles.legendItem}>
								<span className={styles.legendDotMaster} />
								master
							</span>
							<span className={styles.legendItem}>
								<span className={styles.legendDotDev} />
								development
							</span>
						</div>

						<ul className={styles.commitTree}>
							{commits.map((item, idx) => {
								const title =
									item.commit.message.split("\n")[0];
								const shortSha = item.sha.slice(0, 7);
								const date = new Date(
									item.commit.author.date,
								).toLocaleDateString("en-US", {
									month: "short",
									day: "numeric",
									year: "numeric",
								});

								const isMaster = item.branch === "master";
								const isMerge = item.parents.length > 1;
								const cx = isMaster ? 14 : 38;
								const isFirst = idx === 0;
								const isLast = idx === commits.length - 1;

								return (
									<li
										key={item.sha}
										className={styles.commitNode}
									>
										{/* SVG Branch Track Column */}
										<svg
											className={styles.graphSvg}
											viewBox="0 0 54 76"
											preserveAspectRatio="none"
											aria-hidden="true"
										>
											{/* Master track line (x=14) */}
											{hasMasterCommits && (
												<line
													x1="14"
													y1={
														isFirst && !isMaster
															? 24
															: 0
													}
													x2="14"
													y2={isLast ? 24 : 76}
													stroke="var(--first-color)"
													strokeWidth="2.5"
												/>
											)}

											{/* Development track line (x=38) */}
											{hasDevCommits && (
												<line
													x1="38"
													y1={isFirst ? 24 : 0}
													x2="38"
													y2={isLast ? 24 : 76}
													stroke="orange"
													strokeWidth="2.5"
												/>
											)}

											{/* Curved merge connector from development (x=38) into master (x=14) */}
											{isMerge && isMaster && (
												<path
													d="M 38 56 C 38 36, 14 42, 14 24"
													fill="none"
													stroke="#f5b942"
													strokeWidth="2.5"
													strokeDasharray="3 2"
												/>
											)}

											{/* Commit node dot */}
											<circle
												cx={cx}
												cy="24"
												r="6"
												fill={
													isMaster
														? "#ffffff"
														: "#a17725"
												}
												stroke={
													isMaster
														? "var(--first-color)"
														: "var(--fourth-color)"
												}
												strokeWidth="2.5"
											/>
										</svg>

										<div className={styles.commitContent}>
											<a
												href={item.html_url}
												target="_blank"
												rel="noopener noreferrer"
												className={styles.commitMessage}
											>
												{title}
											</a>
											<div className={styles.commitMeta}>
												<span
													className={`${styles.branchBadge} ${
														isMaster
															? styles.masterBadge
															: styles.devBadge
													}`}
												>
													{item.branch}
												</span>
												<code
													className={styles.commitSha}
												>
													{shortSha}
												</code>
												<span>
													by {item.commit.author.name}
												</span>
												<span>• {date}</span>
											</div>
										</div>
									</li>
								);
							})}
						</ul>
					</>
				) : (
					<p className={styles.description}>
						Unable to load recent commits right now. View live
						activity on{" "}
						<a
							href={`${API_BASE}/commits`}
							target="_blank"
							rel="noopener noreferrer"
						>
							GitHub
						</a>
						.
					</p>
				)}
			</section>

			{/* Upcoming Features (Backed by Live GitHub Issues) */}
			<section className={styles.roadmapSection}>
				<h2 className={styles.sectionTitle}>Upcoming Features</h2>
				{issues.length > 0 ? (
					<ul className={styles.featureList}>
						{issues.map((issue) => (
							<li key={issue.id} className={styles.featureItem}>
								<a
									href={issue.html_url}
									target="_blank"
									rel="noopener noreferrer"
									className={styles.issueLink}
								>
									<span className={styles.issueNumber}>
										#{issue.number}
									</span>
									<strong>{issue.title}</strong>
								</a>
								{issue.labels.length > 0 && (
									<div className={styles.labelGroup}>
										{issue.labels.map((label) => (
											<span
												key={label.id}
												className={styles.issueLabel}
											>
												{label.name}
											</span>
										))}
									</div>
								)}
							</li>
						))}
					</ul>
				) : (
					<ul className={styles.featureList}>
						<li className={styles.featureItem}>
							<strong>Offline Bible Reading:</strong> Access
							Scripture anywhere, even without an internet
							connection.
						</li>
						<li className={styles.featureItem}>
							<strong>Group Collaboration:</strong> Study together
							with shared notes, commentary, and discussions.
						</li>
						<li className={styles.featureItem}>
							<strong>Personal Notes:</strong> Write private
							reflections or share insights with your group.
						</li>
						<li className={styles.featureItem}>
							<strong>Shared Commentary:</strong> See what your
							group is learning and contribute your own insights.
						</li>
					</ul>
				)}
			</section>

			<section className={styles.githubSection}>
				<h2 className={styles.sectionTitle}>Contribute on GitHub</h2>
				<p className={styles.description}>
					We welcome contributions from the community! If you&apos;re
					interested in helping us improve Unity Bible, check out our
					GitHub repository. You can report issues, suggest new
					features, or even contribute code.
				</p>
				<Link
					href={API_BASE}
					target="_blank"
					rel="noopener noreferrer"
					className={styles.primaryButton}
				>
					Visit our GitHub repository
				</Link>
			</section>
		</div>
	);
}
