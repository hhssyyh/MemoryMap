# Photo Location Map

## Status

이 문서는 기존 사진 지도와 자동 캐시 설계를 기록한다. 전환 작업에서 자동 스캔을 제거했으며, 홈과 지도에서는 기존 SQLite 캐시를 읽는다. 신규 사진 연결 규칙은 [FEATURES.md](FEATURES.md#3-photo), 전환 작업은 [TODO.md](TODO.md#current-task)를 참고한다. 기존 캐시 마커의 전환 후 노출 정책은 미확정이다.

## Purpose

The photo location map shows memories from two sources:

- Diary photos that the user explicitly attached to a diary
- Camera roll photos that contain GPS metadata and are not attached to a diary

Diary data is the higher-priority source because it represents the user's
intentional memory record. Camera roll data is used as an automatic discovery
source for photos that have not been organized into diaries yet.

## Marker source rules

### Diary photos

Diary photos always use the saved diary location.

- Use `diaries.latitude` and `diaries.longitude`, or the matched saved location
  coordinate when rendering a diary marker.
- Do not move a diary marker based on EXIF coordinates from an attached photo.
- Include all photos attached to the diary under that diary marker.
- If several diaries share the same saved location, group them under the same
  diary point.

This keeps user intent stable. A photo may have been taken somewhere else, but
once the user attaches it to a diary, the app treats it as part of that diary's
place.

### Camera roll photos

Camera roll photos use embedded GPS metadata only when all of these are true:

- The photo is available through the device media library.
- The app has sufficient photo library permission to read the asset.
- The asset has valid latitude and longitude metadata.
- The asset is not already attached to a diary.

Camera roll photos without valid GPS coordinates do not create automatic map
markers.

### Screenshots, downloads, and shared images

Screenshots, downloaded images, messenger images, edited images, and compressed
images usually do not have reliable GPS metadata. The map rule is simple:

- If GPS metadata is missing, exclude the asset from automatic photo markers.
- If GPS metadata exists and is readable, it may be shown as a camera roll photo
  marker.
- If the user manually attaches the asset to a diary, show it through the diary
  marker regardless of GPS metadata.

The app should avoid guessing a location from album names, filenames, or current
device location.

## Deduplication rules

기존 설계 목표는 같은 이미지가 다이어리 마커와 보관함 마커에 함께 표시되는 것을 막는 것이다. 현재 캐시 조회는 `attached_diary_id`가 설정된 행을 제외한다. 다이어리 저장에서 이 캐시 필드를 채우는 경로는 확인되지 않았다.

Priority order:

1. Diary marker
2. Camera roll photo marker

If a cached media asset is attached to a diary, hide the automatic camera roll
marker and include the image in the diary marker. Matching should prefer stable
asset identifiers when available. When asset identifiers are unavailable, use the
managed diary photo relationship and file URI metadata as a fallback.

## Marker categories

### `diary`

A marker for one saved place that has one or more diaries.

Required data:

- Marker id
- Coordinate
- Location label
- Diary ids
- Cover photo URI when available
- Photo count

Interaction:

- Selecting the marker opens the existing diary bottom sheet.
- Opening an item navigates to the diary detail screen.

### `library_photo`

A marker for one or more camera roll photos with GPS metadata that are not
attached to diaries.

Required data:

- Marker id
- Coordinate
- Media asset ids
- Preview photo URI when available
- Photo count
- Earliest or latest taken time when available

Interaction:

- Selecting the marker should show a lightweight preview state.
- A later task can add "create diary from photo" or "attach to diary" actions.

### `cluster`

A visual grouping of nearby `diary` and `library_photo` markers.

Rules:

- Clusters are a map display concern, not a stored data source.
- Expanding a cluster should reveal its underlying diary and photo markers.
- Mixed clusters should preserve source counts so the UI can distinguish diary
  memories from loose camera roll photos.

## Coordinate validity

A coordinate is valid only when:

- Latitude is a finite number between `-90` and `90`
- Longitude is a finite number between `-180` and `180`
- Both latitude and longitude are present together

Invalid or partial coordinates are ignored for automatic map display.

## Permission behavior

When photo permission is denied or limited:

- Existing diary markers still render.
- Cached camera roll photo markers may render if already available and allowed
  by platform behavior.
- The app should not block the map while requesting or syncing photo access.
- The UI should communicate partial access in the later map UI task.

## Original milestone scope

초기 규칙 설계 단계에서 별도 작업으로 분리한 항목이다. 캐시·스캔·지도 UI는 현재 `main` 구현에 포함되어 있다.

- SQLite cache tables and migrations
- Media library scanning implementation
- Incremental sync scheduling
- Map UI rendering changes
- "Create diary from photo" actions
