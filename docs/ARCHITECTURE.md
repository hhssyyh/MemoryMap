# Architecture

## System Architecture

현재 `main`은 React Native 앱에서 Expo SQLite와 앱 관리 파일을 사용한다. 사진 지도는 기존 미디어 보관함 메타데이터 캐시를 읽고, 다이어리는 별도의 첨부 데이터와 관리 파일을 사용한다. 전체 보관함을 자동으로 읽고 캐시를 갱신하던 경로는 제거했다.

### 신규 MVP 연동 방향

위치 담당 영역의 지오펜스 이벤트는 Outing·Trip 상태 관리의 입력이 된다. 사진 영역은 합의된 Outing 조회 경계에서 식별자와 시간 범위를 받아 기기 보관함 후보를 조회한다. 사용자가 확정하면 Outing과 사진의 관계를 저장한다. 여행에 속한 Outing은 Trip을 참조할 수 있다. 사진 기능은 개발용 Outing 입력으로 먼저 검증한다. 실제 위치 기능과의 연동은 이후에 진행하며, 상태 관리 담당, 시간 경계와 조회 인터페이스는 협의 중이다. [선행 협의](TODO.md#current-task)

확정 사진에는 기기 자산 식별자, 참조 정보, 촬영 시각과 선택적 좌표를 관리하는 방향을 검토한다. 참조 만료, 로컬 복사 여부, 중복 연결 및 삭제 정책을 협의한 뒤 데이터 구조를 정한다. 기존 `photo_location_assets`와 `photo_location_sync_state`, `diary_photos`의 데이터는 보존하며, 위치 브랜치와 SQLite 마이그레이션 순서를 조율한다. 기존 모음집과 `trip_name`·`route_order`는 다이어리 분류와 정렬에 쓰인다.

향후 Qwen 분석의 입력은 확정 사진으로 제한한다. 요약·태그·사진에서 확인한 근거는 응답 구성 예시이며 스키마, 호출 시점, 결과 보존 방식은 미확정이다. 사진 원본을 서버에 영구 저장하지 않는 방향을 따른다.

## Local diary and handwriting data

The current PoC stores diary metadata in Expo SQLite and managed media under the
app document directory. Handwriting documents follow the same ownership boundary:

```text
Diary
  -> Handwriting document metadata (SQLite)
      -> Ordered portrait/landscape 3:4 pages (SQLite JSON)
          -> Background, content revision, and ordered editor layers
  -> Original images, bounded previews, and revisioned PNG thumbnails (document directory)
```

The shared TypeScript document is the cross-platform source of truth. The
`native-ink-view` module owns typed strokes, capabilities, snapshots, incremental
changes, revision reconciliation, and native errors. Its iOS adapter uses
PencilKit and its Android adapter uses Jetpack Ink 1.0.0 plus Motion Prediction
1.0.0. The app owns pages, media layers, history, SQLite, thumbnails, and toolbar
state. Full snapshots cross the bridge only for load, recovery, and undo/redo;
normal native edits emit added strokes and removed stroke IDs.

Each media import writes the original first and then creates an EXIF-normalized,
4096px-bounded preview. A document is saved only after those files exist. Assets
remain alive through the editing session so undo can restore them; garbage
collection runs against persisted references when an editor session starts or
ends. Page content and thumbnail revisions prevent a delayed capture from being
attached to the wrong page or older content.

Database changes use ordered `PRAGMA user_version` migrations. Large binary
assets stay out of SQLite; the database stores their managed file URIs.
