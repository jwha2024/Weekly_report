#!/usr/bin/env python3
"""
KOFIA 회사별설정규모 데이터 다운로드
- 국내설정
- 국내순자산
- 전체설정
- 전체순자산
"""

import time
import sys
import os
from datetime import datetime, timedelta
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
import pandas as pd
from pathlib import Path

# ==================== 설정 ====================
def get_config():
    """명령줄 인자로 날짜 받기"""
    if len(sys.argv) >= 2:
        target_date = sys.argv[1]
        print('\n✅ 명령줄 인자로 날짜 설정됨')
    else:
        # 기본값: 어제 날짜
        yesterday = datetime.now() - timedelta(days=1)
        target_date = yesterday.strftime('%Y-%m-%d')
        print('\n📅 날짜 미지정: 어제 날짜 사용')

    download_path = os.path.join(os.getcwd(), 'downloads')

    return {
        'target_date': target_date,
        'download_path': download_path
    }

# ==================== Chrome 드라이버 설정 ====================
def setup_driver(download_path):
    """Chrome 드라이버 설정"""
    options = Options()
    options.add_argument('--headless')
    options.add_argument('--no-sandbox')
    options.add_argument('--disable-dev-shm-usage')
    options.add_argument('--disable-gpu')

    # 다운로드 경로 설정
    prefs = {
        "download.default_directory": download_path,
        "download.prompt_for_download": False,
        "download.directory_upgrade": True,
        "safebrowsing.enabled": True
    }
    options.add_experimental_option("prefs", prefs)

    driver = webdriver.Chrome(options=options)
    return driver

# ==================== 날짜 포맷 함수 ====================
def format_date_for_file(date_str):
    """YYYY-MM-DD -> YYYYMMDD"""
    return date_str.replace('-', '')

# ==================== 회사별설정규모 다운로드 ====================
def download_company_assets(config):
    """회사별설정규모 데이터 다운로드"""
    print('\n' + '=' * 70)
    print('📊 회사별설정규모 데이터 다운로드')
    print('=' * 70)
    print(f"날짜: {config['target_date']}\n")

    driver = setup_driver(config['download_path'])
    url = 'https://freesis.kofia.or.kr/stat/FreeSIS.do?parentDivId=MSIS40100000000000&serviceId=STATFND0100100030'

    downloaded_files = []

    try:
        print('  🌐 페이지 로딩 중...')
        driver.get(url)
        time.sleep(10)

        # ===== 메뉴 네비게이션 =====
        print('  📂 메뉴 탐색: 펀드 > 회사 > 운용사통계 > 회사별설정규모')

        # 1. '펀드' 메뉴 확장
        driver.execute_script("""
            const items = document.querySelectorAll('.cl-tree-item, [role="treeitem"]');
            for (const item of items) {
                const text = item.querySelector('.cl-text')?.textContent?.trim();
                if (text === '펀드') {
                    const isExpanded = item.getAttribute('aria-expanded') === 'true';
                    if (!isExpanded) item.click();
                    return true;
                }
            }
            return false;
        """)
        time.sleep(1.5)
        print('    ✅ 펀드 메뉴 확장')

        # 2. '회사' 메뉴 클릭
        driver.execute_script("""
            const items = document.querySelectorAll('.cl-tree-item, [role="treeitem"]');
            for (const item of items) {
                const text = item.querySelector('.cl-text')?.textContent?.trim();
                const level = item.getAttribute('aria-level');
                if (text === '회사' && level === '2') {
                    item.click();
                    return true;
                }
            }
            return false;
        """)
        time.sleep(2)
        print('    ✅ 회사 메뉴 클릭')

        # 3. '운용사통계' 메뉴 클릭
        driver.execute_script("""
            const items = document.querySelectorAll('.cl-tree-item, [role="treeitem"]');
            for (const item of items) {
                const text = item.querySelector('.cl-text')?.textContent?.trim();
                if (text === '운용사통계') {
                    item.click();
                    return true;
                }
            }
            return false;
        """)
        time.sleep(2)
        print('    ✅ 운용사통계 메뉴 클릭')

        # 4. '회사별설정규모' 메뉴 클릭
        driver.execute_script("""
            let foundCompanyStats = false;
            const items = document.querySelectorAll('.cl-tree-item, [role="treeitem"]');

            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const text = item.querySelector('.cl-text')?.textContent?.trim();
                const level = item.getAttribute('aria-level');

                if (foundCompanyStats) {
                    const currentLevel = parseInt(level);
                    if (currentLevel > 3) {
                        if (text === '회사별설정규모' || (text.includes('회사별') && text.includes('설정규모'))) {
                            item.click();
                            return { success: true, text };
                        }
                    } else {
                        break;
                    }
                }

                if (text === '운용사통계' && level === '3') {
                    foundCompanyStats = true;
                }
            }
            return { success: false };
        """)
        time.sleep(8)
        print('    ✅ 회사별설정규모 메뉴 클릭')

        # ===== 날짜 설정 =====
        print('\n  📅 날짜 설정 중...')
        date_str = config['target_date']

        driver.execute_script(f"""
            const dateInputs = document.querySelectorAll('input[type="text"]');
            for (const input of dateInputs) {{
                const value = input.value;
                if (value && value.match(/\\d{{4}}[-\\/]\\d{{2}}[-\\/]\\d{{2}}/)) {{
                    input.focus();
                    input.select();
                    input.value = '{date_str}';
                    input.dispatchEvent(new Event('input', {{ bubbles: true }}));
                    input.dispatchEvent(new Event('change', {{ bubbles: true }}));
                    return true;
                }}
            }}
            return false;
        """)
        time.sleep(2)
        print(f'    ✅ 날짜: {date_str}')

        # ===== 펀드/공모 선택 =====
        print('\n  🎯 펀드유형: 공모 선택')
        try:
            public_buttons = driver.find_elements(By.XPATH, "//label[contains(text(), '공모')]")
            if public_buttons:
                public_buttons[0].click()
                time.sleep(1.5)
                print('    ✅ 공모 선택 완료')
        except Exception as e:
            print('    ℹ️  공모가 이미 선택되어 있거나 기본값입니다.')

        # ===== 4가지 데이터 유형 다운로드 =====
        data_types = [
            {'name': '국내설정', 'keyword': '국내설정'},
            {'name': '국내순자산', 'keyword': '국내순자산'},
            {'name': '전체설정', 'keyword': '전체설정'},
            {'name': '전체순자산', 'keyword': '전체순자산'}
        ]

        print('\n  📥 데이터 다운로드 시작...\n')

        for i, data_type in enumerate(data_types):
            print(f"  [{i+1}/{len(data_types)}] {data_type['name']} 다운로드 중...")

            try:
                # 데이터 유형 선택 (라디오 버튼)
                keyword = data_type['keyword']
                selected = driver.execute_script(f"""
                    const labels = document.querySelectorAll('label');
                    for (const label of labels) {{
                        if (label.textContent?.trim() === '{keyword}') {{
                            label.click();
                            return {{ method: 'label', success: true }};
                        }}
                    }}

                    const radios = document.querySelectorAll('input[type="radio"]');
                    for (const radio of radios) {{
                        const label = radio.nextElementSibling || radio.parentElement;
                        if (label && label.textContent?.includes('{keyword}')) {{
                            radio.click();
                            return {{ method: 'radio', success: true }};
                        }}
                    }}

                    return {{ success: false }};
                """)

                if selected['success']:
                    time.sleep(1.5)
                    print(f'    ✅ {data_type["name"]} 선택 완료')
                else:
                    print(f'    ⚠️  {data_type["name"]} 선택 버튼을 찾지 못했습니다.')

                # 조회 버튼 클릭
                inquiry_buttons = driver.find_elements(By.XPATH, "//a[contains(text(), '조회')]")
                if inquiry_buttons:
                    inquiry_buttons[-1].click()
                    time.sleep(5)

                # 로딩 오버레이 대기
                try:
                    WebDriverWait(driver, 3).until(
                        EC.presence_of_element_located((By.CLASS_NAME, "cl-overlay"))
                    )
                    WebDriverWait(driver, 20).until(
                        EC.invisibility_of_element_located((By.CLASS_NAME, "cl-overlay"))
                    )
                except:
                    pass

                time.sleep(3)

                # 현재 다운로드 폴더의 파일 목록 저장
                before_files = set(os.listdir(config['download_path'])) if os.path.exists(config['download_path']) else set()

                # Excel 다운로드 버튼 클릭
                driver.execute_script("""
                    const elements = Array.from(document.querySelectorAll('a, button, [role="button"]'));
                    for (const el of elements) {
                        const title = el.getAttribute('title') || '';
                        const text = el.textContent || '';
                        if (title === 'EXCEL저장' || title === 'XLS저장' ||
                            title.includes('EXCEL') || text.includes('엑셀') || text.includes('EXCEL')) {
                            el.click();
                            return true;
                        }
                    }
                    return false;
                """)

                # 다운로드 완료 대기 (최대 30초)
                download_complete = False
                for _ in range(30):
                    time.sleep(1)
                    if os.path.exists(config['download_path']):
                        after_files = set(os.listdir(config['download_path']))
                        new_files = after_files - before_files
                        # .crdownload 파일이 없고 새 파일이 있으면 다운로드 완료
                        if new_files and not any(f.endswith('.crdownload') for f in after_files):
                            new_file = list(new_files)[0]
                            old_path = os.path.join(config['download_path'], new_file)
                            new_filename = f"회사별설정규모_{data_type['name']}_{format_date_for_file(date_str)}.xls"
                            new_path = os.path.join(config['download_path'], new_filename)

                            # 파일 이름 변경
                            if os.path.exists(old_path):
                                os.rename(old_path, new_path)
                                downloaded_files.append({
                                    'dataType': data_type['name'],
                                    'fileName': new_filename,
                                    'filePath': new_path
                                })
                                print(f'    ✅ 다운로드 완료: {new_filename}')
                                download_complete = True
                                break

                if not download_complete:
                    print(f'    ❌ 다운로드 시간 초과')

                time.sleep(2)

            except Exception as error:
                print(f'    ❌ 실패: {str(error)}')

        if downloaded_files:
            print('\n  📊 다운로드 완료 파일 목록:')
            for idx, file in enumerate(downloaded_files):
                print(f"    {idx+1}. {file['fileName']}")

        return downloaded_files

    except Exception as error:
        print(f'\n❌ 오류 발생: {str(error)}')
        import traceback
        traceback.print_exc()
        raise error

    finally:
        driver.quit()
        print('\n  🔚 브라우저 종료')

# ==================== 통합 파일 생성 ====================
def create_combined_file(downloaded_files, target_date, download_path):
    """통합 Excel 파일 생성"""
    if not downloaded_files:
        print('\n  ⚠️  통합할 파일이 없습니다.')
        return

    print('\n  📦 통합 파일 생성 중...')

    output_filename = f"회사별설정규모_통합_{format_date_for_file(target_date)}.xlsx"
    output_path = os.path.join(download_path, output_filename)

    with pd.ExcelWriter(output_path, engine='openpyxl') as writer:
        for file in downloaded_files:
            try:
                # Excel 파일 읽기
                df = pd.read_excel(file['filePath'])

                # 시트 이름으로 저장
                df.to_excel(writer, sheet_name=file['dataType'], index=False)
                print(f"    ✅ {file['dataType']} 시트 추가")
            except Exception as e:
                print(f"    ❌ {file['dataType']} 처리 실패: {str(e)}")

    print(f'  ✅ 통합 파일 생성 완료: {output_filename}')
    return output_path

# ==================== 메인 실행 ====================
def main():
    """메인 실행 함수"""
    config = get_config()

    print('\n' + '╔' + '=' * 68 + '╗')
    print('║' + ' ' * 18 + '회사별설정규모 다운로드 시스템' + ' ' * 18 + '║')
    print('╚' + '=' * 68 + '╝')
    print(f"\n📅 조회 날짜: {config['target_date']}")
    print(f"📂 저장 위치: {config['download_path']}")
    print(f"📊 다운로드 데이터: 국내설정, 국내순자산, 전체설정, 전체순자산\n")

    # downloads 폴더 생성
    os.makedirs(config['download_path'], exist_ok=True)

    start_time = time.time()

    try:
        downloaded_files = download_company_assets(config)

        # 통합 파일 생성
        create_combined_file(downloaded_files, config['target_date'], config['download_path'])

        end_time = time.time()
        duration = (end_time - start_time) / 60

        print('\n' + '=' * 70)
        print('🎉 작업 완료!')
        print('=' * 70)
        print(f"⏱️  소요 시간: {duration:.1f}분")
        print(f"📂 저장 위치: {config['download_path']}\n")

    except Exception as error:
        print(f'\n❌ 작업 실패: {str(error)}')
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()
