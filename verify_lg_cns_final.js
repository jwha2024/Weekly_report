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
    // 상장일이 없으면 '미확약' 반환
    if (!listingDate) {
        return '미확약';
    }

    // 의무보유기간이 없거나 '미확약'이면 상장일 반환
    if (!lockupPeriod || lockupPeriod === '' || lockupPeriod === '미확약') {
        return listingDate;
    }

    // 의무보유기간/확약기간에서 개월 수 추출
    const lockupStr = lockupPeriod.toString().trim();

    // 'O', '○' 또는 '미확약'인 경우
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

console.log('=== LG CNS 배분표 최종 검증 ===\n');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/LG CNS배분표.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

const stockName = data[15] ? data[15][0] : '';
const publicPrice = data[20] ? data[20][0] : '';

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
console.log('');

const funds = [];

for (let i = 25; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length === 0) continue;

    const fundCode = row[0];

    if (fundCode == 53404 || fundCode == 53752 || fundCode == 54480 || fundCode == 54391) {
        const fundName = row[1] || '';
        const lockupPeriod = row[3] || '미확약';
        const requestQty = row[4] || 0;
        const allocQty = row[6] || 0;
        const sellableDate = calculateSellableDate(listingDate, lockupPeriod);

        console.log(`펀드코드: ${fundCode} (${fundName})`);
        console.log(`  의무보유기간: ${lockupPeriod}`);
        console.log(`  상장일: ${listingDate}`);
        console.log(`  매도가능일: ${sellableDate} ${sellableDate === listingDate ? '✓ (상장일과 동일)' : ''}`);
        console.log(`  신청수량: ${requestQty.toLocaleString()}, 배분수량: ${allocQty.toLocaleString()}`);
        console.log('');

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

console.log(`✓ 총 ${funds.length}개 펀드 추출 완료`);
