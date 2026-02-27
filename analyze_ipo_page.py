"""
IPO 페이지 구조 상세 분석
"""

import requests
from bs4 import BeautifulSoup
import urllib3
import re

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

def analyze_page():
    print('페이지 분석 시작...\n')

    url = 'http://www.ipostock.co.kr/sub03/ipo02.asp'
    headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

    response = requests.get(url, headers=headers, verify=False, timeout=30)
    response.encoding = 'euc-kr'

    soup = BeautifulSoup(response.text, 'html.parser')
    tables = soup.find_all('table')

    print(f'총 {len(tables)}개 테이블 발견\n')

    # 각 테이블 분석
    for idx, table in enumerate(tables):
        text = table.get_text()

        # IPO 관련 키워드 확인
        has_ipo_keywords = any(keyword in text for keyword in
            ['수요예측', '공모가', '상장일', '케이뱅크', '액스비스', '에스팀'])

        if has_ipo_keywords:
            print(f'\n{"="*70}')
            print(f'★ 테이블 {idx + 1}: IPO 데이터 가능성')
            print("="*70)

            # 테이블 행 분석
            rows = table.find_all('tr')
            print(f'행 수: {len(rows)}\n')

            # 처음 15행 출력
            for row_idx, row in enumerate(rows[:15]):
                cells = row.find_all(['td', 'th'])
                if cells:
                    cell_texts = [cell.get_text(strip=True) for cell in cells]
                    print(f'Row {row_idx + 1} ({len(cells)}개 셀):')
                    for i, text in enumerate(cell_texts):
                        if text:  # 빈 텍스트 제외
                            print(f'  [{i}] {text[:50]}')  # 처음 50자만
                    print()

if __name__ == '__main__':
    analyze_page()
