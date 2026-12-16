import { PermissionStatus } from "expo-media-library";

import { deviceMediaLibraryAdapter, type DevicePhotoAsset } from "../DeviceMediaLibraryAdapter";
import { listOutingPhotoCandidates } from "../OutingPhotoCandidates";

jest.mock("../DeviceMediaLibraryAdapter", () => ({
  deviceMediaLibraryAdapter: {
    isAvailable: jest.fn(),
    getPhotoPermission: jest.fn(),
    requestPhotoPermission: jest.fn(),
    listPhotoAssetPage: jest.fn(),
    getExcludedPhotoAlbumIds: jest.fn(),
  },
}));

const adapter = jest.mocked(deviceMediaLibraryAdapter);
const range = { startTime: 100, endTime: 200 };

function asset(assetId: string, createdTime?: number): DevicePhotoAsset {
  return { assetId, createdTime, uri: assetId, mediaType: "photo", hasGps: false };
}

beforeEach(() => {
  jest.resetAllMocks();
  adapter.isAvailable.mockResolvedValue(true);
  adapter.getExcludedPhotoAlbumIds.mockResolvedValue(new Set());
  adapter.getPhotoPermission.mockResolvedValue({
    granted: true, canAskAgain: true, status: PermissionStatus.GRANTED, accessPrivileges: "limited",
  });
});

it("includes both boundaries and carries the native cursor even on a filtered page", async () => {
  adapter.listPhotoAssetPage.mockResolvedValue({
    assets: [asset("before", 99), asset("start", 100), asset("end", 200), asset("after", 201), asset("missing")],
    hasNextPage: true, endCursor: "next", totalCount: 5,
  });
  expect(await listOutingPhotoCandidates(range)).toEqual({
    status: "ready", limited: true, assets: [asset("start", 100), asset("end", 200)], nextCursor: "next",
  });
  expect(adapter.listPhotoAssetPage).toHaveBeenCalledWith({
    after: undefined, createdAfter: 99, createdBefore: 201, includeLocation: false,
  });
  adapter.listPhotoAssetPage.mockResolvedValue({
    assets: [asset("missing")], hasNextPage: true, endCursor: "later", totalCount: 5,
  });
  expect(await listOutingPhotoCandidates(range, { cursor: "next" })).toMatchObject({
    assets: [], nextCursor: "later",
  });
});

it("validates the range before using device APIs and reads nothing when access is denied", async () => {
  expect(await listOutingPhotoCandidates({ startTime: 200, endTime: 100 })).toEqual({ status: "invalid_range" });
  expect(adapter.isAvailable).not.toHaveBeenCalled();
  adapter.getPhotoPermission.mockResolvedValue({
    granted: false, canAskAgain: false, status: PermissionStatus.DENIED, accessPrivileges: "none",
  });
  expect(await listOutingPhotoCandidates(range, { requestPermission: true })).toEqual({
    status: "permission_required", canAskAgain: false,
  });
  expect(adapter.requestPhotoPermission).not.toHaveBeenCalled();
  expect(adapter.listPhotoAssetPage).not.toHaveBeenCalled();
});

it("filters identified screenshots and download albums while keeping unclassified photos", async () => {
  adapter.getExcludedPhotoAlbumIds.mockResolvedValue(new Set(["downloads"]));
  adapter.listPhotoAssetPage.mockResolvedValue({
    assets: [
      { ...asset("screenshot", 150), isScreenshot: true },
      { ...asset("download", 150), albumId: "downloads" },
      asset("unknown", 150),
    ],
    hasNextPage: false, totalCount: 3,
  });
  expect(await listOutingPhotoCandidates(range)).toMatchObject({ assets: [asset("unknown", 150)] });
});
