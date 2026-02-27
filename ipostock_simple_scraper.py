#!/usr/bin/env python3
"""
IPO Stock 웹 스크래핑 (Simple Version)
http://www.ipostock.co.kr/sub03/ipo02.asp
"""

import requests
from bs4 import BeautifulSoup
import pandas as pd
import warnings
import urllib3

# SSL 경고 무시
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
warnings.filterwarnings('ignore')

def scrape_ipostock_data(url):
    """IPO Stock 데이터 스크래핑"""

    try:
        print(f"페이지 로딩 중: {url}")

        # 헤더 설정
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
        }

        # HTTP 요청 (SSL 검증 무시)
        response = requests.get(url, headers=headers, verify=False, timeout=30)
        response.raise_for_status()

        # 인코딩 설정 (한글 깨짐 방지)
        response.encoding = 'euc-kr'  # 한국 웹사이트는 대부분 euc-kr 사용

        print(f"응답 상태 코드: {response.status_code}")
        print(f"응답 인코딩: {response.encoding}")

        # HTML 파싱
        soup = BeautifulSoup(response.text, 'lxml')

        # 페이지 제목 확인
        title = soup.title.string if soup.title else "제목 없음"
        print(f"페이지 제목: {title}")

        # 테이블 찾기
        tables = soup.find_all('table')
        print(f"\n발견된 테이블 수: {len(tables)}")

        if not tables:
            print("\n테이블을 찾을 수 없습니다.")

            # HTML 저장
            with open('ipostock_page_source.html', 'w', encoding='utf-8') as f:
                f.write(soup.prettify())
            print("페이지 소스를 ipostock_page_source.html에 저장했습니다.")

            return None

        all_data = []

        for idx, table in enumerate(tables):
            print(f"\n{'='*60}")
            print(f"테이블 {idx + 1} 분석 중...")
            print('='*60)

            # 테이블 클래스 및 ID 확인
            table_class = table.get('class', '')
            table_id = table.get('id', '')
            print(f"테이블 Class: {table_class}")
            print(f"테이블 ID: {table_id}")

            # 헤더 추출
            headers = []
            thead = table.find('thead')

            if thead:
                header_rows = thead.find_all('tr')
                for row in header_rows:
                    ths = row.find_all(['th', 'td'])
                    row_headers = [th.get_text(strip=True) for th in ths]
                    if row_headers and any(row_headers):
                        headers.extend(row_headers)
            else:
                # thead가 없으면 첫 번째 tr에서 th 찾기
                first_row = table.find('tr')
                if first_row:
                    ths = first_row.find_all('th')
                    if ths:
                        headers = [th.get_text(strip=True) for th in ths]

            print(f"헤더: {headers}")

            # 데이터 행 추출
            tbody = table.find('tbody')
            if tbody:
                rows = tbody.find_all('tr')
            else:
                rows = table.find_all('tr')

            table_data = []

            print(f"총 행 수: {len(rows)}")

            for row_idx, row in enumerate(rows):
                # td 태그 찾기
                cells = row.find_all('td')

                if cells:
                    row_data = []
                    for cell in cells:
                        # 링크가 있는 경우
                        link = cell.find('a')
                        if link and link.get('href'):
                            href = link.get('href')
                            text = cell.get_text(strip=True)
                            # 상대 경로를 절대 경로로 변환
                            if href.startswith('/') or not href.startswith('http'):
                                base_url = 'http://www.ipostock.co.kr'
                                href = base_url + href if href.startswith('/') else base_url + '/' + href
                            row_data.append(f"{text}")
                        else:
                            row_data.append(cell.get_text(strip=True))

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

                    # 헤더에서 빈 값 제거하고 정리
                    headers = [h for h in headers if h]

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
                filename = f"ipostock_table_{idx + 1}.csv"
                df.to_csv(filename, index=False, encoding='utf-8-sig')
                print(f"✓ 데이터 저장 완료: {filename}")

                # 데이터 미리보기
                print(f"\n데이터 미리보기 (처음 5행):")
                print(df.head().to_string())

                all_data.append({
                    'table_index': idx + 1,
                    'headers': headers if headers else list(df.columns),
                    'data': table_data,
                    'dataframe': df
                })
            else:
                print("  (데이터 없음)")

        return all_data

    except requests.exceptions.RequestException as e:
        print(f"\n네트워크 오류 발생: {e}")
        return None
    except Exception as e:
        print(f"\n오류 발생: {e}")
        import traceback
        traceback.print_exc()
        return None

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
            print(f"  - 저장 파일: ipostock_table_{item['table_index']}.csv")
    else:
        print("\n데이터 추출 실패.")
        print("ipostock_page_source.html을 확인하여 페이지 구조를 분석하세요.")

if __name__ == "__main__":
    main()
