const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const folderPath = '/mnt/d/Desktop/배분표';
const files = fs.readdirSync(folderPath).filter(f => f.endsWith('.xlsx') && !f.startsWith('~$'));

console.log(`총 ${files.length}개 파일 발견\n`);

// 한라캐스트 파일 먼저 분석
const targetFile = '배분표_한라캐스트.xlsx';
if (files.includes(targetFile)) {
    console.log(`\n========== ${targetFile} 분석 ==========\n`);

    const workbook = XLSX.readFile(path.join(folderPath, targetFile));
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

    console.log(`시트 이름: ${sheetName}`);
    console.log(`총 행 수: ${data.length}\n`);

    // 상장일 관련 행 찾기
    console.log('=== 상장일 관련 행 찾기 ===');
    data.forEach((row, idx) => {
        const rowStr = JSON.stringify(row);
        if (rowStr.toLowerCase().includes('상장')) {
            console.log(`행 ${idx + 1}:`, row);
        }
    });

    // 청약일/수요예측 관련 행 찾기
    console.log('\n=== 청약일/수요예측 관련 행 찾기 ===');
    data.forEach((row, idx) => {
        const rowStr = JSON.stringify(row);
        if (rowStr.toLowerCase().includes('청약') || rowStr.toLowerCase().includes('수요')) {
            console.log(`행 ${idx + 1}:`, row);
        }
    });

    // 종목명, 공모가 확인
    console.log('\n=== 기본 정보 ===');
    console.log('15-16행 (종목명):', data[14], data[15]);
    console.log('20-21행 (공모가):', data[19], data[20]);

    // 펀드 코드 관련 행 찾기
    console.log('\n=== 펀드 코드 관련 행 찾기 ===');
    data.forEach((row, idx) => {
        if (row && (row[0] === 53404 || row[0] === 53752 || row[0] === 54480 || row[0] === 54391)) {
            console.log(`행 ${idx + 1}:`, row);
        }
    });
}
