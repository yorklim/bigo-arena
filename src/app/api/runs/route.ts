import { getDb } from '@/db/client';
import { handlePostRun } from '../handlers';

export async function POST(request: Request) {
  const { db } = await getDb();
  return handlePostRun(request, db);
}
