"use client";

import { useState, useEffect } from "react";
import { Group, GroupEvent, User } from "@/lib/Types";
import styles from "./GroupCalendar.module.css";
import FAB from "@/components/FAB";
import OptionsOverlay from "@/components/OptionsOverlay";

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

	// Composer state
	const [composerOpen, setComposerOpen] = useState(false);
	const [selectedEvent, setSelectedEvent] = useState<GroupEvent | null>(null);
	const [detailOverlayOpen, setDetailOverlayOpen] = useState(false);
	const [eventTitle, setEventTitle] = useState("");
	const [eventDescription, setEventDescription] = useState("");
	const [eventStartTime, setEventStartTime] = useState("");
	const [eventEndTime, setEventEndTime] = useState("");
	const [eventRecurrence, setEventRecurrence] = useState("none");

	useEffect(() => {
		async function fetchEvents() {
			setLoading(true);

			const start = new Date(
				currentDate.getFullYear(),
				currentDate.getMonth(),
				1,
			);
			const end = new Date(
				currentDate.getFullYear(),
				currentDate.getMonth() + 1,
				0,
			);

			try {
				if (!group) return;
				const res = await fetch(
					`/api/groups/${group.id}/events?start_date=${start.toISOString()}&end_date=${end.toISOString()}`,
					{
						headers: {
							Authorization: `Bearer ${localStorage.getItem("token")}`,
						},
					},
				);

				if (!res.ok) throw new Error("Failed to fetch events");

				const data = await res.json();
				setEvents(data);
			} catch (err) {
				console.error("Failed to load events:", err);
			}

			setLoading(false);
		}

		fetchEvents();
	}, [group, currentDate]);

	async function createEvent() {
		if (!group) return;

		if (
			!eventTitle ||
			!eventDescription ||
			!eventStartTime ||
			!eventEndTime
		) {
			alert("Please fill out all fields.");
			return;
		}

		const recurrence_rule =
			eventRecurrence === "none"
				? null
				: eventRecurrence === "daily"
					? "FREQ=DAILY"
					: eventRecurrence === "weekly"
						? "FREQ=WEEKLY"
						: eventRecurrence === "monthly"
							? "FREQ=MONTHLY"
							: null;

		try {
			const res = await fetch(`/api/groups/${group.id}/events`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("token")}`,
				},
				body: JSON.stringify({
					title: eventTitle,
					description: eventDescription,
					start_time: new Date(eventStartTime).toISOString(),
					end_time: new Date(eventEndTime).toISOString(),
					recurrence_rule,
				}),
			});

			const data = await res.json();

			if (data.error) {
				alert("Error creating event: " + data.error);
			} else {
				// Refresh events
				setComposerOpen(false);
				setEventTitle("");
				setEventDescription("");
				setEventStartTime("");
				setEventEndTime("");
				setEventRecurrence("none");

				// Reload month
				setCurrentDate(new Date(currentDate));
			}
		} catch (err) {
			console.error("Failed to create event:", err);
			alert("Failed to create event.");
		}
	}

	const month = currentDate.getMonth();
	const year = currentDate.getFullYear();

	const firstDayOfMonth = new Date(year, month, 1);
	const lastDayOfMonth = new Date(year, month + 1, 0);

	const firstWeekday = firstDayOfMonth.getDay();
	const daysInMonth = lastDayOfMonth.getDate();

	const calendarDays: (Date | null)[] = [];

	for (let i = 0; i < firstWeekday; i++) calendarDays.push(null);
	for (let day = 1; day <= daysInMonth; day++)
		calendarDays.push(new Date(year, month, day));

	function goToPrevMonth() {
		setCurrentDate(new Date(year, month - 1, 1));
	}

	function goToNextMonth() {
		setCurrentDate(new Date(year, month + 1, 1));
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
		<div className={styles.wrapper}>
			<FAB
				onClick={() => setComposerOpen(true)}
				icon="✎"
				ariaLabel="Create an event"
			/>

			<OptionsOverlay
				visible={composerOpen}
				title="Create Event"
				onClose={() => setComposerOpen(false)}
			>
				<input
					type="text"
					placeholder="Event Title"
					className={styles.input}
					value={eventTitle}
					onChange={(e) => setEventTitle(e.target.value)}
				/>

				<textarea
					placeholder="Event Description"
					className={styles.input}
					value={eventDescription}
					onChange={(e) => setEventDescription(e.target.value)}
				/>

				<input
					type="datetime-local"
					className={styles.input}
					value={eventStartTime}
					onChange={(e) => setEventStartTime(e.target.value)}
				/>

				<input
					type="datetime-local"
					className={styles.input}
					value={eventEndTime}
					onChange={(e) => setEventEndTime(e.target.value)}
				/>

				<select
					className={styles.input}
					value={eventRecurrence}
					onChange={(e) => setEventRecurrence(e.target.value)}
				>
					<option value="none">None</option>
					<option value="daily">Daily</option>
					<option value="weekly">Weekly</option>
					<option value="monthly">Monthly</option>
				</select>

				<button className={styles.primaryButton} onClick={createEvent}>
					Create Event
				</button>
			</OptionsOverlay>

			<OptionsOverlay
				visible={detailOverlayOpen}
				title="Event Details"
				onClose={() => setDetailOverlayOpen(false)}
			>
				{selectedEvent && (
					<div>
						<h3>{selectedEvent.title}</h3>
						<p>{selectedEvent.description}</p>
						<p>
							Start:{" "}
							{new Date(
								selectedEvent.start_time,
							).toLocaleString()}
						</p>
						<p>
							End:{" "}
							{new Date(selectedEvent.end_time).toLocaleString()}
						</p>
					</div>
				)}
			</OptionsOverlay>

			<div className={styles.calendar}>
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

								{dayEvents &&
									dayEvents.map((ev) => (
										<div
											key={ev.id}
											className={styles.eventItem}
											onClick={() => {
												setSelectedEvent(ev);
												setDetailOverlayOpen(true);
											}}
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
