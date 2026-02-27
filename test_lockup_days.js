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

// 의무보유기간을 일수로 변환 (미확약→0, 3개월→30, 6개월→60)
function convertLockupPeriodToDays(lockupPeriod) {
    if (!lockupPeriod || lockupPeriod === '' || lockupPeriod === '미확약') {
        return 0;
    }

    const lockupStr = lockupPeriod.toString().trim();

    // 'O', '○' 또는 '미확약'인 경우
    if (lockupStr === 'O' || lockupStr === '○' || lockupStr === '미확약') {
        return 0;
    }

    // 개월 수 추출 (예: "6개월 락업" -> 6, "3개월 확약" -> 3)
    const monthMatch = lockupStr.match(/(\d+)/);
    if (!monthMatch) {
        console.log(`개월 수 추출 실패: ${lockupStr}`);
        return 0;
    }

    const months = parseInt(monthMatch[1]);
    const days = months * 10; // 3개월 → 30일, 6개월 → 60일
    console.log(`의무보유기간: ${lockupStr} -> ${days}일`);

    return days;
}

// 매도가능일 계산 (상장일 + 의무보유기간 일수)
function calculateSellableDate(listingDate, lockupDays) {
    // 상장일이 없으면 빈 값 반환
    if (!listingDate) {
        return '';
    }

    // 의무보유기간이 0이면 상장일 반환
    if (!lockupDays || lockupDays === 0) {
        return listingDate;
    }

    // 날짜 문자열을 Date 객체로 변환
    const dateStr = listingDate.replace(/[./]/g, '-');
    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
        console.error('잘못된 날짜 형식:', listingDate);
        return '오류';
    }

    // 일수 더하기
    date.setDate(date.getDate() + lockupDays);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

console.log('=== 의무보유기간 일수 변환 테스트 ===\n');

// 테스트 케이스
const testCases = [
    { raw: '미확약', expected: 0 },
    { raw: '', expected: 0 },
    { raw: 'O', expected: 0 },
    { raw: '○', expected: 0 },
    { raw: '3개월', expected: 30 },
    { raw: '6개월', expected: 60 },
    { raw: '3개월 확약', expected: 30 },
    { raw: '6개월 락업', expected: 60 },
    { raw: '1개월', expected: 10 }
];

console.log('변환 테스트:');
testCases.forEach(test => {
    const result = convertLockupPeriodToDays(test.raw);
    const pass = result === test.expected ? '✓' : '✗';
    console.log(`  ${pass} "${test.raw}" → ${result} (예상: ${test.expected})`);
});

console.log('\n=== 매도가능일 계산 테스트 ===\n');

const listingDate = '2025-05-19';

const dateTestCases = [
    { lockupDays: 0, expected: '2025-05-19' },
    { lockupDays: 30, expected: '2025-06-18' },
    { lockupDays: 60, expected: '2025-07-18' },
    { lockupDays: 90, expected: '2025-08-17' }
];

console.log(`상장일: ${listingDate}\n`);
dateTestCases.forEach(test => {
    const result = calculateSellableDate(listingDate, test.lockupDays);
    const pass = result === test.expected ? '✓' : '✗';
    console.log(`  ${pass} +${test.lockupDays}일 → ${result} (예상: ${test.expected})`);
});

console.log('\n=== 실제 파일 테스트 (로킷헬스케어) ===\n');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/no/배분표_로킷헬스케어.xls');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

// 상장일 찾기
let actualListingDate = '';
for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (!row) continue;

    const rowStr = JSON.stringify(row).toLowerCase();

    if (rowStr.includes('상장일')) {
        for (let j = 0; j < row.length; j++) {
            const cell = row[j];
            if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
                actualListingDate = excelDateToJSDate(cell);
                break;
            }
        }
        break;
    }
}

console.log(`상장일: ${actualListingDate}\n`);

// 펀드 데이터 찾기
for (let i = 25; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length === 0) continue;

    let fundCode = null;
    let fundName = '';

    if (row[2] == 53404 || row[2] == 53752 || row[2] == 54480 || row[2] == 54391) {
        fundCode = row[2];
        fundName = row[0] || '';

        const lockupPeriodRaw = row[3] || '미확약';
        const lockupPeriod = convertLockupPeriodToDays(lockupPeriodRaw);
        const sellableDate = calculateSellableDate(actualListingDate, lockupPeriod);

        console.log(`펀드: ${fundCode}`);
        console.log(`  원본 의무보유기간: "${lockupPeriodRaw}"`);
        console.log(`  변환된 값: ${lockupPeriod === 0 ? '(공란)' : lockupPeriod}`);
        console.log(`  매도가능일: ${sellableDate}`);
        console.log('');
    }
}
