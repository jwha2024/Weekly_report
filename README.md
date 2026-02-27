# KOFIA 펀드 통계 웹 스크래핑

한국 금융투자협회(KOFIA) 펀드 통계 페이지에서 데이터를 자동으로 수집하는 스크립트입니다.

## 설치

```bash
# 필요한 패키지 설치
pip install -r requirements.txt
```

## Chrome Driver 설치

Selenium이 Chrome을 제어하려면 Chrome 브라우저와 ChromeDriver가 필요합니다:

### 자동 설치 방법 (권장)
```python
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

driver = webdriver.Chrome(service=Service(ChromeDriverManager().install()))
```

### 수동 설치 방법
1. Chrome 브라우저 버전 확인: `chrome://version/`
2. [ChromeDriver 다운로드](https://chromedriver.chromium.org/downloads)
3. PATH에 추가하거나 스크립트와 같은 폴더에 저장

## 사용법

```bash
python kofia_scraper.py
```

## 출력 파일

- `kofia_data_table_1.csv` - 첫 번째 테이블 데이터
- `kofia_data_table_2.csv` - 두 번째 테이블 데이터 (존재하는 경우)
- `page_source.html` - 페이지 소스 (디버깅용)
- `error_screenshot.png` - 에러 발생 시 스크린샷

## 설정 변경

### 헤드리스 모드 (브라우저 창 안 띄움)
`kofia_scraper.py` 파일에서 다음 줄의 주석을 해제:
```python
options.add_argument('--headless')
```

### 대기 시간 조정
페이지 로딩이 느린 경우 `time.sleep(5)` 값을 증가:
```python
time.sleep(10)  # 10초로 증가
```

## 문제 해결

### 테이블을 찾을 수 없는 경우
1. `page_source.html` 파일을 확인하여 페이지 구조 분석
2. 브라우저의 개발자 도구(F12)로 실제 selector 확인
3. 스크립트의 대기 시간 증가

### ChromeDriver 오류
- Chrome 브라우저와 ChromeDriver 버전이 일치하는지 확인
- `webdriver-manager`를 사용하면 자동으로 관리됨

## 참고사항

- 웹 스크래핑은 해당 사이트의 이용약관을 준수해야 합니다
- 과도한 요청은 IP 차단의 원인이 될 수 있습니다
- 상업적 사용 전에 KOFIA의 허가를 받으세요
