function calculateSellableDate(listingDate, lockupPeriod) {
    // 상장일이 없으면 '미확약' 반환
    if (!listingDate) {
        return '미확약';
    }

    // 의무보유기간이 없거나 '미확약'이면 상장일 반환
    if (!lockupPeriod || lockupPeriod === '' || lockupPeriod === '미확약') {
        return listingDate;
    }

    // 의무보유기간/확약기간에서 개월 수 추출
    // 형식: '6개월', '6개월 락업', '6개월 확약', '3개월', 'O' 등
    const lockupStr = lockupPeriod.toString().trim();

    // 'O', '○' 또는 '미확약'인 경우
    if (lockupStr === 'O' || lockupStr === '○' || lockupStr === '미확약') {
        return listingDate; // 상장일에 바로 매도 가능
    }

    // 숫자 추출 (예: "6개월 락업" -> 6, "3개월 확약" -> 3)
    const monthMatch = lockupStr.match(/(\d+)/);
    if (!monthMatch) {
        console.log(`개월 수 추출 실패: ${lockupStr}`);
        return listingDate; // 개월 수를 찾을 수 없으면 상장일 반환
    }

    const months = parseInt(monthMatch[1]);
    console.log(`확약기간: ${lockupStr} -> ${months}개월`);

    if (months === 0) {
        return listingDate; // 0개월이면 상장일에 바로 매도 가능
    }

    // 날짜 문자열을 Date 객체로 변환 (2025-08-20 또는 2025.08.20 형식 지원)
    const dateStr = listingDate.replace(/[./]/g, '-');
    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
        console.error('잘못된 날짜 형식:', listingDate);
        return '오류';
    }

    // 확약 기간만큼 더하기
    date.setMonth(date.getMonth() + months);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

console.log('=== 매도가능일 계산 테스트 (수정 후) ===\n');

const testCases = [
    { listingDate: '2025-02-05', lockupPeriod: '미확약', expected: '2025-02-05' },
    { listingDate: '2025-02-05', lockupPeriod: '', expected: '2025-02-05' },
    { listingDate: '2025-02-05', lockupPeriod: 'O', expected: '2025-02-05' },
    { listingDate: '2025-02-05', lockupPeriod: '○', expected: '2025-02-05' },
    { listingDate: '2025-02-05', lockupPeriod: '6개월', expected: '2025-08-05' },
    { listingDate: '2025-02-05', lockupPeriod: '6개월 락업', expected: '2025-08-05' },
    { listingDate: '2025-02-05', lockupPeriod: '3개월 확약', expected: '2025-05-05' },
    { listingDate: '', lockupPeriod: '미확약', expected: '미확약' },
    { listingDate: null, lockupPeriod: '6개월', expected: '미확약' }
];

testCases.forEach((test, index) => {
    const result = calculateSellableDate(test.listingDate, test.lockupPeriod);
    const pass = result === test.expected ? '✓' : '✗';
    console.log(`테스트 ${index + 1} ${pass}`);
    console.log(`  상장일: ${test.listingDate}, 확약기간: ${test.lockupPeriod}`);
    console.log(`  예상: ${test.expected}, 결과: ${result}`);
    if (result !== test.expected) {
        console.log('  ⚠️ 실패!');
    }
    console.log('');
});
