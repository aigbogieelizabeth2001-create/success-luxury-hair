import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// Where the schema lives and how to reach the database (DATABASE_URL in .env).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
