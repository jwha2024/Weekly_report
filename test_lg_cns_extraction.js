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

console.log('=== LG CNS 배분표 추출 테스트 ===\n');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/LG CNS배분표.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

// 종목명, 공모가 추출
const stockName = data[15] ? data[15][0] : '';
const publicPrice = data[20] ? data[20][0] : '';

console.log('종목명:', stockName);
console.log('공모가:', publicPrice);

// 상장일 찾기
let listingDate = '';
let demandForecastDate = '';

for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (!row) continue;

    const rowStr = JSON.stringify(row).toLowerCase();

    if (!listingDate && rowStr.includes('상장일')) {
        console.log(`\n상장일 행 발견 (${i + 1}):`, row);
        for (let j = 0; j < row.length; j++) {
            const cell = row[j];
            if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
                listingDate = excelDateToJSDate(cell);
                console.log(`  -> 상장일 추출: ${cell} -> ${listingDate}`);
                break;
            } else if (typeof cell === 'string' && /\d{4}[-./]\d{1,2}[-./]\d{1,2}/.test(cell)) {
                listingDate = cell.replace(/[./]/g, '-');
                console.log(`  -> 상장일 추출: ${listingDate}`);
                break;
            }
        }
    }

    if (!demandForecastDate && (rowStr.includes('청약일') || rowStr.includes('수요예측'))) {
        console.log(`\n청약일 행 발견 (${i + 1}):`, row);
        for (let j = 0; j < row.length; j++) {
            const cell = row[j];
            if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
                demandForecastDate = excelDateToJSDate(cell);
                console.log(`  -> 청약일 추출: ${cell} -> ${demandForecastDate}`);
                break;
            } else if (typeof cell === 'string' && /\d{4}[-./]\d{1,2}[-./]\d{1,2}/.test(cell)) {
                demandForecastDate = cell.replace(/[./]/g, '-');
                console.log(`  -> 청약일 추출: ${demandForecastDate}`);
                break;
            }
        }
    }
}

console.log('\n=== 추출 결과 ===');
console.log('종목명:', stockName);
console.log('공모가:', publicPrice);
console.log('청약일:', demandForecastDate);
console.log('상장일:', listingDate);

// 펀드 데이터 찾기
console.log('\n=== 펀드 데이터 ===');
const funds = [];

for (let i = 25; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length === 0) continue;

    const fundCode = row[0];

    if (fundCode === 53404 || fundCode === 53752 || fundCode === 54480 || fundCode === 54391) {
        console.log(`\n행 ${i + 1} - 펀드코드 ${fundCode}:`, row);

        const fundName = row[1] || '';
        const lockupPeriod = row[3] || '미확약';
        const requestQty = row[4] || 0;
        const allocQty = row[6] || 0;
        const sellableDate = calculateSellableDate(listingDate, lockupPeriod);

        console.log(`  펀드명: ${fundName}`);
        console.log(`  의무보유기간: ${lockupPeriod}`);
        console.log(`  신청수량: ${requestQty}`);
        console.log(`  배분수량: ${allocQty}`);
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

console.log(`\n총 ${funds.length}개 펀드 발견`);

if (funds.length === 0) {
    console.log('\n⚠️ 펀드 데이터를 찾을 수 없습니다!');
    console.log('모든 펀드 코드 확인:');
    for (let i = 25; i < data.length; i++) {
        const row = data[i];
        if (row && row[0] && typeof row[0] === 'number') {
            console.log(`  행 ${i + 1}: 펀드코드 ${row[0]} - ${row[1]}`);
        }
    }
}
