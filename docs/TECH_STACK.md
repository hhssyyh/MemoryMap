# Tech Stack

## Mobile

- React Native
- Expo
- TypeScript

### 선정 이유

- Android / iOS 동시 지원
- 코드 재사용률 향상
- React 생태계 활용

---

## Map

- Mapbox

### 선정 이유

- 모바일 지도 UI 및 마커 표시 지원
- 지도 스타일 커스터마이징 가능
- 위치 기반 다이어리 기능 확장에 적합

---

## Local storage and device APIs

- Expo SQLite와 버전별 마이그레이션
- Expo FileSystem을 사용하는 앱 관리 파일
- Expo MediaLibrary와 ImagePicker를 사용하는 사진 조회 및 수동 선택
- Expo Location을 사용하는 전경 위치 조회
- iPad PencilKit, Android Jetpack Ink 1.0.0 및 Motion Prediction 1.0.0

Qwen은 신규 MVP의 사진 분석 모델 방향이다. 호출 경로와 응답 계약은 협의 중이다. 위치 브랜치의 Expo TaskManager 사용은 [브랜치별 현황](FEATURES.md#4-location)을 참고한다.

---

## Development Environment

- VS Code
- Android Studio
- IntelliJ IDEA
- GitHub
- Notion
