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
    if (!listingDate || !lockupPeriod || lockupPeriod === '미확약' || lockupPeriod === '') {
        return '미확약';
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

console.log('=== LG CNS 배분표 추출 검증 (수정 후) ===\n');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/LG CNS배분표.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

// 종목명, 공모가
const stockName = data[15] ? data[15][0] : '';
const publicPrice = data[20] ? data[20][0] : '';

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

console.log('종목명:', stockName);
console.log('공모가:', publicPrice);
console.log('청약일:', demandForecastDate);
console.log('상장일:', listingDate);

// 펀드 데이터 찾기 (== 사용)
console.log('\n=== 펀드 데이터 (수정된 로직) ===');
const funds = [];

for (let i = 25; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length === 0) continue;

    const fundCode = row[0];

    // 문자열과 숫자 둘 다 처리
    if (fundCode == 53404 || fundCode == 53752 || fundCode == 54480 || fundCode == 54391) {
        const fundName = row[1] || '';
        const lockupPeriod = row[3] || '미확약';
        const requestQty = row[4] || 0;
        const allocQty = row[6] || 0;
        const sellableDate = calculateSellableDate(listingDate, lockupPeriod);

        console.log(`\n펀드코드: ${fundCode}`);
        console.log(`  펀드명: ${fundName}`);
        console.log(`  의무보유기간: ${lockupPeriod}`);
        console.log(`  신청수량: ${requestQty.toLocaleString()}`);
        console.log(`  배분수량: ${allocQty.toLocaleString()}`);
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

if (funds.length === 0) {
    console.log('⚠️ 아직도 펀드 데이터를 찾을 수 없습니다!');
}
