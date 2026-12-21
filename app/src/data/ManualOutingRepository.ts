import { getDatabase } from "./database";

export type ActiveOuting = { id: string; startedAt: string };

export function parseOutingLocalTime(value: string): string | undefined {
  const parts = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(value.trim());
  if (!parts) return undefined;
  const [year, month, day, hour, minute] = parts.slice(1).map(Number) as [number, number, number, number, number];
  const date = new Date(year, month - 1, day, hour, minute);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day
    || date.getHours() !== hour || date.getMinutes() !== minute) return undefined;
  return date.toISOString();
}

export function formatOutingLocalTime(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export async function listActiveOutings() {
  const database = await getDatabase();
  return database.getAllAsync<ActiveOuting>(
    "SELECT id, started_at AS startedAt FROM outings WHERE ended_at IS NULL ORDER BY started_at DESC, id DESC",
  );
}

export async function startManualOuting() {
  const database = await getDatabase();
  const result = await database.runAsync(
    `INSERT INTO outings (id, base_point_id, started_at)
     SELECT 'outing-' || lower(hex(randomblob(16))),
       (SELECT id FROM base_points WHERE is_active = 1 ORDER BY updated_at DESC, id LIMIT 1), ?
     WHERE NOT EXISTS (SELECT 1 FROM outings WHERE ended_at IS NULL)`,
    new Date().toISOString(),
  );
  return result.changes > 0;
}

export async function finishManualOuting(outingId: string) {
  const database = await getDatabase();
  const endedAt = new Date().toISOString();
  const result = await database.runAsync(
    "UPDATE outings SET ended_at = ? WHERE id = ? AND ended_at IS NULL AND started_at <= ?",
    endedAt, outingId, endedAt,
  );
  return result.changes > 0;
}

export async function saveManualOutingTimes(
  startedAt: string, endedAt: string,
  existing?: { id: string; startedAt: string; endedAt: string },
) {
  const database = await getDatabase();
  const result = existing
    ? await database.runAsync(
      "UPDATE outings SET started_at = ?, ended_at = ? WHERE id = ? AND started_at = ? AND ended_at = ?",
      startedAt, endedAt, existing.id, existing.startedAt, existing.endedAt,
    )
    : await database.runAsync(
      "INSERT INTO outings (id, started_at, ended_at) VALUES ('outing-' || lower(hex(randomblob(16))), ?, ?)",
      startedAt, endedAt,
    );
  return result.changes > 0;
}
