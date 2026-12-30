export function parsePollOptions(value: string | null): string[] {
	if (value === null) return [];

	let options: unknown;
	try {
		options = JSON.parse(value);
	} catch {
		throw new Error("Stored poll options are not valid JSON");
	}

	if (
		!Array.isArray(options) ||
		!options.every((option) => typeof option === "string")
	) {
		throw new Error("Stored poll options must be a list of strings");
	}

	return options;
}
