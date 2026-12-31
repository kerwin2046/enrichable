import { loadEnvConfig } from '@next/env';
import { join } from 'node:path';
import { migrateConfiguredDatabase } from './database-migrations';

async function migrate() {
	loadEnvConfig(process.cwd());
	const connection = process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.DATABASE_URL?.trim();
	if (!connection) throw new Error('Set DATABASE_URL to the dedicated Enrichable database.');
	await migrateConfiguredDatabase(connection, process.env.DATABASE_DRIVER, join(process.cwd(), 'migrations'));
	console.log('Enrichable workspace schema is ready.');
}
void migrate().catch(() => { console.error('Database migration failed. Check DATABASE_DRIVER, the dedicated Enrichable DATABASE_URL (or DATABASE_URL_UNPOOLED), database access, and migration files.'); process.exitCode = 1; });
