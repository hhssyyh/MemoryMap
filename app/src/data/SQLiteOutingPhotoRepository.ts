import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";

import { getDatabase } from "./database";
import { outingPhotoKey, type OutingPhotoSelection } from "./OutingPhotoSelection";

export class SQLiteOutingPhotoRepository {
  private databasePromise?: Promise<SQLiteDatabase>;

  constructor(private readonly databaseName?: string) {}

  private database() {
    if (!this.databaseName) return getDatabase();
    this.databasePromise ??= openDatabaseAsync(this.databaseName).then(async (database) => {
      try {
        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS outing_photo_selections (
            outing_id TEXT PRIMARY KEY NOT NULL,
            photos_json TEXT NOT NULL
          );
        `);
        return database;
      } catch (error) {
        await database.closeAsync();
        throw error;
      }
    }).catch((error: unknown) => {
      this.databasePromise = undefined;
      throw error;
    });
    return this.databasePromise;
  }

  async listConfirmed(outingId: string): Promise<OutingPhotoSelection[]> {
    const database = await this.database();
    const row = await database.getFirstAsync<{ photos_json: string }>(
      "SELECT photos_json FROM outing_photo_selections WHERE outing_id = ?",
      outingId,
    );
    return row ? JSON.parse(row.photos_json) as OutingPhotoSelection[] : [];
  }

  async replaceConfirmed(outingId: string, photos: readonly OutingPhotoSelection[]) {
    const uniquePhotos = new Map<string, OutingPhotoSelection>();
    for (const photo of photos) {
      const key = outingPhotoKey(photo);
      if (!uniquePhotos.has(key)) uniquePhotos.set(key, photo);
    }
    const confirmed = Array.from(uniquePhotos.values());
    const database = await this.database();

    // Replace a complete selection atomically, including a cleared selection.
    await database.runAsync(
      `INSERT INTO outing_photo_selections (outing_id, photos_json) VALUES (?, ?)
       ON CONFLICT(outing_id) DO UPDATE SET photos_json = excluded.photos_json`,
      outingId,
      JSON.stringify(confirmed),
    );
    return confirmed;
  }
}
