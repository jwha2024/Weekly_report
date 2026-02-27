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

console.log('=== 배정수량 검증 테스트 (이뮨온시아) ===\n');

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
            break;
        }
    }
}

// 공모가 찾기
let publicPrice = '';
for (let i = 0; i < Math.min(30, data.length); i++) {
    const row = data[i];
    const rowStr = JSON.stringify(row).toLowerCase();
    if (rowStr.includes('수요예측가격') || rowStr.includes('공모가')) {
        if (i + 2 < data.length && data[i + 2][0]) {
            publicPrice = data[i + 2][0];
            break;
        }
    }
}

console.log('종목명:', stockName);
console.log('공모가:', publicPrice);

// 상장일 찾기
let listingDate = '';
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
            }
        }
    }
}

console.log('상장일:', listingDate);

// 펀드 데이터 찾기 (배정수량 검증 포함)
console.log('\n=== 펀드 데이터 (배정수량 검증) ===');
const funds = [];

for (let i = 25; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length === 0) continue;

    let fundCode = null;
    let fundName = '';

    if (row[0] == 53404 || row[0] == 53752 || row[0] == 54480 || row[0] == 54391) {
        fundCode = row[0];
        fundName = row[1] || '';
    }
    else if (row[2] == 53404 || row[2] == 53752 || row[2] == 54480 || row[2] == 54391) {
        fundCode = row[2];
        fundName = row[0] || '';
    }

    if (fundCode) {
        const lockupPeriod = row[3] || '미확약';
        const requestQty = row[4] || 0;
        const allocQty = row[6] || 0;

        // 배정수량이 유효한지 확인
        const hasValidAlloc = typeof allocQty === 'number' && allocQty > 0;
        const sellableDate = calculateSellableDate(listingDate, lockupPeriod);

        console.log(`\n펀드코드: ${fundCode} (${fundName})`);
        console.log(`  배정수량 원본값: ${allocQty} (타입: ${typeof allocQty})`);
        console.log(`  배정수량 유효? ${hasValidAlloc ? 'YES ✓' : 'NO ✗'}`);
        console.log(`  신청수량: ${requestQty.toLocaleString()}`);
        console.log(`  배정수량 표시: ${hasValidAlloc ? allocQty.toLocaleString() : '없음'}`);

        funds.push({
            code: fundCode,
            name: fundName,
            lockupPeriod: lockupPeriod,
            requestQty: requestQty,
            allocQty: allocQty,
            sellableDate: sellableDate,
            hasValidAlloc: hasValidAlloc
        });
    }
}

console.log(`\n✓ 총 ${funds.length}개 펀드 발견`);

// DB 저장 시뮬레이션
const validFunds = funds.filter(fund => fund.hasValidAlloc);
console.log(`\n=== DB 저장 시뮬레이션 ===`);
console.log(`전체 펀드: ${funds.length}개`);
console.log(`배정수량 있는 펀드: ${validFunds.length}개`);
console.log(`제외될 펀드: ${funds.length - validFunds.length}개`);

if (validFunds.length < funds.length) {
    console.log('\n제외될 펀드 목록:');
    funds.filter(f => !f.hasValidAlloc).forEach(f => {
        console.log(`  - ${f.code}: ${f.name} (배정수량: ${f.allocQty})`);
    });
}
