const XLSX = require('xlsx');

function excelDateToJSDate(serial) {
    if (typeof serial === 'string') {
        return serial.replace(/[./]/g, '-');
    }

    const utc_days = Math.floor(serial - 25569);
    const utc_value = utc_days * 86400;
    const date_info = new Date(utc_value * 1000);

    const year = date_info.getFullYear();
    const month = String(date_info.getMonth() + 1).padStart(2, '0');
    const day = String(date_info.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function calculateSellableDate(listingDate, lockupPeriod) {
    if (!listingDate) {
        return '미확약';
    }

    if (!lockupPeriod || lockupPeriod === '' || lockupPeriod === '미확약') {
        return listingDate;
    }

    const lockupStr = lockupPeriod.toString().trim();

    if (lockupStr === 'O' || lockupStr === '○' || lockupStr === '미확약') {
        return listingDate;
    }

    const monthMatch = lockupStr.match(/(\d+)/);
    if (!monthMatch) {
        return listingDate;
    }

    const months = parseInt(monthMatch[1]);
    if (months === 0) {
        return listingDate;
    }

    const dateStr = listingDate.replace(/[./]/g, '-');
    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
        return '오류';
    }

    date.setMonth(date.getMonth() + months);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

console.log('=== 이뮨온시아 배분표 추출 테스트 ===\n');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/no/배분표_이뮨온시아.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

// 종목명 찾기
let stockName = '';
for (let i = 0; i < Math.min(25, data.length); i++) {
    const row = data[i];
    if (row && row[0] === '기업명') {
        if (i + 1 < data.length && data[i + 1][0]) {
            stockName = data[i + 1][0];
            console.log(`종목명 발견 (행 ${i + 2}): ${stockName}`);
            break;
        }
    }
}

// 공모가 찾기 (수정된 로직)
let publicPrice = '';
for (let i = 0; i < Math.min(30, data.length); i++) {
    const row = data[i];
    const rowStr = JSON.stringify(row).toLowerCase();
    // "수요예측가격", "확정공모가", "공모가" 등 다양한 형식 지원
    if (rowStr.includes('수요예측가격') || rowStr.includes('공모가')) {
        console.log(`공모가 관련 행 발견 (행 ${i + 1}):`, row);
        // 2행 아래에서 공모가 추출
        if (i + 2 < data.length && data[i + 2][0]) {
            publicPrice = data[i + 2][0];
            console.log(`공모가 발견 (행 ${i + 3}): ${publicPrice}`);
            break;
        }
    }
}

console.log('\n=== 추출 결과 ===');
console.log('종목명:', stockName);
console.log('공모가:', publicPrice);

// 상장일, 청약일 찾기
let listingDate = '';
let demandForecastDate = '';

for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (!row) continue;

    const rowStr = JSON.stringify(row).toLowerCase();

    if (!listingDate && rowStr.includes('상장일')) {
        for (let j = 0; j < row.length; j++) {
            const cell = row[j];
            if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
                listingDate = excelDateToJSDate(cell);
                break;
            } else if (typeof cell === 'string' && /\d{4}[-./]\d{1,2}[-./]\d{1,2}/.test(cell)) {
                listingDate = cell.replace(/[./]/g, '-');
                break;
            }
        }
    }

    if (!demandForecastDate && (rowStr.includes('청약일') || rowStr.includes('수요예측'))) {
        for (let j = 0; j < row.length; j++) {
            const cell = row[j];
            if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
                demandForecastDate = excelDateToJSDate(cell);
                break;
            } else if (typeof cell === 'string' && /\d{4}[-./]\d{1,2}[-./]\d{1,2}/.test(cell)) {
                demandForecastDate = cell.replace(/[./]/g, '-');
                break;
            }
        }
    }
}

console.log('청약일:', demandForecastDate);
console.log('상장일:', listingDate);

// 펀드 데이터 찾기
console.log('\n=== 펀드 데이터 ===');
const funds = [];

for (let i = 25; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length === 0) continue;

    let fundCode = null;
    let fundName = '';
    let codeIndex = -1;

    if (row[0] == 53404 || row[0] == 53752 || row[0] == 54480 || row[0] == 54391) {
        fundCode = row[0];
        fundName = row[1] || '';
        codeIndex = 0;
    }
    else if (row[2] == 53404 || row[2] == 53752 || row[2] == 54480 || row[2] == 54391) {
        fundCode = row[2];
        fundName = row[0] || '';
        codeIndex = 2;
    }

    if (fundCode) {
        const lockupPeriod = row[3] || '미확약';
        const requestQty = row[4] || 0;
        const allocQty = row[6] || 0;
        const sellableDate = calculateSellableDate(listingDate, lockupPeriod);

        console.log(`\n펀드코드: ${fundCode} (${fundName})`);
        console.log(`  의무보유기간: ${lockupPeriod}`);
        console.log(`  신청수량: ${requestQty.toLocaleString()}, 배분수량: ${allocQty.toLocaleString()}`);
        console.log(`  매도가능일: ${sellableDate}`);

        funds.push({
            code: fundCode,
            name: fundName,
            lockupPeriod: lockupPeriod,
            requestQty: requestQty,
            allocQty: allocQty,
            sellableDate: sellableDate
        });
    }
}

console.log(`\n✓ 총 ${funds.length}개 펀드 발견`);
