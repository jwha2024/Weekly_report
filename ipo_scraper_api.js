/**
 * IPO 일정 크롤링 및 API 서버
 * http://www.ipostock.co.kr/sub03/ipo02.asp 에서 데이터 수집
 */

const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const https = require('https');

const app = express();
const PORT = 3005;

// HTTPS 인증서 검증 무시 (SSL 오류 방지)
const httpsAgent = new https.Agent({
    rejectUnauthorized: false
});

// 미들웨어
app.use(cors());
app.use(express.json());

// IPO 데이터 캐시 (메모리 캐시)
let ipoCache = {
    data: [],
    lastUpdate: null,
    expiryMinutes: 60 // 1시간 캐시
};

/**
 * IPO 데이터 크롤링 함수
 */
async function scrapeIPOData() {
    try {
        console.log('IPO 데이터 크롤링 시작...');

        const url = 'http://www.ipostock.co.kr/sub03/ipo02.asp';

        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml',
                'Accept-Language': 'ko-KR,ko;q=0.9',
            },
            responseType: 'arraybuffer', // 인코딩 처리를 위해
            httpsAgent,
            timeout: 30000
        });

        // EUC-KR 디코딩
        const iconv = require('iconv-lite');
        const html = iconv.decode(response.data, 'EUC-KR');

        const $ = cheerio.load(html);

        const ipoList = [];

        // 테이블 찾기 (여러 패턴 시도)
        const tables = $('table');

        console.log(`발견된 테이블 수: ${tables.length}`);

        // 각 테이블 분석
        tables.each((tableIdx, table) => {
            const $table = $(table);

            // 헤더 찾기
            const headers = [];
            $table.find('thead tr th, tr:first th').each((i, th) => {
                headers.push($(th).text().trim());
            });

            console.log(`테이블 ${tableIdx + 1} 헤더:`, headers);

            // 데이터 행 찾기
            $table.find('tbody tr, tr').each((rowIdx, row) => {
                const $row = $(row);
                const cells = $row.find('td');

                if (cells.length > 0) {
                    const rowData = [];
                    cells.each((i, cell) => {
                        rowData.push($(cell).text().trim());
                    });

                    // IPO 데이터로 보이는 행만 처리 (날짜 형식 포함 여부 체크)
                    if (rowData.length >= 7 && rowData[0].match(/\d{2}\.\d{2}\.\d{2}/)) {
                        const ipoData = {
                            demandDate: rowData[0] || '', // 수요예측일정
                            stockName: rowData[1] || '',  // 종목명
                            finalPrice: rowData[2] || '', // 확정공모가
                            finalAmount: rowData[3] || '', // 확정공모금액
                            competition: rowData[4] || '', // 기관경쟁률
                            paymentDate: rowData[5] || '', // 납입일
                            listingDate: rowData[6] || '', // 상장일
                            underwriter: rowData[7] || ''  // 주간사
                        };

                        // 날짜 파싱 (26.02.10 -> 2026-02-10)
                        ipoData.demandDateParsed = parseDateString(ipoData.demandDate);
                        ipoData.listingDateParsed = parseDateString(ipoData.listingDate);

                        ipoList.push(ipoData);
                    }
                }
            });
        });

        console.log(`✓ 총 ${ipoList.length}개의 IPO 일정 수집 완료`);
        return ipoList;

    } catch (error) {
        console.error('IPO 크롤링 오류:', error.message);
        throw error;
    }
}

/**
 * 날짜 문자열 파싱 (26.02.10 -> 2026-02-10)
 */
function parseDateString(dateStr) {
    if (!dateStr || dateStr === '-') return null;

    const match = dateStr.match(/(\d{2})\.(\d{2})\.(\d{2})/);
    if (match) {
        const year = parseInt(match[1]) + 2000; // 26 -> 2026
        const month = match[2].padStart(2, '0');
        const day = match[3].padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    return null;
}

/**
 * 캐시 유효성 체크
 */
function isCacheValid() {
    if (!ipoCache.lastUpdate) return false;

    const now = new Date();
    const cacheAge = (now - ipoCache.lastUpdate) / 1000 / 60; // 분 단위

    return cacheAge < ipoCache.expiryMinutes;
}

/**
 * API: IPO 일정 조회
 * GET /api/ipo?year=2026&month=2
 */
app.get('/api/ipo', async (req, res) => {
    try {
        const { year, month } = req.query;

        if (!year || !month) {
            return res.status(400).json({
                success: false,
                error: '연도와 월을 입력해주세요'
            });
        }

        // 캐시 확인
        if (!isCacheValid()) {
            console.log('캐시 만료 또는 없음. 새로운 데이터 크롤링...');
            const freshData = await scrapeIPOData();
            ipoCache.data = freshData;
            ipoCache.lastUpdate = new Date();
        } else {
            console.log('캐시 사용 (유효 기간 내)');
        }

        // 연도/월 필터링
        const targetYear = parseInt(year);
        const targetMonth = parseInt(month);

        const filtered = ipoCache.data.filter(ipo => {
            const date = ipo.listingDateParsed || ipo.demandDateParsed;
            if (!date) return false;

            const [y, m] = date.split('-').map(Number);
            return y === targetYear && m === targetMonth;
        });

        console.log(`${year}년 ${month}월 IPO: ${filtered.length}건`);

        res.json({
            success: true,
            data: filtered,
            cached: isCacheValid(),
            lastUpdate: ipoCache.lastUpdate
        });

    } catch (error) {
        console.error('API 오류:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * API: 캐시 강제 갱신
 * POST /api/ipo/refresh
 */
app.post('/api/ipo/refresh', async (req, res) => {
    try {
        console.log('캐시 강제 갱신 요청...');
        const freshData = await scrapeIPOData();
        ipoCache.data = freshData;
        ipoCache.lastUpdate = new Date();

        res.json({
            success: true,
            message: '캐시 갱신 완료',
            count: freshData.length,
            lastUpdate: ipoCache.lastUpdate
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * API: 전체 IPO 목록 조회 (디버깅용)
 * GET /api/ipo/all
 */
app.get('/api/ipo/all', async (req, res) => {
    try {
        if (!isCacheValid()) {
            const freshData = await scrapeIPOData();
            ipoCache.data = freshData;
            ipoCache.lastUpdate = new Date();
        }

        res.json({
            success: true,
            data: ipoCache.data,
            count: ipoCache.data.length,
            lastUpdate: ipoCache.lastUpdate
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * API: 펀드 보유 종목 조회 (기존 fund-holdings-viewer.html용)
 * GET /api/fund/:fundCode/holdings?date=2026-02-21
 */
app.get('/api/fund/:fundCode/holdings', async (req, res) => {
    try {
        const { fundCode } = req.params;
        const { date } = req.query;

        // TODO: 실제 DB 연동 필요
        // 현재는 더미 데이터 반환
        console.log(`펀드 ${fundCode} 보유 종목 조회 (기준일: ${date})`);

        res.json({
            success: true,
            data: []  // 빈 데이터 반환 (DB 연동 필요)
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 서버 시작
app.listen(PORT, () => {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`IPO API 서버가 http://localhost:${PORT} 에서 실행 중입니다`);
    console.log(`${'='.repeat(60)}`);
    console.log('\n사용 가능한 엔드포인트:');
    console.log(`  - GET  /api/ipo?year=2026&month=2       : IPO 일정 조회`);
    console.log(`  - GET  /api/ipo/all                     : 전체 IPO 목록`);
    console.log(`  - POST /api/ipo/refresh                 : 캐시 강제 갱신`);
    console.log(`  - GET  /api/fund/:fundCode/holdings     : 펀드 보유 종목\n`);

    // 서버 시작 시 초기 데이터 크롤링
    console.log('초기 IPO 데이터 로딩 중...\n');
    scrapeIPOData()
        .then(data => {
            ipoCache.data = data;
            ipoCache.lastUpdate = new Date();
            console.log(`✓ 초기 데이터 로딩 완료: ${data.length}건\n`);
        })
        .catch(err => {
            console.error('초기 데이터 로딩 실패:', err.message);
        });
});
