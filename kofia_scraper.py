#!/usr/bin/env python3
"""
KOFIA 펀드 통계 웹 스크래핑
https://freesis.kofia.or.kr/stat/FreeSIS.do?parentDivId=MSIS40100000000000&serviceId=STATFND0100100030
"""

import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
import pandas as pd

def setup_driver():
    """Chrome 드라이버 설정"""
    options = Options()
    # 헤드리스 모드 (브라우저 창 안 띄움)
    # options.add_argument('--headless')
    options.add_argument('--no-sandbox')
    options.add_argument('--disable-dev-shm-usage')
    options.add_argument('--disable-gpu')

    driver = webdriver.Chrome(options=options)
    return driver

def scrape_kofia_data(url):
    """KOFIA 펀드 통계 데이터 스크래핑"""
    driver = setup_driver()

    try:
        print(f"페이지 로딩 중: {url}")
        driver.get(url)

        # 페이지 로딩 대기 (동적 콘텐츠 로드 시간)
        time.sleep(5)

        # 페이지가 완전히 로드될 때까지 대기
        wait = WebDriverWait(driver, 20)

        # 테이블이 로드될 때까지 대기
        # 실제 테이블의 selector를 확인해야 합니다
        try:
            # 일반적인 테이블 태그를 찾음
            tables = driver.find_elements(By.TAG_NAME, "table")
            print(f"발견된 테이블 수: {len(tables)}")

            if tables:
                # 각 테이블의 데이터 추출
                all_data = []
                for idx, table in enumerate(tables):
                    print(f"\n=== 테이블 {idx + 1} ===")

                    # 테이블 헤더 추출
                    headers = []
                    try:
                        header_rows = table.find_elements(By.TAG_NAME, "th")
                        headers = [header.text.strip() for header in header_rows if header.text.strip()]
                        print(f"헤더: {headers}")
                    except:
                        pass

                    # 테이블 행 추출
                    rows = table.find_elements(By.TAG_NAME, "tr")
                    table_data = []

                    for row in rows:
                        cells = row.find_elements(By.TAG_NAME, "td")
                        if cells:
                            row_data = [cell.text.strip() for cell in cells]
                            table_data.append(row_data)
                            print(row_data)

                    if table_data:
                        # DataFrame으로 변환
                        if headers and len(headers) == len(table_data[0]):
                            df = pd.DataFrame(table_data, columns=headers)
                        else:
                            df = pd.DataFrame(table_data)

                        # CSV 파일로 저장
                        filename = f"kofia_data_table_{idx + 1}.csv"
                        df.to_csv(filename, index=False, encoding='utf-8-sig')
                        print(f"데이터 저장 완료: {filename}")

                        all_data.append({
                            'table_index': idx + 1,
                            'headers': headers,
                            'data': table_data,
                            'dataframe': df
                        })

                return all_data
            else:
                print("테이블을 찾을 수 없습니다.")

                # 페이지 전체 텍스트 출력
                print("\n=== 페이지 콘텐츠 ===")
                body = driver.find_element(By.TAG_NAME, "body")
                print(body.text[:1000])  # 첫 1000자만 출력

                # HTML 소스 저장
                with open('page_source.html', 'w', encoding='utf-8') as f:
                    f.write(driver.page_source)
                print("페이지 소스를 page_source.html에 저장했습니다.")

                return None

        except Exception as e:
            print(f"테이블 추출 중 오류: {e}")

            # 스크린샷 저장
            driver.save_screenshot('error_screenshot.png')
            print("스크린샷을 error_screenshot.png에 저장했습니다.")

            return None

    finally:
        driver.quit()
        print("\n브라우저 종료")

def main():
    url = "https://freesis.kofia.or.kr/stat/FreeSIS.do?parentDivId=MSIS40100000000000&serviceId=STATFND0100100030"

    print("=" * 50)
    print("KOFIA 펀드 통계 웹 스크래핑 시작")
    print("=" * 50)

    data = scrape_kofia_data(url)

    if data:
        print(f"\n총 {len(data)}개의 테이블 데이터를 추출했습니다.")
    else:
        print("\n데이터 추출 실패. page_source.html을 확인하여 페이지 구조를 분석하세요.")

if __name__ == "__main__":
    main()
