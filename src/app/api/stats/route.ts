import { getDb } from '@/db/client';
import { handleGetStats } from '../handlers';

export async function GET() {
  const { db } = await getDb();
  return handleGetStats(db);
}
