/**
 * Playwright를 사용한 IPO 데이터 크롤러
 * http://www.ipostock.co.kr/sub03/ipo02.asp
 */

const { chromium } = require('playwright');

async function scrapeIPODataWithPlaywright() {
    const browser = await chromium.launch({
        headless: true, // 백그라운드 실행
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const context = await browser.newContext({
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        });

        const page = await context.newPage();

        console.log('페이지 로딩 중...');
        await page.goto('http://www.ipostock.co.kr/sub03/ipo02.asp', {
            waitUntil: 'networkidle',
            timeout: 30000
        });

        console.log('페이지 로딩 완료');

        // 페이지 제목 확인
        const title = await page.title();
        console.log(`페이지 제목: ${title}`);

        // 모든 테이블 찾기
        const tables = await page.$$('table');
        console.log(`\n발견된 테이블 수: ${tables.length}\n`);

        const ipoList = [];

        // 각 테이블 분석
        for (let tableIdx = 0; tableIdx < tables.length; tableIdx++) {
            const table = tables[tableIdx];

            // 테이블 속성 가져오기
            const tableInfo = await table.evaluate((el, idx) => {
                const className = el.className || '';
                const id = el.id || '';
                const rows = el.querySelectorAll('tr');

                return {
                    index: idx,
                    className,
                    id,
                    rowCount: rows.length
                };
            }, tableIdx);

            // 테이블 텍스트 내용 확인 (IPO 키워드 포함 여부)
            const tableText = await table.textContent();
            const hasIPOKeywords =
                tableText.includes('수요예측') ||
                tableText.includes('공모가') ||
                tableText.includes('상장일') ||
                tableText.includes('경쟁률');

            const hasDatePattern = /\d{2}\.\d{2}\.\d{2}/.test(tableText);

            if ((hasIPOKeywords || hasDatePattern) && tableInfo.rowCount > 3) {
                console.log(`\n★ 테이블 ${tableIdx + 1}: IPO 데이터 가능성 (행: ${tableInfo.rowCount})`);

                // 테이블 데이터 추출
                const tableData = await table.evaluate(el => {
                    const rows = Array.from(el.querySelectorAll('tr'));
                    return rows.map(row => {
                        const cells = Array.from(row.querySelectorAll('td, th'));
                        return cells.map(cell => cell.textContent.trim());
                    });
                });

                console.log('  첫 3행:');
                tableData.slice(0, 3).forEach((row, idx) => {
                    console.log(`    Row ${idx + 1} (${row.length}개): [${row.slice(0, 8).join(' | ')}]`);
                });

                // IPO 데이터 파싱 시도
                tableData.forEach(row => {
                    // 8개 컬럼을 가진 행 찾기 (수요예측일정, 종목명, 확정공모가, 확정공모금액, 기관경쟁률, 납입일, 상장일, 주간사)
                    if (row.length >= 7 && row[0].match(/\d{2}\.\d{2}\.\d{2}/)) {
                        ipoList.push({
                            demandDate: row[0] || '',
                            stockName: row[1] || '',
                            finalPrice: row[2] || '',
                            finalAmount: row[3] || '',
                            competition: row[4] || '',
                            paymentDate: row[5] || '',
                            listingDate: row[6] || '',
                            underwriter: row[7] || ''
                        });
                    }
                });
            }
        }

        console.log(`\n✓ 총 ${ipoList.length}개의 IPO 일정 수집 완료\n`);

        // 결과 출력
        if (ipoList.length > 0) {
            console.log('수집된 IPO 데이터:');
            ipoList.forEach((ipo, idx) => {
                console.log(`\n${idx + 1}. ${ipo.stockName}`);
                console.log(`   수요예측일정: ${ipo.demandDate}`);
                console.log(`   확정공모가: ${ipo.finalPrice}`);
                console.log(`   상장일: ${ipo.listingDate}`);
                console.log(`   기관경쟁률: ${ipo.competition}`);
            });
        }

        return ipoList;

    } catch (error) {
        console.error('크롤링 오류:', error.message);
        throw error;
    } finally {
        await browser.close();
    }
}

// 실행
if (require.main === module) {
    scrapeIPODataWithPlaywright()
        .then(data => {
            console.log(`\n완료! 총 ${data.length}건의 IPO 일정을 수집했습니다.`);
            process.exit(0);
        })
        .catch(error => {
            console.error('실패:', error);
            process.exit(1);
        });
}

module.exports = { scrapeIPODataWithPlaywright };
