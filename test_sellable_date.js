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
        console.log(`개월 수 추출 실패: ${lockupStr}`);
        return listingDate;
    }

    const months = parseInt(monthMatch[1]);
    console.log(`확약기간: ${lockupStr} -> ${months}개월`);

    if (months === 0) {
        return listingDate;
    }

    const dateStr = listingDate.replace(/[./]/g, '-');
    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
        console.error('잘못된 날짜 형식:', listingDate);
        return '오류';
    }

    date.setMonth(date.getMonth() + months);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

// 테스트 케이스
console.log('=== 매도가능일 계산 테스트 ===\n');

const testCases = [
    { file: '배분표_한라캐스트.xlsx', fundCode: 53752 },
    { file: '명인제약 배분표.xlsx', fundCode: 53752 },
    { file: '배분표_세나테크.xlsx', fundCode: 53752 }
];

testCases.forEach(({ file, fundCode }) => {
    console.log(`\n파일: ${file}`);

    try {
        const workbook = XLSX.readFile(`/mnt/d/Desktop/배분표/${file}`);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

        // 상장일 찾기
        let listingDate = '';
        for (let i = 100; i < Math.min(data.length, 120); i++) {
            const row = data[i];
            if (!row) continue;

            const rowStr = JSON.stringify(row).toLowerCase();
            if (rowStr.includes('상장일')) {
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
                break;
            }
        }

        // 펀드 데이터 찾기
        for (let i = 25; i < data.length; i++) {
            const row = data[i];
            if (row && row[0] === fundCode) {
                const lockupPeriod = row[3] || '미확약';
                const sellableDate = calculateSellableDate(listingDate, lockupPeriod);

                console.log(`  상장일: ${listingDate}`);
                console.log(`  확약기간: ${lockupPeriod}`);
                console.log(`  매도가능일: ${sellableDate}`);
                break;
            }
        }
    } catch (error) {
        console.error(`  오류: ${error.message}`);
    }
});
