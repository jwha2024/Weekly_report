#!/usr/bin/env python3
"""
IPO Stock 웹 스크래핑 - 수요예측일정
http://www.ipostock.co.kr/sub03/ipo02.asp
"""

import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.common.exceptions import TimeoutException, NoSuchElementException
import pandas as pd
import urllib3

# SSL 경고 무시
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

def setup_driver():
    """Chrome 드라이버 설정"""
    options = Options()
    # 헤드리스 모드 (브라우저 창 안 띄움)
    # options.add_argument('--headless')
    options.add_argument('--no-sandbox')
    options.add_argument('--disable-dev-shm-usage')
    options.add_argument('--disable-gpu')
    options.add_argument('--ignore-certificate-errors')
    options.add_argument('--allow-insecure-localhost')

    # User-Agent 설정
    options.add_argument('user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36')

    driver = webdriver.Chrome(options=options)
    return driver

def scrape_ipostock_data(url):
    """IPO Stock 데이터 스크래핑"""
    driver = setup_driver()

    try:
        print(f"페이지 로딩 중: {url}")
        driver.get(url)

        # 페이지 로딩 대기
        time.sleep(5)

        # 페이지 제목 확인
        print(f"페이지 제목: {driver.title}")

        # 페이지가 완전히 로드될 때까지 대기
        wait = WebDriverWait(driver, 20)

        # 테이블 찾기
        try:
            tables = driver.find_elements(By.TAG_NAME, "table")
            print(f"\n발견된 테이블 수: {len(tables)}")

            if tables:
                all_data = []

                for idx, table in enumerate(tables):
                    print(f"\n{'='*60}")
                    print(f"테이블 {idx + 1} 분석 중...")
                    print('='*60)

                    # 테이블 클래스 및 ID 확인
                    table_class = table.get_attribute('class')
                    table_id = table.get_attribute('id')
                    print(f"테이블 Class: {table_class}")
                    print(f"테이블 ID: {table_id}")

                    # 테이블 헤더 추출
                    headers = []
                    try:
                        # thead 내의 th 찾기
                        thead = table.find_element(By.TAG_NAME, "thead")
                        header_cells = thead.find_elements(By.TAG_NAME, "th")
                        headers = [h.text.strip() for h in header_cells if h.text.strip()]

                        if not headers:
                            # tr 내의 th 찾기
                            header_cells = table.find_elements(By.TAG_NAME, "th")
                            headers = [h.text.strip() for h in header_cells if h.text.strip()]

                        print(f"헤더: {headers}")
                    except:
                        print("헤더를 찾을 수 없습니다.")

                    # 테이블 데이터 행 추출
                    try:
                        tbody = table.find_element(By.TAG_NAME, "tbody")
                        rows = tbody.find_elements(By.TAG_NAME, "tr")
                    except:
                        rows = table.find_elements(By.TAG_NAME, "tr")

                    table_data = []

                    print(f"총 행 수: {len(rows)}")

                    for row_idx, row in enumerate(rows):
                        cells = row.find_elements(By.TAG_NAME, "td")

                        if cells:
                            row_data = []
                            for cell in cells:
                                # 링크가 있는 경우 링크도 추출
                                try:
                                    link = cell.find_element(By.TAG_NAME, "a")
                                    href = link.get_attribute('href')
                                    text = cell.text.strip()
                                    row_data.append(f"{text} [{href}]" if href else text)
                                except:
                                    row_data.append(cell.text.strip())

                            if any(row_data):  # 빈 행이 아닌 경우만 추가
                                table_data.append(row_data)
                                if row_idx < 10:  # 처음 10개 행 출력
                                    print(f"  Row {row_idx + 1}: {row_data}")

                    if table_data:
                        print(f"\n추출된 데이터 행 수: {len(table_data)}")

                        # DataFrame으로 변환
                        if headers and len(table_data) > 0:
                            # 헤더 개수와 데이터 열 개수 맞추기
                            max_cols = max(len(row) for row in table_data)

                            if len(headers) == max_cols:
                                df = pd.DataFrame(table_data, columns=headers)
                            elif len(headers) < max_cols:
                                # 헤더가 부족한 경우 추가
                                headers += [f'열{i+1}' for i in range(len(headers), max_cols)]
                                df = pd.DataFrame(table_data, columns=headers)
                            else:
                                # 헤더가 더 많은 경우 데이터만 사용
                                df = pd.DataFrame(table_data)
                        else:
                            df = pd.DataFrame(table_data)

                        # CSV 파일로 저장
                        filename = f"ipostock_demand_forecast_table_{idx + 1}.csv"
                        df.to_csv(filename, index=False, encoding='utf-8-sig')
                        print(f"✓ 데이터 저장 완료: {filename}")

                        # 데이터 미리보기
                        print(f"\n데이터 미리보기 (처음 5행):")
                        print(df.head())

                        all_data.append({
                            'table_index': idx + 1,
                            'headers': headers,
                            'data': table_data,
                            'dataframe': df
                        })
                    else:
                        print("  (데이터 없음)")

                return all_data

            else:
                print("\n테이블을 찾을 수 없습니다.")

                # 프레임이 있는지 확인
                frames = driver.find_elements(By.TAG_NAME, "frame")
                iframes = driver.find_elements(By.TAG_NAME, "iframe")

                print(f"\n발견된 프레임 수: {len(frames)}")
                print(f"발견된 아이프레임 수: {len(iframes)}")

                if frames or iframes:
                    print("\n프레임 기반 페이지입니다. 각 프레임을 확인합니다...")

                    all_frames = frames + iframes
                    for frame_idx, frame in enumerate(all_frames):
                        try:
                            frame_name = frame.get_attribute('name')
                            frame_src = frame.get_attribute('src')
                            print(f"\n프레임 {frame_idx + 1}:")
                            print(f"  이름: {frame_name}")
                            print(f"  소스: {frame_src}")

                            # 프레임으로 전환
                            driver.switch_to.frame(frame)

                            # 프레임 내의 테이블 찾기
                            frame_tables = driver.find_elements(By.TAG_NAME, "table")
                            print(f"  테이블 수: {len(frame_tables)}")

                            # 다시 메인 프레임으로 돌아가기
                            driver.switch_to.default_content()

                        except Exception as e:
                            print(f"  프레임 처리 오류: {e}")
                            driver.switch_to.default_content()

                # 페이지 소스 저장
                with open('ipostock_page_source.html', 'w', encoding='utf-8') as f:
                    f.write(driver.page_source)
                print("\n페이지 소스를 ipostock_page_source.html에 저장했습니다.")

                # 스크린샷 저장
                driver.save_screenshot('ipostock_screenshot.png')
                print("스크린샷을 ipostock_screenshot.png에 저장했습니다.")

                return None

        except Exception as e:
            print(f"\n오류 발생: {e}")

            # 스크린샷 저장
            driver.save_screenshot('ipostock_error.png')
            print("오류 스크린샷을 ipostock_error.png에 저장했습니다.")

            # 페이지 소스 저장
            with open('ipostock_error_source.html', 'w', encoding='utf-8') as f:
                f.write(driver.page_source)
            print("오류 시 페이지 소스를 ipostock_error_source.html에 저장했습니다.")

            return None

    finally:
        driver.quit()
        print("\n브라우저 종료")

def main():
    url = "http://www.ipostock.co.kr/sub03/ipo02.asp"

    print("="*60)
    print("IPO Stock 수요예측일정 웹 스크래핑 시작")
    print("="*60)
    print(f"대상 URL: {url}\n")

    data = scrape_ipostock_data(url)

    if data:
        print(f"\n{'='*60}")
        print(f"완료: 총 {len(data)}개의 테이블 데이터를 추출했습니다.")
        print("="*60)

        for item in data:
            print(f"\n테이블 {item['table_index']}:")
            print(f"  - 행 수: {len(item['data'])}")
            print(f"  - 열 수: {len(item['data'][0]) if item['data'] else 0}")
            print(f"  - 저장 파일: ipostock_demand_forecast_table_{item['table_index']}.csv")
    else:
        print("\n데이터 추출 실패.")
        print("ipostock_page_source.html과 스크린샷을 확인하여 페이지 구조를 분석하세요.")

if __name__ == "__main__":
    main()
