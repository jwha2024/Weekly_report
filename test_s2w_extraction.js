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

function convertLockupPeriodToDays(lockupPeriod) {
    if (!lockupPeriod || lockupPeriod === '' || lockupPeriod === '미확약') {
        return 0;
    }

    const lockupStr = lockupPeriod.toString().trim();

    if (lockupStr === 'O' || lockupStr === '○' || lockupStr === '미확약') {
        return 0;
    }

    // "15일" 형식 처리
    if (lockupStr.includes('일')) {
        const dayMatch = lockupStr.match(/(\d+)\s*일/);
        if (dayMatch) {
            const days = parseInt(dayMatch[1]);
            console.log(`의무보유기간: ${lockupStr} -> ${days}일`);
            return days;
        }
    }

    // "3개월", "6개월" 형식 처리
    if (lockupStr.includes('개월') || lockupStr.includes('월')) {
        const monthMatch = lockupStr.match(/(\d+)\s*개?월/);
        if (monthMatch) {
            const months = parseInt(monthMatch[1]);
            const days = months * 10;
            console.log(`의무보유기간: ${lockupStr} -> ${days}일`);
            return days;
        }
    }

    // 숫자만 있는 경우
    const numMatch = lockupStr.match(/(\d+)/);
    if (numMatch) {
        const num = parseInt(numMatch[1]);
        console.log(`의무보유기간: ${lockupStr} -> ${num}일 (숫자만)`);
        return num;
    }

    console.log(`의무보유기간 추출 실패: ${lockupStr}`);
    return 0;
}

function calculateSellableDate(listingDate, lockupDays) {
    if (!listingDate) {
        return '';
    }

    if (!lockupDays || lockupDays === 0) {
        return listingDate;
    }

    const dateStr = listingDate.replace(/[./]/g, '-');
    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
        return '오류';
    }

    date.setDate(date.getDate() + lockupDays);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

console.log('=== 에스투더블유 배분표 추출 테스트 ===\n');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/에스투더블유_배분표.xlsx');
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

// 상장일 찾기
let listingDate = '';
for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (!row) continue;

    const rowStr = JSON.stringify(row).toLowerCase();

    if (rowStr.includes('상장일')) {
        for (let j = 0; j < row.length; j++) {
            const cell = row[j];
            if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
                listingDate = excelDateToJSDate(cell);
                break;
            }
        }
        break;
    }
}

console.log('종목명:', stockName);
console.log('공모가:', publicPrice);
console.log('상장일:', listingDate);

// 펀드 데이터 찾기
console.log('\n=== 펀드 데이터 ===');
const funds = [];

for (let i = 25; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length === 0) continue;

    let fundCode = null;
    let fundName = '';

    if (row[0] == 53404 || row[0] == 53752 || row[0] == 54480 || row[0] == 54391) {
        fundCode = row[0];
        fundName = row[1] || '';

        const lockupPeriodRaw = row[3] || '미확약';
        const lockupPeriod = convertLockupPeriodToDays(lockupPeriodRaw);
        const requestQty = row[4] || 0;
        const allocQty = row[6] || 0;
        const hasValidAlloc = typeof allocQty === 'number' && allocQty > 0;
        const sellableDate = calculateSellableDate(listingDate, lockupPeriod);

        console.log(`\n펀드코드: ${fundCode} (${fundName})`);
        console.log(`  원본 의무보유기간: "${lockupPeriodRaw}"`);
        console.log(`  변환된 값: ${lockupPeriod === 0 ? '(공란)' : lockupPeriod}`);
        console.log(`  상장일: ${listingDate}`);
        console.log(`  매도가능일: ${sellableDate}`);
        console.log(`  신청수량: ${requestQty.toLocaleString()}, 배분수량: ${hasValidAlloc ? allocQty.toLocaleString() : '없음'}`);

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

// 특히 54391 확인
const fund54391 = funds.find(f => f.code == 54391);
if (fund54391) {
    console.log('\n=== 54391 펀드 검증 ===');
    console.log(`의무보유기간: ${fund54391.lockupPeriod} (예상: 15)`);
    console.log(`매도가능일: ${fund54391.sellableDate}`);

    // 15일 후 계산 검증
    const testDate = new Date(listingDate);
    testDate.setDate(testDate.getDate() + 15);
    const expectedDate = `${testDate.getFullYear()}-${String(testDate.getMonth() + 1).padStart(2, '0')}-${String(testDate.getDate()).padStart(2, '0')}`;
    console.log(`예상 매도가능일: ${expectedDate}`);
    console.log(`일치 여부: ${fund54391.sellableDate === expectedDate ? '✓' : '✗'}`);
}
