import type { SQLiteDatabase } from "expo-sqlite";

import { getDatabase } from "./database";
import type {
  PhotoLocationAssetCacheRecord,
} from "../types/photoLocation";

type PhotoLocationAssetRow = {
  asset_id: string;
  uri: string;
  filename: string | null;
  created_time: number | null;
  modified_time: number | null;
  width: number | null;
  height: number | null;
  media_type: string;
  latitude: number | null;
  longitude: number | null;
  source_type: PhotoLocationAssetCacheRecord["sourceType"];
  sync_status: PhotoLocationAssetCacheRecord["syncStatus"];
  attached_diary_id: string | null;
  attached_diary_photo_id: string | null;
  last_seen_at: string;
  updated_at: string;
};

function toAssetRecord(row: PhotoLocationAssetRow): PhotoLocationAssetCacheRecord {
  return {
    assetId: row.asset_id,
    uri: row.uri,
    filename: row.filename ?? undefined,
    createdTime: row.created_time ?? undefined,
    modifiedTime: row.modified_time ?? undefined,
    width: row.width ?? undefined,
    height: row.height ?? undefined,
    mediaType: row.media_type,
    latitude: row.latitude ?? undefined,
    longitude: row.longitude ?? undefined,
    sourceType: row.source_type,
    syncStatus: row.sync_status,
    attachedDiaryId: row.attached_diary_id ?? undefined,
    attachedDiaryPhotoId: row.attached_diary_photo_id ?? undefined,
    lastSeenAt: row.last_seen_at,
    updatedAt: row.updated_at,
  };
}

export class PhotoLocationRepository {
  private async database(): Promise<SQLiteDatabase> {
    return getDatabase();
  }

  async listLocatedLibraryAssets(limit = 200): Promise<PhotoLocationAssetCacheRecord[]> {
    const database = await this.database();
    const rows = await database.getAllAsync<PhotoLocationAssetRow>(
      `SELECT *
       FROM photo_location_assets
       WHERE source_type = 'device_library'
         AND sync_status = 'synced'
         AND latitude IS NOT NULL
         AND longitude IS NOT NULL
         AND attached_diary_id IS NULL
       ORDER BY modified_time DESC
       LIMIT ?`,
      limit,
    );

    return rows.map(toAssetRecord);
  }
}
