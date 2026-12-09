import { getDb } from '@/db/client';
import { handlePostRun } from '../handlers';

export async function POST(request: Request) {
  return handlePostRun(request, async () => (await getDb()).db);
}
