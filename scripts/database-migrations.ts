import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { neon } from '@neondatabase/serverless';
import { Client } from 'pg';
import { databaseDriver } from '../src/lib/server/database-driver';

type MigrationTransaction = (statements: string[]) => Promise<unknown>;
type MigrationClient = { query(text: string): Promise<unknown> };

/** Apply the repeatable schema in one transaction, serialized across deployments. */
export async function migrateDatabase(transaction: MigrationTransaction, directory: string) {
	const files = (await readdir(directory)).filter((name) => name.endsWith('.sql')).sort();
	if (!files.length) throw new Error('No database migrations found.');
	const statements = ["SELECT pg_advisory_xact_lock(hashtext('enrichable:migrations'))"];
	for (const file of files) {
		const migration = await readFile(join(directory, file), 'utf8');
		statements.push(...migration.split(';').map((statement) => statement.trim()).filter(Boolean));
	}
	await transaction(statements);
}

/** Standard PostgreSQL uses one dedicated session: advisory locks are session-scoped through the transaction. */
export async function migratePostgresDatabase(client: MigrationClient, directory: string) {
	await migrateDatabase(async (statements) => {
		await client.query('BEGIN');
		try {
			for (const statement of statements) await client.query(statement);
			await client.query('COMMIT');
		} catch (error) {
			await client.query('ROLLBACK').catch(() => {});
			throw error;
		}
	}, directory);
}

/** Select the same driver contract as the request runtime, defaulting to Neon. */
export async function migrateConfiguredDatabase(connectionString: string, driver: string | undefined, directory: string) {
	if (databaseDriver(driver) === 'neon') {
		const sql = neon(connectionString);
		await migrateDatabase((statements) => sql.transaction(statements.map((statement) => sql.query(statement))), directory);
		return;
	}
	const client = new Client({ connectionString, connectionTimeoutMillis: 10_000 });
	await client.connect();
	try { await migratePostgresDatabase(client, directory); } finally { await client.end().catch(() => {}); }
}
