import { getDatabase } from "./database";

type SubPointInput = {
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

export type SubPoint = SubPointInput & { id: string };

export class SQLiteSubPointRepository {
  async listByTrip(tripId: string) {
    const database = await getDatabase();
    return database.getAllAsync<SubPoint>(
      `SELECT id, name, latitude, longitude, radius_meters AS radiusMeters
       FROM sub_points WHERE trip_id = ? ORDER BY created_at, id`,
      tripId,
    );
  }

  async save(tripId: string, point: SubPointInput, id?: string) {
    const { latitude, longitude, radiusMeters } = point;
    const name = point.name.trim();
    if (!name || !Number.isFinite(latitude) || Math.abs(latitude) > 90
      || !Number.isFinite(longitude) || Math.abs(longitude) > 180
      || !Number.isFinite(radiusMeters) || radiusMeters <= 0) {
      throw new Error("Invalid SubPoint.");
    }

    const database = await getDatabase();
    const now = new Date().toISOString();
    if (!id) {
      await database.runAsync(
        `INSERT INTO sub_points (id, trip_id, name, latitude, longitude, radius_meters, created_at, updated_at)
         VALUES ('sub-point-' || lower(hex(randomblob(16))), ?, ?, ?, ?, ?, ?, ?)`,
        tripId, name, latitude, longitude, radiusMeters, now, now,
      );
      return;
    }

    const result = await database.runAsync(
      `UPDATE sub_points SET name = ?, latitude = ?, longitude = ?, radius_meters = ?, updated_at = ?
       WHERE id = ? AND trip_id = ?`,
      name, latitude, longitude, radiusMeters, now, id, tripId,
    );
    if (!result.changes) throw new Error("SubPoint is unavailable.");
  }
}
