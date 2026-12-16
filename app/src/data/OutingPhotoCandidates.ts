import { deviceMediaLibraryAdapter, type DevicePhotoAsset } from "./DeviceMediaLibraryAdapter";

export type OutingPhotoRange = {
  startTime: number;
  endTime: number;
};

export type OutingPhotoCandidate = DevicePhotoAsset & { createdTime: number };

type LookupResult =
  | { status: "invalid_range" | "unavailable" }
  | { status: "permission_required"; canAskAgain: boolean }
  | { status: "ready"; limited: boolean; assets: OutingPhotoCandidate[]; nextCursor?: string };

export async function listOutingPhotoCandidates(
  { startTime, endTime }: OutingPhotoRange,
  { cursor, requestPermission = false }: { cursor?: string; requestPermission?: boolean } = {},
): Promise<LookupResult> {
  if (!Number.isSafeInteger(startTime) || !Number.isSafeInteger(endTime)
    || startTime <= 0 || endTime < startTime || endTime >= 8.64e15) {
    return { status: "invalid_range" };
  }

  if (!(await deviceMediaLibraryAdapter.isAvailable())) {
    return { status: "unavailable" };
  }

  let permission = await deviceMediaLibraryAdapter.getPhotoPermission();
  if (!permission.granted && permission.canAskAgain && requestPermission) {
    permission = await deviceMediaLibraryAdapter.requestPhotoPermission();
  }
  if (!permission.granted) {
    return { status: "permission_required", canAskAgain: permission.canAskAgain };
  }

  const [page, excludedAlbumIds] = await Promise.all([
    deviceMediaLibraryAdapter.listPhotoAssetPage({
      after: cursor,
      // Native time predicates are exclusive on both platforms.
      createdAfter: startTime - 1,
      createdBefore: endTime + 1,
      includeLocation: false,
    }),
    deviceMediaLibraryAdapter.getExcludedPhotoAlbumIds(),
  ]);

  return {
    status: "ready",
    limited: permission.accessPrivileges === "limited",
    assets: page.assets.filter((asset): asset is OutingPhotoCandidate =>
      asset.createdTime !== undefined && asset.createdTime >= startTime && asset.createdTime <= endTime
      && !asset.isScreenshot && (!asset.albumId || !excludedAlbumIds.has(asset.albumId))),
    nextCursor: page.hasNextPage && page.endCursor !== cursor ? page.endCursor : undefined,
  };
}
