const XLSX = require('xlsx');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/no/배분표_로킷헬스케어.xls');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

console.log('=== 로킷헬스케어 배분표 분석 ===\n');
console.log(`총 행 수: ${data.length}`);
console.log(`시트명: ${sheetName}\n`);

// 처음 30행 출력
console.log('=== 처음 30행 ===');
for (let i = 0; i < Math.min(30, data.length); i++) {
    console.log(`행 ${i + 1}:`, JSON.stringify(data[i]));
}

// 종목명/기업명 찾기
console.log('\n=== 종목명/기업명 찾기 (행 1-25) ===');
for (let i = 0; i < Math.min(25, data.length); i++) {
    const row = data[i];
    if (row && row.length > 0) {
        for (let j = 0; j < Math.min(5, row.length); j++) {
            const cell = row[j];
            if (typeof cell === 'string' && cell.length > 0 && cell.length < 30) {
                console.log(`행 ${i + 1} [${j}]:`, cell);
            }
        }
    }
}

// 공모가 찾기
console.log('\n=== 공모가 찾기 ===');
for (let i = 0; i < Math.min(30, data.length); i++) {
    const row = data[i];
    const rowStr = JSON.stringify(row).toLowerCase();
    if (rowStr.includes('공모가') || rowStr.includes('공모') || rowStr.includes('가격')) {
        console.log(`행 ${i + 1}:`, row);
    }
}

// 상장일, 청약일 찾기
console.log('\n=== 상장일/청약일 찾기 ===');
for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const rowStr = JSON.stringify(row).toLowerCase();
    if (rowStr.includes('상장일') || rowStr.includes('청약일') || rowStr.includes('수요예측')) {
        console.log(`행 ${i + 1}:`, row);
    }
}

// 펀드 데이터 찾기
console.log('\n=== 펀드 데이터 찾기 ===');
const fundCodes = [53404, 53752, 54480, 54391];
for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (row && (fundCodes.includes(row[0]) || fundCodes.includes(row[2]) ||
                fundCodes.includes(parseInt(row[0])) || fundCodes.includes(parseInt(row[2])))) {
        console.log(`행 ${i + 1}:`, row);
    }
}

// 행 10-20 상세 확인
console.log('\n=== 행 10-20 상세 ===');
for (let i = 9; i < Math.min(20, data.length); i++) {
    console.log(`행 ${i + 1}:`, data[i]);
}
