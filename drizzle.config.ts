import type { Config } from 'drizzle-kit';

export default {
    schema: './src/schemas/*',
    out: './migrations',
    driver: 'd1',
    dbCredentials: {
        wranglerConfigPath: './wrangler.jsonc',
        dbName: 'cursor-core-db',
    }
} satisfies Config;
