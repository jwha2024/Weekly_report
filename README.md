# MIDAS MARKETING Platform

> 마케팅 업무 효율화를 위한 통합 플랫폼

## 📌 프로젝트 소개

MIDAS MARKETING Platform은 금융권 마케팅 팀을 위한 업무 자동화 및 데이터 분석 플랫폼입니다.

### 주요 기능

- **💰 순자산 조회**: 금융투자협회 데이터 크롤링 및 실시간 조회
- **📊 리포트 생성**: 주간/월간 성과 리포트 자동 생성
- **📁 파일 관리**: 마케팅 자료 업로드/다운로드 및 관리
- **📅 일정 관리**: 캠페인 일정 및 마감일 관리
- **🤖 AI 분석**: 데이터 기반 인사이트 및 개선 방안 제안
- **📈 성과 추적**: KPI, ROI, 전환율 실시간 모니터링

## 🚀 빠른 시작

### 1. 웹 대시보드 실행

```bash
# Python 웹 서버 실행
python3 -m http.server 8080

# 브라우저에서 접속
# http://localhost:8080/marketing_page.html
```

### 2. 필수 패키지 설치

```bash
# Python 패키지 설치
pip install -r requirements.txt

# Node.js 패키지 설치
npm install
```

## 📂 프로젝트 구조

```
.
├── marketing_page.html           # 메인 업무 대시보드
├── dashboard.html                 # 기존 대시보드
│
├── IPO 분석 도구/
│   ├── ipo_scraper_playwright.js  # Playwright 기반 스크래퍼
│   ├── ipo_scraper_api.js         # API 기반 스크래퍼
│   ├── analyze_*.js               # 각종 분석 스크립트
│   └── test_*.js                  # 테스트 스크립트
│
├── 펀드 데이터/
│   ├── kofia_scraper.py           # 금융투자협회 크롤러
│   ├── 회사별설정규모_다운로드.js    # 설정 규모 다운로드
│   └── 설정해지.js                # 설정/해지 데이터
│
└── 기타/
    ├── fund_status.html           # 펀드 현황 뷰어
    ├── excel_extractor.html       # 엑셀 데이터 추출기
    └── Weekly_판매사별증감_*.js    # 주간 리포트 생성

```

## 🛠️ 주요 스크립트

### IPO 분석

```bash
# IPO 데이터 스크래핑 (Playwright)
node ipo_scraper_playwright.js

# 특정 회사 분석
node analyze_lg_cns.js
node analyze_rokit.js
node analyze_immunoncia.js
```

### 펀드 데이터 수집

```bash
# 금융투자협회 데이터 크롤링
python kofia_scraper.py

# 회사별 설정 규모 다운로드
node 회사별설정규모_다운로드.js
```

### 락업 분석

```bash
# 락업 기간 확인
node check_lockup.js

# 락업 데이터 검증
node test_lockup_days.js
```

## 📊 대시보드 기능

### 실시간 통계
- 총 순자산
- 관리 펀드 수
- 오늘 업데이트 건수
- 대기 중인 작업

### 펀드 순자산 현황
- 펀드명별 순자산 조회
- 전일 대비 변동률
- 상태 모니터링

### 빠른 작업
- 파일 업로드
- 일정 추가
- 리포트 생성
- 협회 데이터 조회

## 🔧 설정

### Chrome Driver 설치 (Python 스크립트용)

```bash
pip install webdriver-manager
```

### Playwright 설치 (Node.js 스크립트용)

```bash
npx playwright install chromium
```

## 📝 개발 가이드

### 새로운 분석 스크립트 추가

1. `analyze_*.js` 형식으로 파일 생성
2. 기존 스크립트 구조 참고
3. 테스트 파일 `test_*.js` 작성

### 대시보드 커스터마이징

`marketing_page.html`의 주요 섹션:
- `.sidebar`: 사이드바 메뉴
- `.stats-grid`: 통계 카드
- `.dashboard-grid`: 메인 컨텐츠 영역
- `.features-grid`: 기능 카드

## ⚠️ 주의사항

- 웹 스크래핑은 해당 사이트의 이용약관을 준수해야 합니다
- 과도한 요청은 IP 차단의 원인이 될 수 있습니다
- 상업적 사용 전에 관련 기관의 허가를 받으세요
- 민감한 데이터는 `.gitignore`에 추가하세요

## 🔐 보안

다음 파일들은 Git에 포함되지 않습니다:
- `.env` - 환경 변수
- `*.csv` - 데이터 파일
- `*.xls`, `*.xlsx` - 엑셀 파일
- `node_modules/` - Node 패키지
- `venv/` - Python 가상환경

## 📄 라이선스

이 프로젝트는 내부 업무용으로 개발되었습니다.

## 🤝 기여

버그 리포트 및 기능 제안은 Issues를 통해 등록해주세요.

---

**개발**: MIDAS Asset Management
**최종 업데이트**: 2026-02-27
