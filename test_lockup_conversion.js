// 수동으로 확약기간이 있는 케이스 테스트

function convertLockupPeriodToDays(lockupPeriod) {
    if (!lockupPeriod || lockupPeriod === '' || lockupPeriod === '미확약') {
        return 0;
    }

    const lockupStr = lockupPeriod.toString().trim();

    if (lockupStr === 'O' || lockupStr === '○' || lockupStr === '미확약') {
        return 0;
    }

    const monthMatch = lockupStr.match(/(\d+)/);
    if (!monthMatch) {
        return 0;
    }

    const months = parseInt(monthMatch[1]);
    const days = months * 10;

    return days;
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

console.log('=== 확약기간이 있는 케이스 테스트 ===\n');

const testCases = [
    {
        stockName: '테스트종목A',
        listingDate: '2025-10-01',
        lockupRaw: '6개월 락업',
        expectedDays: 60,
        expectedSellable: '2025-11-30'
    },
    {
        stockName: '테스트종목B',
        listingDate: '2025-11-14',
        lockupRaw: '3개월 확약',
        expectedDays: 30,
        expectedSellable: '2025-12-14'
    },
    {
        stockName: '테스트종목C',
        listingDate: '2025-05-19',
        lockupRaw: '미확약',
        expectedDays: 0,
        expectedSellable: '2025-05-19'
    }
];

testCases.forEach(test => {
    const lockupDays = convertLockupPeriodToDays(test.lockupRaw);
    const sellableDate = calculateSellableDate(test.listingDate, lockupDays);

    console.log(`종목: ${test.stockName}`);
    console.log(`  상장일: ${test.listingDate}`);
    console.log(`  원본 의무보유기간: "${test.lockupRaw}"`);
    console.log(`  변환 → ${lockupDays === 0 ? '(공란)' : lockupDays} (예상: ${test.expectedDays === 0 ? '(공란)' : test.expectedDays})`);
    console.log(`  매도가능일: ${sellableDate} (예상: ${test.expectedSellable})`);

    const daysOk = lockupDays === test.expectedDays ? '✓' : '✗';
    const dateOk = sellableDate === test.expectedSellable ? '✓' : '✗';
    console.log(`  결과: ${daysOk} ${dateOk}\n`);
});

console.log('=== 화면 표시 시뮬레이션 ===\n');

const displayCases = [
    { lockupDays: 0, display: '' },
    { lockupDays: 30, display: '30' },
    { lockupDays: 60, display: '60' },
    { lockupDays: 90, display: '90' }
];

displayCases.forEach(test => {
    const lockupDisplay = test.lockupDays === 0 ? '' : test.lockupDays;
    const match = lockupDisplay === test.display ? '✓' : '✗';
    console.log(`  ${match} ${test.lockupDays} → "${lockupDisplay}" (예상: "${test.display}")`);
});
