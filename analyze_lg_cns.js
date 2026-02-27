const XLSX = require('xlsx');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/LG CNS배분표.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

console.log('=== LG CNS 배분표 분석 ===\n');
console.log(`총 행 수: ${data.length}`);
console.log(`시트명: ${sheetName}\n`);

// 처음 30행 출력
console.log('=== 처음 30행 ===');
for (let i = 0; i < Math.min(30, data.length); i++) {
    console.log(`행 ${i + 1}:`, JSON.stringify(data[i]));
}

// 종목명 찾기
console.log('\n=== 종목명 찾기 ===');
for (let i = 0; i < Math.min(25, data.length); i++) {
    const row = data[i];
    if (row && row.length > 0) {
        const firstCell = row[0];
        if (typeof firstCell === 'string' && firstCell.length > 0 && firstCell.length < 30) {
            console.log(`행 ${i + 1} (0번 인덱스):`, firstCell);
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

// 펀드 데이터 찾기 (53404, 53752, 54480, 54391)
console.log('\n=== 펀드 데이터 찾기 ===');
const fundCodes = [53404, 53752, 54480, 54391];
for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (row && fundCodes.includes(row[0])) {
        console.log(`행 ${i + 1} - 펀드코드 ${row[0]}:`, row);
    }
}

// 행 80-120 확인 (상장일이 이 범위에 있을 수 있음)
console.log('\n=== 행 80-120 ===');
for (let i = 80; i < Math.min(120, data.length); i++) {
    const row = data[i];
    if (row && row.length > 0) {
        console.log(`행 ${i + 1}:`, row.slice(0, 10)); // 처음 10개 컬럼만
    }
}
