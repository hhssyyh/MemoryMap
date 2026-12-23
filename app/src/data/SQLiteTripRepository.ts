import { getDatabase } from "./database";
import type { CompletedOutingPhotoSource } from "./CompletedOutingPhotoSource";

export type Trip = {
  id: string;
  name: string;
};

export type TripOuting = CompletedOutingPhotoSource & {
  tripId: string | null;
  tripName: string | null;
};

function requireName(name: string) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Trip name is required.");
  return trimmed;
}

export class SQLiteTripRepository {
  async listTrips() {
    const database = await getDatabase();
    return database.getAllAsync<Trip>(
      "SELECT id, name FROM trips ORDER BY created_at DESC, id DESC",
    );
  }

  async getTrip(id: string) {
    const database = await getDatabase();
    return database.getFirstAsync<Trip>("SELECT id, name FROM trips WHERE id = ?", id);
  }

  async createTrip(name: string) {
    const database = await getDatabase();
    const id = `trip-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await database.runAsync(
      "INSERT INTO trips (id, name, created_at) VALUES (?, ?, ?)",
      id, requireName(name), new Date().toISOString(),
    );
    return id;
  }

  async renameTrip(id: string, name: string) {
    const database = await getDatabase();
    const result = await database.runAsync(
      "UPDATE trips SET name = ? WHERE id = ?", requireName(name), id,
    );
    if (!result.changes) throw new Error("Trip is unavailable.");
  }

  async deleteEmptyTrip(id: string) {
    const database = await getDatabase();
    const result = await database.runAsync(
      `DELETE FROM trips WHERE id = ?
       AND NOT EXISTS (SELECT 1 FROM outings WHERE trip_id = trips.id)`,
      id,
    );
    return result.changes > 0;
  }

  async listCompletedOutings() {
    const database = await getDatabase();
    return database.getAllAsync<TripOuting>(
      `SELECT outings.id, outings.started_at AS startedAt, outings.ended_at AS endedAt,
         outings.trip_id AS tripId, trips.name AS tripName
       FROM outings LEFT JOIN trips ON trips.id = outings.trip_id
       WHERE outings.ended_at IS NOT NULL
       ORDER BY outings.ended_at DESC, outings.id DESC`,
    );
  }

  async setOutingTrip(outingId: string, previousTripId: string | null, tripId: string | null) {
    const database = await getDatabase();
    const result = await database.runAsync(
      `UPDATE outings SET trip_id = ?
       WHERE id = ? AND ended_at IS NOT NULL AND trip_id IS ?`,
      tripId, outingId, previousTripId,
    );
    return result.changes > 0;
  }
}
