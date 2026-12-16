import { useEffect, useMemo, useState } from "react";

import { PhotoLocationRepository } from "../data/PhotoLocationRepository";
import type { DiaryPoint } from "../types/diary";
import type { PhotoLocationAssetCacheRecord } from "../types/photoLocation";
import { buildPhotoMapMarkers } from "../utils/photoMapMarkers";

const repository = new PhotoLocationRepository();

export function usePhotoMapMarkers(points: DiaryPoint[]) {
  const [libraryAssets, setLibraryAssets] = useState<PhotoLocationAssetCacheRecord[]>([]);

  useEffect(() => {
    let active = true;

    repository.listLocatedLibraryAssets().then(
      (assets) => {
        if (active) setLibraryAssets(assets);
      },
      (error: unknown) => {
        if (active) console.warn("Could not load cached photo markers", error);
      },
    );

    return () => {
      active = false;
    };
  }, []);

  return useMemo(
    () => buildPhotoMapMarkers({ diaryPoints: points, libraryAssets }),
    [libraryAssets, points],
  );
}
