const XLSX = require('xlsx');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/no/LG CNS배분표.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

console.log('=== 행 25-35 상세 분석 ===\n');

for (let i = 24; i < Math.min(35, data.length); i++) {
    const row = data[i];
    console.log(`\n행 ${i + 1} (인덱스 ${i}):`);
    console.log('  전체 데이터:', row);
    console.log('  row[0]:', row[0], '(타입:', typeof row[0], ')');
    console.log('  row[1]:', row[1], '(타입:', typeof row[1], ')');
    console.log('  row[3]:', row[3], '(타입:', typeof row[3], ')');
    console.log('  row[4]:', row[4], '(타입:', typeof row[4], ')');
    console.log('  row[6]:', row[6], '(타입:', typeof row[6], ')');

    // 숫자인지 확인
    if (row[0]) {
        console.log('  row[0] === 53404?', row[0] === 53404);
        console.log('  row[0] == 53404?', row[0] == 53404);
        console.log('  row[0] === "53404"?', row[0] === '53404');
    }
}
