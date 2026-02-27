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
            return days;
        }
    }

    // "3개월", "6개월" 형식 처리
    if (lockupStr.includes('개월') || lockupStr.includes('월')) {
        const monthMatch = lockupStr.match(/(\d+)\s*개?월/);
        if (monthMatch) {
            const months = parseInt(monthMatch[1]);
            const days = months * 10;
            return days;
        }
    }

    // 숫자만 있는 경우
    const numMatch = lockupStr.match(/(\d+)/);
    if (numMatch) {
        const num = parseInt(numMatch[1]);
        return num;
    }

    return 0;
}

console.log('=== 다양한 의무보유기간 형식 테스트 ===\n');

const testCases = [
    { input: '미확약', expected: 0, desc: '공란' },
    { input: '', expected: 0, desc: '공란' },
    { input: 'O', expected: 0, desc: '공란' },
    { input: '○', expected: 0, desc: '공란' },
    { input: '15일', expected: 15, desc: '15' },
    { input: '30일', expected: 30, desc: '30' },
    { input: '7일', expected: 7, desc: '7' },
    { input: '3개월', expected: 30, desc: '30' },
    { input: '6개월', expected: 60, desc: '60' },
    { input: '1개월', expected: 10, desc: '10' },
    { input: '3개월 확약', expected: 30, desc: '30' },
    { input: '6개월 락업', expected: 60, desc: '60' },
    { input: '15일 확약', expected: 15, desc: '15' }
];

console.log('변환 테스트:\n');
testCases.forEach(test => {
    const result = convertLockupPeriodToDays(test.input);
    const resultDisplay = result === 0 ? '(공란)' : result;
    const pass = result === test.expected ? '✓' : '✗';
    console.log(`${pass} "${test.input}" → ${resultDisplay} (예상: ${test.desc})`);
});

console.log('\n=== 매도가능일 계산 테스트 ===\n');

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

const listingDate = '2025-09-19';
const dateTests = [
    { raw: '미확약', days: 0, expected: '2025-09-19' },
    { raw: '15일', days: 15, expected: '2025-10-04' },
    { raw: '30일', days: 30, expected: '2025-10-19' },
    { raw: '3개월', days: 30, expected: '2025-10-19' },
    { raw: '6개월', days: 60, expected: '2025-11-18' }
];

console.log(`상장일: ${listingDate}\n`);
dateTests.forEach(test => {
    const sellableDate = calculateSellableDate(listingDate, test.days);
    const pass = sellableDate === test.expected ? '✓' : '✗';
    console.log(`${pass} "${test.raw}" (+${test.days}일) → ${sellableDate} (예상: ${test.expected})`);
});
