import { getDb } from '@/db/client';
import { handleGetStats } from '../handlers';

export async function GET() {
  return handleGetStats(async () => (await getDb()).db);
}
