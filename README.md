# MemoryMap

> 위치 기반 외출·여행 기록 및 다이어리 앱

## 📖 About

MemoryMap은 거점·세미거점과 지오펜스를 바탕으로 외출과 여행을 구분하고, 사용자가 확정한 사진을 기반으로 태그와 다이어리 초안을 만드는 앱이다. [프로젝트 개요](docs/PROJECT_OVERVIEW.md)

## ✨ Main Features

- 현재 `main`에서 제공하는 기능은 지도·장소 검색, 다이어리·태그 검색, 모음집, iPad PencilKit 및 Android 태블릿 Jetpack Ink 필기 편집이다.
- Outing 시간대 사진 후보 조회, 사진 확정과 연결, Qwen 분석 및 초안 생성은 신규 MVP 개발 범위다.

## 🛠 Tech Stack

React Native, Expo, TypeScript, Mapbox, Expo SQLite. 다이어리 첨부 파일은 앱 관리 디렉터리에 저장한다. [기술 스택](docs/TECH_STACK.md)

## 📂 Project Structure

```text
app/        # 모바일 앱과 iOS·Android 네이티브 프로젝트
docs/       # 기획, 아키텍처, 개발 작업 및 검증 기록
```

## 📄 Documentation

| 문서 | 역할 |
|---|---|
| [PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | 최신 기획과 MVP 범위 |
| [FEATURES.md](docs/FEATURES.md) | 현재 기능과 신규 요구사항 |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | 저장 구조와 연동 경계 |
| [TECH_STACK.md](docs/TECH_STACK.md) | 기술과 개발 환경 |
| [HANDWRITING_EDITOR.md](docs/HANDWRITING_EDITOR.md) | 필기 편집기 |
| [TODO.md](docs/TODO.md) | 선행 협의, 작업 순서와 이력 |

## 🚀 Status

전체 갤러리 자동 조회를 제거했다. 기존 지도 캐시는 조회용으로 유지하며, Outing 시간 범위 후보 조회는 개발 빌드의 설정에서 테스트할 수 있다. BasePoint 관리와 지오펜스 이벤트 저장은 위치 담당 브랜치에 있다. [브랜치별 현황](docs/FEATURES.md#4-location)

## 실행 방법

프로젝트 루트의 `.nvmrc`에 지정된 Node.js 20.16.0 환경에서 아래 명령어를 실행합니다.

```bash
cd app
npm ci
npm start
```

의존성이 이미 설치되어 있다면 이후에는 `app` 디렉터리에서 `npm start`만 실행하면 됩니다.

### Android 실기기 USB 연결

개발용 앱이 설치된 Android 기기를 USB로 연결한 경우 아래 명령어로 연결 상태를 확인합니다.

```powershell
adb devices
```

기기가 `device` 상태로 표시되면 Metro 서버의 8081 포트를 휴대폰으로 전달하고 개발 서버를 실행합니다.

```powershell
adb reverse tcp:8081 tcp:8081
npx expo start --dev-client --localhost
```

Metro 터미널에서 `a`를 누르면 연결된 Android 기기에서 앱이 열립니다. USB 케이블을 다시 연결하거나 ADB 서버가 재시작된 경우 `adb reverse tcp:8081 tcp:8081` 명령을 다시 실행해야 합니다.
