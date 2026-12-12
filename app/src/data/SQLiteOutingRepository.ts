import { getDatabase } from './database';

export class SQLiteOutingRepository {
  async applyTransition(
    basePointId: string,
    transitionType: 'EXIT' | 'ENTER',
    occurredAt: string,
  ): Promise<number> {
    const database = await getDatabase();

    if (transitionType === 'EXIT') {
      const result = await database.runAsync(
        `INSERT INTO outings (id, base_point_id, started_at)
         VALUES ('outing-' || lower(hex(randomblob(16))), ?, ?)
         ON CONFLICT(base_point_id) WHERE ended_at IS NULL DO NOTHING`,
        basePointId,
        occurredAt,
      );
      return result.changes;
    }

    const result = await database.runAsync(
      `UPDATE outings
       SET ended_at = ?
       WHERE base_point_id = ?
         AND ended_at IS NULL
         AND started_at <= ?`,
      occurredAt,
      basePointId,
      occurredAt,
    );
    return result.changes;
  }
}