const XLSX = require('xlsx');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/에스투더블유_배분표.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

console.log('=== 에스투더블유 배분표 분석 ===\n');
console.log(`총 행 수: ${data.length}`);
console.log(`시트명: ${sheetName}\n`);

// 처음 30행 출력
console.log('=== 처음 30행 ===');
for (let i = 0; i < Math.min(30, data.length); i++) {
    console.log(`행 ${i + 1}:`, JSON.stringify(data[i]));
}

// 기업명 찾기
console.log('\n=== 기업명 찾기 ===');
for (let i = 0; i < Math.min(25, data.length); i++) {
    const row = data[i];
    if (row && row[0] === '기업명') {
        console.log(`행 ${i + 1} - "기업명" 발견:`, row);
        if (i + 1 < data.length) {
            console.log(`행 ${i + 2} - 다음 행:`, data[i + 1]);
        }
    }
}

// 확약기간 찾기
console.log('\n=== 확약/의무보유기간 관련 행 ===');
for (let i = 0; i < Math.min(30, data.length); i++) {
    const row = data[i];
    const rowStr = JSON.stringify(row).toLowerCase();
    if (rowStr.includes('확약') || rowStr.includes('의무보유') || rowStr.includes('보유기간')) {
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
        console.log(`\n행 ${i + 1}:`, row);
        console.log(`  row[0]:`, row[0], `(타입: ${typeof row[0]})`);
        console.log(`  row[2]:`, row[2], `(타입: ${typeof row[2]})`);
        console.log(`  row[3]:`, row[3], `(타입: ${typeof row[3]})`);
    }
}
