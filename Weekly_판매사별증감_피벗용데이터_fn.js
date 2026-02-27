const { chromium } = require('playwright');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

// ==================== 설정 ====================
// 명령줄 인자로 날짜 받기: node Weekly_판매사별증감_피벗용데이터_fn.js 2026-02-07
const args = process.argv.slice(2);

let targetDate;

if (args.length >= 1) {
    targetDate = args[0];
    console.log('\n✅ 명령줄 인자로 날짜 설정됨');
} else {
    // 기본값: 어제 날짜
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    targetDate = formatDate(yesterday);
    console.log('\n📅 날짜 미지정: 어제 날짜 사용');
}

const CONFIG = {
    targetDate: targetDate,
    downloadPath: path.join(__dirname, 'downloads')
};

// ==================== 날짜 포맷 함수 ====================
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDateForUrl(dateStr) {
    return dateStr.replace(/-/g, '/');
}

function formatDateForFile(dateStr) {
    return dateStr.replace(/-/g, '');
}

// ==================== Weekly 판매사별증감 다운로드 ====================
async function downloadWeeklySalesData() {
    console.log('\n' + '='.repeat(70));
    console.log('📊 Weekly 판매사별증감 피벗용 데이터 다운로드');
    console.log('='.repeat(70));
    console.log(`날짜: ${CONFIG.targetDate}\n`);

    const browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    const url = 'https://freesis.kofia.or.kr/stat/FreeSIS.do?parentDivId=MSIS40100000000000&serviceId=STATFND0100100030';

    try {
        console.log('  🌐 페이지 로딩 중...');
        await page.goto(url, { waitUntil: 'networkidle' });
        await page.waitForTimeout(5000);

        // ===== 메뉴 네비게이션 =====
        console.log('  📂 메뉴 탐색: 펀드 > 판매사 > 판매사통계 > 판매사별증감');

        // 1. '펀드' 메뉴 확장
        await page.evaluate(() => {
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
        });
        await page.waitForTimeout(1500);
        console.log('    ✅ 펀드 메뉴 확장');

        // 2. '판매사' 메뉴 클릭
        await page.evaluate(() => {
            const items = document.querySelectorAll('.cl-tree-item, [role="treeitem"]');
            for (const item of items) {
                const text = item.querySelector('.cl-text')?.textContent?.trim();
                const level = item.getAttribute('aria-level');
                if (text === '판매사' && level === '2') {
                    item.click();
                    return true;
                }
            }
            return false;
        });
        await page.waitForTimeout(2000);
        console.log('    ✅ 판매사 메뉴 클릭');

        // 3. '판매사통계' 메뉴 클릭
        await page.evaluate(() => {
            const items = document.querySelectorAll('.cl-tree-item, [role="treeitem"]');
            for (const item of items) {
                const text = item.querySelector('.cl-text')?.textContent?.trim();
                if (text === '판매사통계') {
                    item.click();
                    return true;
                }
            }
            return false;
        });
        await page.waitForTimeout(2000);
        console.log('    ✅ 판매사통계 메뉴 클릭');

        // 4. '판매사별증감' 메뉴 클릭
        await page.evaluate(() => {
            let foundSalesStats = false;
            const items = document.querySelectorAll('.cl-tree-item, [role="treeitem"]');

            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const text = item.querySelector('.cl-text')?.textContent?.trim();
                const level = item.getAttribute('aria-level');

                if (foundSalesStats) {
                    const currentLevel = parseInt(level);
                    if (currentLevel > 3) {
                        if (text === '판매사별증감' || (text.includes('판매사별') && text.includes('증감'))) {
                            item.click();
                            return { success: true, text };
                        }
                    } else {
                        break;
                    }
                }

                if (text === '판매사통계' && level === '3') {
                    foundSalesStats = true;
                }
            }
            return { success: false };
        });
        await page.waitForTimeout(8000);
        console.log('    ✅ 판매사별증감 메뉴 클릭');

        // ===== 날짜 설정 =====
        console.log('\n  📅 날짜 설정 중...');
        const dateStr = CONFIG.targetDate;

        await page.evaluate((dateStr) => {
            const dateInputs = document.querySelectorAll('input[type="text"]');
            for (const input of dateInputs) {
                const value = input.value;
                if (value && value.match(/\d{4}[-\/]\d{2}[-\/]\d{2}/)) {
                    input.focus();
                    input.select();
                    input.value = dateStr;
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                    return true;
                }
            }
            return false;
        }, dateStr);
        await page.waitForTimeout(2000);
        console.log(`    ✅ 날짜: ${dateStr}`);

        // ===== 기간 선택: Weekly =====
        console.log('\n  📆 기간 설정: Weekly 선택');
        try {
            const weeklySelected = await page.evaluate(() => {
                // 라디오 버튼으로 Weekly 찾기
                const radios = document.querySelectorAll('input[type="radio"]');
                for (const radio of radios) {
                    const label = radio.nextElementSibling || radio.parentElement;
                    const labelText = label?.textContent?.trim();
                    if (labelText && (labelText === 'Weekly' || labelText === '주간' || labelText.includes('주간'))) {
                        radio.click();
                        return true;
                    }
                }

                // 레이블로 찾기
                const labels = document.querySelectorAll('label');
                for (const label of labels) {
                    const text = label.textContent?.trim();
                    if (text === 'Weekly' || text === '주간') {
                        label.click();
                        return true;
                    }
                }

                return false;
            });

            if (weeklySelected) {
                await page.waitForTimeout(1500);
                console.log('    ✅ Weekly 선택 완료');
            } else {
                console.log('    ⚠️  Weekly 옵션을 찾지 못했습니다. 기본값으로 진행합니다.');
            }
        } catch (e) {
            console.log('    ⚠️  Weekly 선택 중 오류:', e.message);
        }

        // ===== 펀드/공모 선택 (기본값이 공모일 수 있음) =====
        console.log('\n  🎯 펀드유형: 공모 선택');
        try {
            const publicButton = await page.locator('text=공모').filter({ hasText: /^공모$/ }).first();
            if (await publicButton.count() > 0) {
                await publicButton.click();
                await page.waitForTimeout(1500);
                console.log('    ✅ 공모 선택 완료');
            }
        } catch (e) {
            console.log('    ℹ️  공모가 이미 선택되어 있거나 기본값입니다.');
        }

        // ===== 데이터 유형 선택 및 다운로드 =====
        const dataTypes = [
            { name: '국내설정', keyword: '국내설정' },
            { name: '국내해지', keyword: '국내해지' },
            { name: '전체설정', keyword: '전체설정' },
            { name: '전체해지', keyword: '전체해지' }
        ];

        const downloadedFiles = [];

        console.log('\n  📥 데이터 다운로드 시작...\n');

        for (let i = 0; i < dataTypes.length; i++) {
            const dataType = dataTypes[i];
            console.log(`  [${i + 1}/${dataTypes.length}] ${dataType.name} 다운로드 중...`);

            try {
                // 데이터 유형 선택 (라디오 버튼)
                const selected = await page.evaluate((keyword) => {
                    // 라디오 버튼 찾기
                    const radios = document.querySelectorAll('input[type="radio"]');
                    for (const radio of radios) {
                        const label = radio.nextElementSibling || radio.parentElement;
                        if (label && label.textContent?.includes(keyword)) {
                            radio.click();
                            return { method: 'radio', success: true };
                        }
                    }

                    // 레이블 찾기
                    const labels = document.querySelectorAll('label');
                    for (const label of labels) {
                        if (label.textContent?.trim() === keyword) {
                            label.click();
                            return { method: 'label', success: true };
                        }
                    }

                    return { success: false };
                }, dataType.keyword);

                if (selected.success) {
                    await page.waitForTimeout(1500);
                    console.log(`    ✅ ${dataType.name} 선택 완료`);
                } else {
                    console.log(`    ⚠️  ${dataType.name} 선택 버튼을 찾지 못했습니다. 기본 설정으로 진행합니다.`);
                }

                // 조회 버튼 클릭
                await page.click('a:has-text("조회")');
                await page.waitForTimeout(5000);

                // 로딩 오버레이 대기
                try {
                    await page.waitForSelector('.cl-overlay', { timeout: 3000 });
                    await page.waitForSelector('.cl-overlay', { state: 'hidden', timeout: 20000 });
                } catch (e) {
                    // 오버레이가 없을 수도 있음
                }
                await page.waitForTimeout(3000);

                // Excel 다운로드
                const downloadPromise = page.waitForEvent('download', { timeout: 30000 });

                await page.evaluate(() => {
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
                });

                const download = await downloadPromise;
                const fileName = `Weekly_판매사별증감_${dataType.name}_${formatDateForFile(dateStr)}.xlsx`;
                const savePath = path.join(CONFIG.downloadPath, fileName);
                await download.saveAs(savePath);

                if (fs.existsSync(savePath)) {
                    downloadedFiles.push({ dataType: dataType.name, fileName, filePath: savePath });
                    console.log(`    ✅ 다운로드 완료: ${fileName}`);
                } else {
                    console.log(`    ❌ 파일 저장 실패`);
                }

                await page.waitForTimeout(2000);

            } catch (error) {
                console.log(`    ❌ 실패: ${error.message}`);
            }
        }

        console.log('\n  📊 다운로드 완료 파일 목록:');
        downloadedFiles.forEach((file, index) => {
            console.log(`    ${index + 1}. ${file.fileName}`);
        });

        return downloadedFiles;

    } catch (error) {
        console.error('\n❌ 오류 발생:', error.message);
        console.error(error.stack);
        throw error;
    } finally {
        await browser.close();
        console.log('\n  🔚 브라우저 종료');
    }
}

// ==================== 통합 파일 생성 (선택사항) ====================
async function createCombinedFile(downloadedFiles, targetDate) {
    if (downloadedFiles.length === 0) {
        console.log('\n  ⚠️  통합할 파일이 없습니다.');
        return;
    }

    console.log('\n  📦 통합 파일 생성 중...');

    const workbook = XLSX.utils.book_new();

    for (const file of downloadedFiles) {
        try {
            const wb = XLSX.readFile(file.filePath);
            const sheetName = wb.SheetNames[0];
            const sheet = wb.Sheets[sheetName];

            // 통합 워크북에 시트 추가
            XLSX.utils.book_append_sheet(workbook, sheet, file.dataType);
            console.log(`    ✅ ${file.dataType} 시트 추가`);
        } catch (error) {
            console.log(`    ❌ ${file.dataType} 처리 실패: ${error.message}`);
        }
    }

    const outputName = `Weekly_판매사별증감_피벗용_통합_${formatDateForFile(targetDate)}.xlsx`;
    const outputPath = path.join(CONFIG.downloadPath, outputName);
    XLSX.writeFile(workbook, outputPath);

    console.log(`  ✅ 통합 파일 생성 완료: ${outputName}`);
    return outputPath;
}

// ==================== 메인 실행 ====================
async function main() {
    console.log('\n' + '╔' + '═'.repeat(68) + '╗');
    console.log('║' + ' '.repeat(14) + 'Weekly 판매사별증감 피벗용 데이터 다운로드' + ' '.repeat(14) + '║');
    console.log('╚' + '═'.repeat(68) + '╝');
    console.log(`\n📅 조회 날짜: ${CONFIG.targetDate}`);
    console.log(`📂 저장 위치: ${CONFIG.downloadPath}`);
    console.log(`📊 다운로드 데이터: 국내설정, 국내해지, 전체설정, 전체해지 (Weekly)\n`);

    // downloads 폴더 생성
    if (!fs.existsSync(CONFIG.downloadPath)) {
        fs.mkdirSync(CONFIG.downloadPath, { recursive: true });
    }

    const startTime = Date.now();

    try {
        const downloadedFiles = await downloadWeeklySalesData();

        // 통합 파일 생성
        await createCombinedFile(downloadedFiles, CONFIG.targetDate);

        const endTime = Date.now();
        const duration = ((endTime - startTime) / 1000 / 60).toFixed(1);

        console.log('\n' + '='.repeat(70));
        console.log('🎉 작업 완료!');
        console.log('='.repeat(70));
        console.log(`⏱️  소요 시간: ${duration}분`);
        console.log(`📂 저장 위치: ${CONFIG.downloadPath}\n`);

    } catch (error) {
        console.error('\n❌ 작업 실패:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

main().catch(console.error);
