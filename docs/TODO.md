# TODO

## Current Task

로컬 통합 브랜치에서 테스트용 Outing과 종료된 실제 Outing으로 사진 흐름을 검증할 수 있다. 실제 Outing 기반 사진 선택·저장과 수동 일기 작성·열람을 구현했다. 사진과 일기 흐름은 실기기에서 일괄 검증한다. 종료된 실제 Outing을 여행에 수동으로 묶는 흐름을 구현했다. 자동 Trip 소속 연동과 AI 일기 자동 생성은 이후 범위다. 최신 제품 범위는 [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md), 브랜치별 현황은 [FEATURES.md](FEATURES.md#4-location)를 참고한다.

### 기능별 협의 및 추후 연동

- [ ] 위치 담당과 거점 복귀 즉시 종료·체류 여부, SubPoint 자동 감지·수동 등록 기준, 여행 시작과 세미거점 전환 및 이동 구간 처리를 협의한다.
- [ ] Trip·Outing 상태 관리 담당과 사진 연동 계약을 정한다. 식별자, 시간 범위, Trip 참조와 종료 시각 정정 처리가 논의 대상이다. 공용 SQLite 마이그레이션 순서도 조율한다.
- [ ] 스크린샷·다운로드 판별 기준과 GPS 없는 사진의 후보 조건을 정한다.
- [ ] 수동 추가 범위, 제외 상태 보존, 중복 연결, 원본 삭제와 연결 해제, 권한 축소와 참조 만료, 로컬 복사 및 기존 캐시 마커 노출 정책을 정한다.
- [ ] AI 담당, 분석 요청 시점, 재시도·선택 변경 시 처리, 최종 응답 구조와 초안 저장 단위를 협의한다.

### 사진·사건 연결 구현 순서

1. [x] 전체 갤러리 자동 조회 경로와 지도 동기화 의존성을 정리한다. 기존 데이터와 테이블을 보존한다.
2. [x] 미디어 어댑터를 활용해 Outing 시간 범위의 후보를 페이징하고 권한·빈 결과를 처리한다. 개발용 설정 진입점에서 조회할 수 있다.
3. [x] 기기가 제공하는 사진 유형 신호를 필터에 연결하고 후보 목록과 선택·해제·제외·복원·수동 추가·최종 확정 UI를 개발 화면에 구성한다. 플랫폼별 실기기 검증은 남아 있다.
4. [x] 확정 사진을 테스트 Outing별로 별도 개발용 SQLite에 저장·복원한다. 확정 재시도와 Outing별 격리를 단위 테스트한다. 서비스 저장 구조 및 기존 DB 업그레이드는 실제 연동 단계에서 검토한다.
5. [ ] 테스트 데이터로 일반 외출과 한 Trip에 속한 여러 Outing을 검증하고, 확정 사진만 AI 입력에 포함하는 경계를 점검한다.
6. [x] 위치 브랜치의 BasePoint Outing 구현을 로컬 통합 브랜치에 반영하고 종료된 Outing의 ID·시작·종료 시각을 개발용 사진 화면에 연결한다.
7. [x] 기록 탭에서 종료된 실제 Outing의 사진 선택·확정을 열고 앱 SQLite에 저장한다. 기존 위치 마이그레이션 뒤에 사진 연결 테이블을 추가한다.
8. [ ] 실제 기기에서 BasePoint 이탈·복귀 → 종료 Outing → 후보 조회 → 사진 확정·재실행 복원을 검증한다.
9. [x] 확정 사진으로 수동 일기를 작성하고 태그를 입력한다. 같은 Outing에서 연결된 일기를 열고 기존 일기 화면에서 수정할 수 있다.
10. [x] 여행을 만들고 종료된 실제 Outing을 추가·이동·해제한다. 여행 상세에서 기존 Outing 사진·일기 화면을 연다.
11. [ ] 여행 수동 편성을 실기기에서 검증한다. 자동 Trip 연동 전 `trips`와 `outings.trip_id`의 공용 마이그레이션 순서, 수동 소속 변경과 자동 판정의 우선순위를 협의한다.
12. [x] Outing 수동 시작·종료, 지난 외출 추가, 종료된 외출 시간 정정을 구현한다.
13. [x] 여행별 SubPoint를 현재 위치 또는 좌표 직접 입력으로 등록·수정한다.
14. [ ] 진행 중 Trip의 수동 종료와 자동 추적의 상태 전환을 연결한다.
15. [ ] 수동 이동·해제 결과의 자동 재분류 우선순위를 확정하고 적용한다.
16. [x] 외출이 연결되지 않은 Trip을 삭제한다. 확인 후 해당 여행의 숙소도 함께 삭제한다.
17. [ ] 이후 AI 작업에서 확정 사진의 분석 입력과 태그·초안 표시를 연결한다.

[12.14 체크리스트](https://app.notion.com/p/4197ec28fef2807a8e3cd6e62c71ef99)는 촬영 시간 기반 후보, GPS 없는 사진 허용, 스크린샷·다운로드 기본 제외, 사용자 요청 시 확정 사진 분석 방향을 기록한다. Trip·SubPoint 연동과 공통 스키마 초안은 위치·공통 담당과 확인한다. 사진·Diary 및 AI 입력·응답의 세부 계약은 구현 전에 확인한다.

### 필기 작업 기록과 남은 실기기 QA

- [x] Complete automated implementation and adversarial hardening for the postcard-style handwriting editor
- [ ] Product owner: run the handed-off physical-device checklist on iPad + Apple Pencil and Galaxy Tab + S Pen

### Handwriting editor milestones

- [x] Separate the floating handwriting toolbar from secondary editor settings
- [x] Use a right-side settings panel on tablets and a bottom sheet on phones
- [x] Keep phone-responsive controls internally while exposing the product entry point on tablets only
- [x] Upgrade handwriting documents to schema v2 with orientation, managed image references, and thumbnail revisions
- [x] Add a versioned SQLite migration and handwriting repository
- [x] Add the editor history foundation for undo and redo
- [x] Add 10-page-limited create, delete, duplicate, orientation inheritance, rotation, and drag reorder controls
- [x] Add serialized one-second autosave, background flush, retry, and revision-safe thumbnails
- [x] Add shared pen, highlighter, eraser, and navigation controls
- [x] Add background presets and custom image backgrounds
- [x] Add managed original/preview images and directly manipulable image/sticker layers
- [x] Add PencilKit and Jetpack Ink adapters backed by a typed snapshot/change contract
- [x] Generate page thumbnail PNGs and provide an in-app preview
- [x] Isolate native ink input behind an extractable `native-ink-view` module contract
- [x] Replace the Android MotionEvent renderer with Jetpack Ink 1.0.0 and Motion Prediction 1.0.0
- [x] Pass Jest, TypeScript, iOS Simulator build, Android debug build, and Android native unit tests
- [x] Prevent page duplication and persistence from bypassing the 1,000-stroke invariant
- [x] Isolate autosave revisions across diary sessions
- [x] Correct layer gestures after viewport zoom/rotation and replace pressure-based pointer detection
- [x] Separate Ink revisions from persistence revisions and keep pending native strokes stable across non-ink edits and undo
- [x] Add lasso selection and one-step bounded movement for multiple ink strokes
- [x] Bound ink points, media layer counts, and original-image storage in addition to page and stroke counts
- [x] Run actual PencilKit stroke round-trip and Jetpack Ink emulator instrumentation tests
- [ ] Product owner: verify fast ink, pressure, tilt, palm rejection, finger navigation, transforms, rotation, and restore on a physical iPad
- [ ] Product owner: run the equivalent physical-device suite on a Galaxy Tab with S Pen
- [ ] Product owner: record 10-page/1,000-stroke and high-resolution-image performance measurements on both target tablets
- [ ] Add full-resolution PNG export and sharing

### Photo location map milestones

기존 사진 지도 개발 이력이다. 아래 완료 표시는 당시 마일스톤을 보존한다. 실기기 검증 대기 항목은 신규 후보 검증과 구분한다.

- [x] Define the photo location marker rules
  - Diary photos always use the diary's saved location
  - Camera roll photos use embedded GPS metadata when available
  - The implemented filter requires GPS for automatic markers. Screenshots and downloads with usable GPS can still appear
  - When the same photo is attached to a diary, show it through the diary marker instead of duplicating it as a library photo marker
- [x] Add a photo location cache schema in SQLite
  - Store media asset id, uri, filename, created time, modified time, width, height, media type, GPS latitude, GPS longitude, source type, and sync status
  - Store the last scanned cursor or timestamp needed for incremental media library sync
  - Add indexes for coordinate lookup, modified time lookup, and source type filtering
- [x] Build a platform media library adapter
  - Request iOS and Android photo permissions through Expo APIs
  - Read media assets incrementally instead of loading the full library on app launch
  - Extract GPS metadata when available
  - Normalize iOS and Android asset fields into one app-level model
- [x] Build incremental photo sync
  - Run a lightweight initial sync after the app opens
  - Continue scanning in small batches using scheduled timers
  - Resume scanning on media library changes and mark reported deletions in the SQLite cache
  - Avoid blocking the first app render
- [x] Merge diary photo markers with cached library photo markers
  - Load diary markers from saved diary locations
  - Load library photo markers from cached GPS coordinates
  - Exclude cache rows with an attached diary ID. The current diary save path does not populate this cache field
  - Group nearby photos and diary points into map clusters
- [x] Add a photo-aware map UI layer
  - Render diary markers and library photo markers with visually distinct states
  - Show a small photo preview or count when a marker is selected
  - Add loading and partial-sync states without blocking map interaction
  - Add an empty state for users with no GPS-tagged photos
- [ ] Add validation and device checks
  - [x] Add the photo location validation checklist
  - [x] Run TypeScript, unit test, and Expo config validation locally
  - [ ] Verify iOS camera photos, screenshots, downloads, and shared images on a device
  - [ ] Verify Android camera photos, screenshots, downloads, and shared images on a device
  - [ ] Test permission denied, limited access, and permission changes on devices
  - [ ] Test a large photo library with incremental sync enabled on a device

### Collection milestones

- [x] Add collection data model and SQLite repository
  - Create `collections` and `collection_diaries` tables
  - Add basic create, update, list, and delete repository methods
  - Prepare migration path from `tripName` and `routeOrder`
- [x] Redesign the Diary tab around collections
  - Show collection cards as the primary Diary tab content
  - Keep an entry point for viewing all diaries
  - Show collection cover photo, title, diary count, and date range
- [x] Add a collection detail screen
  - Show collection metadata and included diaries
  - Navigate from included diaries to diary detail
  - Provide collection edit and delete entry points
- [x] Add diary collection assignment
  - Select a collection when creating a diary
  - Change collection membership when editing a diary
  - Remove a diary from a collection without deleting the diary
- [x] Add collection diary ordering
  - Store `sort_order` in `collection_diaries`
  - Default order by visited time
  - Allow manual order changes later if needed
- [x] Move route lines to collection-based map paths
  - Draw route lines from diaries in the selected collection
  - Use collection order before falling back to visited time
  - Keep tags for search and filtering, not route construction

### Map search milestones

- [x] Add Mapbox place search to the Map tab
  - Show a search overlay on the full map screen
  - Fetch autocomplete suggestions through Mapbox Search Box API
  - Move the map camera to the selected search result
  - Show a temporary marker for the selected search result
  - Keep diary markers, photo markers, and route lines unchanged

---

## Completed

- [x] Keep every photo visible when changing a diary cover photo in the edit screen
- [x] Seed SQLite with starter diary records for local testing
- [x] Allow selecting a diary cover photo from its edit screen
- [x] Persist diary entries, photo metadata, and copied photo files locally with SQLite
- [x] Define the next MVP task
- [x] Restore missing `react-native-svg` install for bookmark icons
- [x] Add tag-based diary search
- [x] Connect diary creation to saved locations
- [x] Add time-based map themes, daily visit routes, animated markers, and clustering
- [x] Build diary detail screen
- [x] Add a dedicated full-size map tab and rename the existing map tab to Home
- [x] Replace the temporary map implementation with Mapbox
- [x] Add current location permission and tracking
- [x] Build diary list screen
- [x] Add initial map integration
- [x] Add bottom tab navigation
- [x] Set up initial app structure and create mock Home Map screen
