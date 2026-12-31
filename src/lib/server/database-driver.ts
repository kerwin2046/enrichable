export type DatabaseDriverName = 'neon' | 'postgres';

/** Neon remains the default; self-hosted PostgreSQL opts in explicitly. */
export function databaseDriver(value: string | undefined): DatabaseDriverName {
	const driver = value?.trim() || 'neon';
	if (driver !== 'neon' && driver !== 'postgres') throw new Error('DATABASE_DRIVER must be "neon" or "postgres".');
	return driver;
}
