const XLSX = require('xlsx');

// 엑셀 날짜 변환 함수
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

// 한라캐스트 파일 테스트
const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/배분표_한라캐스트.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

console.log('=== 한라캐스트 데이터 추출 테스트 ===\n');

// 상장일, 청약일 찾기
let listingDate = '';
let demandForecastDate = '';

for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (!row) continue;

    const rowStr = JSON.stringify(row).toLowerCase();

    // 상장일 찾기
    if (!listingDate && rowStr.includes('상장일')) {
        console.log(`상장일 행 ${i + 1} 발견:`, row);
        for (let j = 0; j < row.length; j++) {
            const cell = row[j];
            if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
                listingDate = excelDateToJSDate(cell);
                console.log(`  -> 숫자 형식 날짜: ${cell} -> ${listingDate}`);
                break;
            } else if (typeof cell === 'string' && /\d{4}[-./]\d{1,2}[-./]\d{1,2}/.test(cell)) {
                listingDate = cell.replace(/[./]/g, '-');
                console.log(`  -> 문자열 형식 날짜: ${cell} -> ${listingDate}`);
                break;
            }
        }
    }

    // 청약일 찾기
    if (!demandForecastDate && (rowStr.includes('청약일') || rowStr.includes('수요예측'))) {
        console.log(`청약일 행 ${i + 1} 발견:`, row);
        for (let j = 0; j < row.length; j++) {
            const cell = row[j];
            if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
                demandForecastDate = excelDateToJSDate(cell);
                console.log(`  -> 숫자 형식 날짜: ${cell} -> ${demandForecastDate}`);
                break;
            } else if (typeof cell === 'string' && /\d{4}[-./]\d{1,2}[-./]\d{1,2}/.test(cell)) {
                demandForecastDate = cell.replace(/[./]/g, '-');
                console.log(`  -> 문자열 형식 날짜: ${cell} -> ${demandForecastDate}`);
                break;
            }
        }
    }
}

console.log('\n=== 추출 결과 ===');
console.log('종목명:', data[15][0]);
console.log('공모가:', data[20][0]);
console.log('상장일:', listingDate);
console.log('청약일:', demandForecastDate);
