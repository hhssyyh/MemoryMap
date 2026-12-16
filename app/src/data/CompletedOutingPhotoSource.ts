import { getDatabase } from "./database";

export type CompletedOutingPhotoSource = {
  id: string;
  startedAt: string;
  endedAt: string;
};

export async function listCompletedOutings(limit = -1): Promise<CompletedOutingPhotoSource[]> {
  const database = await getDatabase();
  return database.getAllAsync<CompletedOutingPhotoSource>(
    `SELECT id, started_at AS startedAt, ended_at AS endedAt
     FROM outings
     WHERE ended_at IS NOT NULL
     ORDER BY ended_at DESC, id DESC
     LIMIT ?`,
    limit,
  );
}
