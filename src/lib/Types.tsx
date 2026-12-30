export type ReaderProfile = {
	version: string;
	currentReading: {
		book: string;
		chapter: number;
	};
};

export type User = {
	id: string;
	display_name: string;
	email: string;
	role: "admin" | "moderator" | "user";
	church_name?: string;
	created_at: string;
};

export type BibleVersionData = {
	books: {
		[key: string]: {
			chapters: number;
		};
	};
};

export type Group = {
	id: string;
	name: string;
	code: string;
	description: string;
	settings: {
		[key: string]: boolean;
	};
	created_at: string;
};

export type GroupMember = {
	id: string;
	display_name: string;
	email: string;
	role: "admin" | "member";
};

export interface GroupJoinRequest {
	id: string;
	display_name: string;
	email: string;
	user_id: string;
	group_id: string;
	status: "pending" | "approved" | "rejected";
	created_at: string;
}

export type GroupEvent = {
	id: string;
	group_id: string;
	title: string;
	description: string;
	start_time: string;
	end_time: string;
	location?: string;
	created_at: string;
};

export type GroupPost = {
	id: string;
	group_id: string;
	author_id: string;
	author_display_name: string;
	content: string;
	created_at: string;
	poll: GroupPostPoll | null;
};

export type GroupPostPoll = {
	question: string;
	options: {
		label: string;
		votes: number;
	}[];
	myVote: number | null;
};

export type GroupPostLike = {
	id: string;
	post_id: string;
	user_id: string;
	created_at: string;
};

export type GroupPostComment = {
	id: string;
	post_id: string;
	author_id: string;
	author_display_name: string;
	content: string;
	created_at: string;
};

export enum DAY_OF_WEEK {
	SUNDAY = 0,
	MONDAY = 1,
	TUESDAY = 2,
	WEDNESDAY = 3,
	THURSDAY = 4,
	FRIDAY = 5,
	SATURDAY = 6,
}

export type RecurringGroupEvent = GroupEvent & {
	recurrence_rule: "daily" | "weekly" | "biweekly" | "monthly" | "yearly";
	days_of_week?: DAY_OF_WEEK[]; // For weekly or biweekly events
};

export type Prayer = {
	id: string;
	group_id: string;
	author_id: string;
	author_display_name: string; // Optional, can be null for anonymous prayers
	content: string;
	created_at: string;
	type: number; // Bitwise flags for prayer attributes (e.g., answered, urgent)
};

export type PrayerLike = {
	id: string;
	prayer_id: string;
	user_id: string;
	created_at: string;
};

export type PrayerComment = {
	id: string;
	prayer_id: string;
	author_id: string;
	author_display_name: string;
	content: string;
	created_at: string;
};

export type RouteContext = {
	params: Promise<{ group_id: string }>; // Must be a Promise in Next.js 15+
};

export type Settings = {
	display_name?: string;
	email?: string;
	password?: string;
	church_name?: string;
};
