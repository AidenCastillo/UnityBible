"use client";
import { useState, useEffect } from "react";
import { Group, GroupEvent, User } from "@/lib/Types";
import styles from "./GroupCalendar.module.css";

export default function GroupCalendar({
	group,
	user,
}: {
	group: Group | null;
	user: User | null;
}) {
	const [events, setEvents] = useState<GroupEvent[]>([]);
	const [loading, setLoading] = useState(false);

	// Calendar state
	const [currentDate, setCurrentDate] = useState(new Date());

	// Fetch events
	useEffect(() => {
		if (!group) return;

		async function fetchEvents() {
			setLoading(true);
			try {
				if (!group) return;
				const res = await fetch(
					`/api/groups/${group.id}/events?start_date=${new Date(
						currentDate.getFullYear(),
						currentDate.getMonth(),
						1,
					).toISOString()}&end_date=${new Date(
						currentDate.getFullYear(),
						currentDate.getMonth() + 1,
						0,
					).toISOString()}`,
					{
						method: "GET",
						headers: {
							Authorization: `Bearer ${localStorage.getItem("token")}`,
						},
					},
				);
				const data = await res.json();
				setEvents(data.events || []);
			} catch (err) {
				console.error("Failed to load events:", err);
			}
			setLoading(false);
		}

		fetchEvents();
	}, [group]);

	// Helpers
	const month = currentDate.getMonth();
	const year = currentDate.getFullYear();

	const firstDayOfMonth = new Date(year, month, 1);
	const lastDayOfMonth = new Date(year, month + 1, 0);

	const firstWeekday = firstDayOfMonth.getDay(); // 0 = Sun
	const daysInMonth = lastDayOfMonth.getDate();

	// Build calendar grid
	const calendarDays: (Date | null)[] = [];

	// Empty cells before the first day
	for (let i = 0; i < firstWeekday; i++) {
		calendarDays.push(null);
	}

	// Actual days
	for (let day = 1; day <= daysInMonth; day++) {
		calendarDays.push(new Date(year, month, day));
	}

	// Month navigation
	function goToPrevMonth() {
		setCurrentDate(new Date(year, month - 1, 1));
	}

	function goToNextMonth() {
		setCurrentDate(new Date(year, month + 1, 1));
	}

	function createEvent() {
		if (!group) return;
		const title = prompt("Enter event title:");
		if (!title) return;

		const description = prompt("Enter event description:");
		if (!description) return;

		// const start_time = prompt("Enter start time (YYYY-MM-DDTHH:MM):"); // ISO 8601 format
		// Hardcode start_time to current date and time for testing
		const start_time = new Date().toISOString();
		if (!start_time) return;

		// const end_time = prompt("Enter end time (YYYY-MM-DDTHH:MM):");
		const end_time = new Date(
			new Date().getTime() + 60 * 60 * 1000,
		).toISOString(); // 1 hour later
		if (!end_time) return;

		fetch(`/api/groups/${group.id}/events`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
			body: JSON.stringify({ title, description, start_time, end_time }),
		})
			.then((res) => res.json())
			.then((data) => {
				if (data.error) {
					alert("Error creating event: " + data.error);
				} else {
					setEvents((prev) => [...prev, data]);
				}
			})
			.catch((err) => {
				console.error("Failed to create event:", err);
				alert("Failed to create event.");
			});
	}

	if (loading || !group) {
		return (
			<div>
				<h2>Group Calendar</h2>
				<p>Loading events...</p>
			</div>
		);
	}

	return (
		<div>
			<h2>Group Calendar</h2>

			<div className={styles.calendar}>
				<button
					onClick={createEvent}
					className={styles.createEventButton}
				>
					Create Event
				</button>
				<div className={styles.calendarHeader}>
					<div className={styles.navRow}>
						<button
							onClick={goToPrevMonth}
							className={styles.navButton}
						>
							←
						</button>

						<div className={styles.calendarMonthYear}>
							{currentDate.toLocaleString("default", {
								month: "long",
							})}{" "}
							{year}
						</div>

						<button
							onClick={goToNextMonth}
							className={styles.navButton}
						>
							→
						</button>
					</div>

					<div className={styles.weekRow}>
						<div>Sun</div>
						<div>Mon</div>
						<div>Tue</div>
						<div>Wed</div>
						<div>Thu</div>
						<div>Fri</div>
						<div>Sat</div>
					</div>
				</div>

				<div className={styles.calendarBody}>
					{calendarDays.map((date, idx) => {
						const dayEvents =
							date &&
							events.filter((ev) => {
								const evDate = new Date(ev.start_time);
								return (
									evDate.getFullYear() ===
										date.getFullYear() &&
									evDate.getMonth() === date.getMonth() &&
									evDate.getDate() === date.getDate()
								);
							});

						return (
							<div key={idx} className={styles.calendarCell}>
								{date && (
									<div className={styles.dayNumber}>
										{date.getDate()}
									</div>
								)}

								{/* Events */}
								{dayEvents &&
									dayEvents.map((ev) => (
										<div
											key={ev.id}
											className={styles.eventItem}
										>
											{ev.title}
										</div>
									))}
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
}
