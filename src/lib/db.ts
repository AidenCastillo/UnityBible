import { createClient } from "@supabase/supabase-js";
import { Pool } from "pg";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const hasSupabaseServiceRoleKey = Boolean(serviceRoleKey);

export const databaseMode =
	process.env.NEXT_PUBLIC_DATABASE_MODE === "supabase"
		? ("supabase" as const)
		: ("postgres" as const);

export const supabase =
	databaseMode === "supabase"
		? createClient(
			supabaseUrl,
			serviceRoleKey || supabaseAnonKey,
			{
				auth: {
					persistSession: false,
					autoRefreshToken: false,
				},
			},
		)
		: null;

export const supabaseAuth =
	databaseMode === "supabase" && supabaseUrl && supabaseAnonKey
		? createClient(supabaseUrl, supabaseAnonKey, {
			auth: {
				persistSession: false,
				autoRefreshToken: false,
			},
		})
		: null;

const postgresPool =
	databaseMode === "postgres"
		? new Pool({
			user: process.env.POSTGRES_USER,
			password: process.env.POSTGRES_PASSWORD,
			host: process.env.POSTGRES_HOST,
			port: process.env.POSTGRES_PORT
				? Number(process.env.POSTGRES_PORT)
				: undefined,
			database: process.env.POSTGRES_DB,
		})
		: null;

type QueryResult<Row> = {
	rows: Row[];
	rowCount: number | null;
	error?: { message: string };
};

function resolveSqlValue(token: string, values: unknown[]): unknown {
	const placeholder = token.trim().match(/^\$(\d+)$/);
	if (placeholder) return values[Number(placeholder[1]) - 1];
	if (/^NOW\(\)$/i.test(token.trim())) return new Date().toISOString();
	const literal = token.trim().match(/^'(.*)'$/);
	return literal ? literal[1] : token.trim();
}

function parseSelect(sql: string, values: unknown[]): {
	table: string;
	tableAlias: string;
	select: string;
	where: string[];
	join?: { table: string; tableAlias: string; left: string; leftAlias: string; right: string; rightAlias: string };
	orderBy?: { column: string; ascending: boolean };
	limit?: number;
	offset?: number;
} {
	const normalized = sql.replace(/\s+/g, " ").trim();
	const selectMatch = normalized.match(/^SELECT\s+(.+?)\s+FROM\s+([a-zA-Z0_9_]+)/i);
	const tableMatch = normalized.match(
		/\bFROM\s+([a-zA-Z0_9_]+)(?:\s+(?:AS\s+)?([a-zA-Z_][a-zA-Z0_9_]*))?/i,
	);
	if (!selectMatch || !tableMatch) {
		throw new Error("Unsupported Supabase SELECT query");
	}

	const table = tableMatch[1];
	const joinMatch = normalized.match(
		/\bJOIN\s+([a-zA-Z0_9_]+)(?:\s+(?:AS\s+)?([a-zA-Z_][a-zA-Z0_9_]*))?\s+ON\s+([a-zA-Z0_9_.]+)\s*=\s*([a-zA-Z0_9_.]+)/i,
	);
	const join = joinMatch
		? {
			table: joinMatch[1],
			tableAlias: joinMatch[2] || joinMatch[1],
			left: joinMatch[3],
			leftAlias: joinMatch[3].split(".")[0],
			right: joinMatch[4],
			rightAlias: joinMatch[4].split(".")[0],
		}
		: undefined;

	let whereClause = "";
	const whereMatch = normalized.match(/\bWHERE\s+(.+?)(?:\bORDER BY\b|\bLIMIT\b|\bOFFSET\b|$)/i);
	if (whereMatch) whereClause = whereMatch[1];
	const where = whereClause
		.split(/\s+AND\s+/i)
		.map((condition) => condition.trim())
		.filter(Boolean);

	const orderMatch = normalized.match(/\bORDER\s+BY\s+([a-zA-Z0_9_.]+)(?:\s+(ASC|DESC))?/i);
	const limitMatch = normalized.match(/\bLIMIT\s+(\d+)/i);
	const offsetMatch = normalized.match(/\bOFFSET\s+(\d+)/i);

	return {
		table,
		tableAlias: tableMatch[2] || table,
		select: selectMatch[1],
		where,
		join,
		orderBy: orderMatch
			? { column: orderMatch[1].split(".").pop()!, ascending: /^ASC$/i.test(orderMatch[2] || "ASC") }
			: undefined,
		limit: limitMatch ? Number(limitMatch[1]) : undefined,
		offset: offsetMatch ? Number(offsetMatch[1]) : undefined,
	};
}

function applySelectWhere(
	query: any,
	conditions: string[],
	values: unknown[],
	tableAlias: string,
) {
	let filtered = query;
	for (const condition of conditions) {
		const match = condition.match(
			/^([a-zA-Z0_9_.]+)\s*(=|!=|<>|>=|<=|>|<)\s*(\$?\d+|'[^']*'|[a-zA-Z0_9_.]+)/,
		);
		if (!match) continue;
		const column = match[1].split(".").pop()!;
		if (match[1].includes(".") && match[1].split(".")[0] !== tableAlias) continue;
		const operator = match[2];
		const value = resolveSqlValue(match[3], values);
		if (operator === "=") filtered = filtered.eq(column, value);
		else if (operator === "!=" || operator === "<>") filtered = filtered.neq(column, value);
		else if (operator === ">=") filtered = filtered.gte(column, value);
		else if (operator === "<=") filtered = filtered.lte(column, value);
		else if (operator === ">") filtered = filtered.gt(column, value);
		else if (operator === "<") filtered = filtered.lt(column, value);
	}
	return filtered;
}

async function querySupabase<Row = Record<string, unknown>>(
	sql: string,
	values: unknown[] = [],
): Promise<QueryResult<Row>> {
	if (!supabaseUrl || !supabaseAnonKey) {
		throw new Error("Supabase environment variables are not configured");
	}
	if (!supabase) throw new Error("Supabase client is not initialized");

	const normalized = sql.replace(/\s+/g, " ").trim();

	if (/^SELECT\b/i.test(normalized)) {
		const parsed = parseSelect(normalized, values);
		let joinRows: Record<string, unknown>[] = [];

		if (parsed.join) {
			const joinAlias = parsed.join.tableAlias;
			const joinConditions = parsed.where.filter((condition) => {
				const alias = condition.split(".")[0];
				return !condition.includes(".") || alias === joinAlias;
			});
			let joinQuery = supabase.from(parsed.join.table).select("*");
			joinQuery = applySelectWhere(joinQuery, joinConditions, values, joinAlias);
			const joinResult = await joinQuery;
			if (joinResult.error) throw new Error(joinResult.error.message);
			joinRows = (joinResult.data as Record<string, unknown>[] | null) || [];
		}

		let query = supabase.from(parsed.table).select("*");
		const baseConditions = parsed.where.filter((condition) =>
			!condition.includes(".") || condition.split(".")[0] === parsed.tableAlias,
		);
		query = applySelectWhere(query, baseConditions, values, parsed.tableAlias);

		if (parsed.join) {
			const leftKey = parsed.join.left.split(".").pop()!;
			const rightKey = parsed.join.right.split(".").pop()!;
			let baseKey = leftKey;
			let joinKey = rightKey;
			let allowedValues: unknown[] = [];

			if (parsed.join.leftAlias === parsed.tableAlias) {
				baseKey = leftKey;
				joinKey = rightKey;
				allowedValues = joinRows.map((row) => row[joinKey]).filter((value) => value !== undefined);
			} else {
				baseKey = rightKey;
				joinKey = leftKey;
				allowedValues = joinRows.map((row) => row[joinKey]).filter((value) => value !== undefined);
			}

			if (allowedValues.length > 0) {
				query = query.in(baseKey, [...new Set(allowedValues)] as unknown[]);
			} else if (joinRows.length === 0) {
				const joinValues = joinRows.map((row) => row[joinKey]).filter((value) => value !== undefined);
				if (joinValues.length > 0) query = query.in(baseKey, [...new Set(joinValues)] as unknown[]);
			}
		}

		if (parsed.orderBy) {
			query = query.order(parsed.orderBy.column, { ascending: parsed.orderBy.ascending });
		}
		if (parsed.limit !== undefined) query = query.limit(parsed.limit);
		if (parsed.offset !== undefined) query = query.range(parsed.offset, parsed.offset + (parsed.limit || 1000) - 1);

		const { data, error } = await query;
		if (error) throw new Error(error.message);
		let rows = (data as Record<string, unknown>[] | null) || [];

		if (parsed.join) {
			const leftKey = parsed.join.left.split(".").pop()!;
			const rightKey = parsed.join.right.split(".").pop()!;
			const baseKey = parsed.join.leftAlias === parsed.tableAlias ? leftKey : rightKey;
			const joinKey = parsed.join.leftAlias === parsed.tableAlias ? rightKey : leftKey;
			rows = rows.map((row) => {
				const joined = joinRows.find((candidate) => candidate[joinKey] === row[baseKey]);
				return joined ? { ...row, ...joined } : row;
			});
		}

		if (parsed.select !== "*") {
			const projections = parsed.select.split(",").map((item) => item.trim());
			rows = rows.map((row) => {
				const projected: Record<string, unknown> = {};
				for (const projection of projections) {
					const aliasMatch = projection.match(/^(.+?)\s+AS\s+([a-zA-Z0_9_]+)$/i);
					if (aliasMatch) {
						const source = aliasMatch[1].split(".").pop()!;
						projected[aliasMatch[2]] = row[source];
					} else {
						const source = projection.split(".").pop()!;
						projected[source] = row[source];
					}
				}
				return projected;
			});
		}

		return { rows: rows as Row[], rowCount: rows.length };
	}

	if (/^INSERT\s+INTO/i.test(normalized)) {
		const insertMatch = normalized.match(
			/^INSERT\s+INTO\s+([a-zA-Z0_9_]+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i,
		);
		if (!insertMatch) throw new Error("Unsupported Supabase INSERT query");
		const table = insertMatch[1];
		const columns = insertMatch[2].split(",").map((column) => column.trim());
		const valueTokens = insertMatch[3].split(",").map((value) => value.trim());
		const payload: Record<string, unknown> = {};
		columns.forEach((column, index) => {
			payload[column] = resolveSqlValue(valueTokens[index], values);
		});

		const ignoringConflict = /\bON\s+CONFLICT\s+DO\s+NOTHING\b/i.test(normalized);
		let insertQuery = supabase.from(table).insert(payload);
		if (ignoringConflict) insertQuery = supabase.from(table).upsert(payload, { onConflict: "id", ignoreDuplicates: true });
		const { data, error } = await insertQuery.select("*");
		if (error) {
			if (ignoringConflict) return { rows: [], rowCount: 0 };
			throw new Error(error.message);
		}
		const rows = (data as Record<string, unknown>[] | null) || [];
		return { rows: rows as Row[], rowCount: rows.length };
	}

	if (/^UPDATE\s+/i.test(normalized)) {
		const updateMatch = normalized.match(/^UPDATE\s+([a-zA-Z0_9_]+)\s+SET\s+(.+?)\s+WHERE\s+(.+?)(?:\s+RETURNING\b|$)/i);
		if (!updateMatch) throw new Error("Unsupported Supabase UPDATE query");
		const table = updateMatch[1];
		const payload: Record<string, unknown> = {};
		for (const assignment of updateMatch[2].split(",")) {
			const match = assignment.trim().match(/^([a-zA-Z0_9_]+)\s*=\s*(\$?\d+|'[^']*'|[a-zA-Z0_9_.]+)/);
			if (match) payload[match[1]] = resolveSqlValue(match[2], values);
		}
		let query = supabase.from(table).update(payload);
		query = applySelectWhere(query, [updateMatch[3]], values, table);
		const { data, error } = await query.select("*");
		if (error) throw new Error(error.message);
		const rows = (data as Record<string, unknown>[] | null) || [];
		return { rows: rows as Row[], rowCount: rows.length };
	}

	if (/^DELETE\s+FROM/i.test(normalized)) {
		const deleteMatch = normalized.match(/^DELETE\s+FROM\s+([a-zA-Z0_9_]+)(?:\s+WHERE\s+(.+?))?(?:\s+RETURNING\b|$)/i);
		if (!deleteMatch) throw new Error("Unsupported Supabase DELETE query");
		const table = deleteMatch[1];
		let query = supabase.from(table).delete();
		if (deleteMatch[2]) query = applySelectWhere(query, [deleteMatch[2]], values, table);
		const { data, error } = await query.select("*");
		if (error) throw new Error(error.message);
		const rows = (data as Record<string, unknown>[] | null) || [];
		return { rows: rows as Row[], rowCount: rows.length };
	}

	throw new Error("Unsupported SQL in Supabase compatibility layer");
}

export const db = {
	query: async <Row = Record<string, unknown>>(
		sql: string,
		values: unknown[] = [],
	): Promise<QueryResult<Row>> => {
		if (databaseMode === "postgres") {
			if (!postgresPool) throw new Error("Local Postgres pool is not initialized");
			const result = await postgresPool.query(sql, values);
			return { rows: result.rows as Row[], rowCount: result.rowCount };
		}
		return querySupabase<Row>(sql, values);
	},
};
