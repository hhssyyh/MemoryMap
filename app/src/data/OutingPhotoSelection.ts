export type OutingPhotoSelection = {
  assetId?: string;
  uri: string;
  filename?: string;
  createdTime?: number;
  width?: number;
  height?: number;
  source: "candidate" | "manual";
};

export function outingPhotoKey(photo: Pick<OutingPhotoSelection, "assetId" | "uri">) {
  return photo.assetId ? `asset:${photo.assetId}` : `uri:${photo.uri}`;
}
