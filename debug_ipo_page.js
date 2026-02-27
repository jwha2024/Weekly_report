/**
 * IPO 페이지 구조 디버깅 스크립트
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const iconv = require('iconv-lite');

async function debugIPOPage() {
    try {
        const url = 'http://www.ipostock.co.kr/sub03/ipo02.asp';

        console.log('페이지 다운로드 중...');

        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            },
            responseType: 'arraybuffer',
            timeout: 30000
        });

        // EUC-KR 디코딩
        const html = iconv.decode(response.data, 'EUC-KR');

        // HTML 파일 저장
        fs.writeFileSync('/home/jwha/ipo_page_source.html', html, 'utf-8');
        console.log('✓ HTML 소스 저장: /home/jwha/ipo_page_source.html');

        const $ = cheerio.load(html);

        // 모든 테이블 분석
        const tables = $('table');
        console.log(`\n총 테이블 수: ${tables.length}\n`);

        tables.each((idx, table) => {
            const $table = $(table);

            // 테이블 속성
            const tableClass = $table.attr('class') || '';
            const tableId = $table.attr('id') || '';
            const border = $table.attr('border') || '';
            const width = $table.attr('width') || '';

            // 행 수
            const rows = $table.find('tr');
            const hasHeader = $table.find('thead').length > 0 || $table.find('th').length > 0;

            console.log(`\n테이블 ${idx + 1}:`);
            console.log(`  Class: "${tableClass}"`);
            console.log(`  ID: "${tableId}"`);
            console.log(`  Border: "${border}"`);
            console.log(`  Width: "${width}"`);
            console.log(`  행 수: ${rows.length}`);
            console.log(`  헤더 존재: ${hasHeader}`);

            // 첫 3행 출력
            if (rows.length > 0) {
                console.log('  첫 3행:');
                rows.slice(0, 3).each((rowIdx, row) => {
                    const cells = $(row).find('td, th');
                    const cellTexts = cells.map((i, cell) => $(cell).text().trim()).get();
                    console.log(`    Row ${rowIdx + 1} (${cells.length}개 셀): [${cellTexts.join(' | ')}]`);
                });
            }

            // IPO 데이터처럼 보이는 테이블 찾기
            // (날짜 형식이 있거나 "수요예측", "공모가" 등의 키워드 포함)
            const tableText = $table.text();
            const hasIPOKeywords =
                tableText.includes('수요예측') ||
                tableText.includes('공모가') ||
                tableText.includes('상장일') ||
                tableText.includes('기관경쟁률');

            const hasDatePattern = /\d{2}\.\d{2}\.\d{2}/.test(tableText);

            if (hasIPOKeywords || hasDatePattern) {
                console.log(`  ★ IPO 데이터 가능성: ${hasIPOKeywords ? 'IPO 키워드 발견' : '날짜 패턴 발견'}`);

                // 전체 행 출력
                console.log('  전체 데이터:');
                rows.each((rowIdx, row) => {
                    const cells = $(row).find('td');
                    if (cells.length > 0) {
                        const cellTexts = cells.map((i, cell) => $(cell).text().trim()).get();
                        console.log(`    [${cellTexts.join(' | ')}]`);
                    }
                });
            }
        });

        console.log('\n분석 완료!');

    } catch (error) {
        console.error('오류:', error.message);
    }
}

debugIPOPage();
