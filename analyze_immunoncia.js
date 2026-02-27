const XLSX = require('xlsx');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/no/배분표_이뮨온시아.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

console.log('=== 이뮨온시아 배분표 분석 ===\n');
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

// 공모가/수요예측가격 찾기
console.log('\n=== 공모가/수요예측가격 찾기 ===');
for (let i = 0; i < Math.min(30, data.length); i++) {
    const row = data[i];
    const rowStr = JSON.stringify(row).toLowerCase();
    if (rowStr.includes('공모가') || rowStr.includes('수요예측가격') || rowStr.includes('가격')) {
        console.log(`행 ${i + 1}:`, row);
        if (i + 1 < data.length) {
            console.log(`  다음 행 ${i + 2}:`, data[i + 1]);
        }
        if (i + 2 < data.length) {
            console.log(`  2행 아래 ${i + 3}:`, data[i + 2]);
        }
    }
}

// 행 15-25 상세
console.log('\n=== 행 15-25 상세 ===');
for (let i = 14; i < Math.min(25, data.length); i++) {
    console.log(`행 ${i + 1}:`, data[i]);
}
