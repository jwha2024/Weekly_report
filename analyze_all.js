const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const folderPath = '/mnt/d/Desktop/배분표';
const files = fs.readdirSync(folderPath).filter(f => f.endsWith('.xlsx') && !f.startsWith('~$'));

console.log(`총 ${files.length}개 파일 분석\n`);

files.slice(0, 5).forEach(file => {
    console.log(`\n========== ${file} ==========`);

    try {
        const workbook = XLSX.readFile(path.join(folderPath, file));
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

        // 상장일 찾기
        for (let i = 0; i < Math.min(data.length, 120); i++) {
            const row = data[i];
            if (row && row.length > 0) {
                const rowStr = JSON.stringify(row);
                if (rowStr.toLowerCase().includes('상장일')) {
                    console.log(`상장일 (행 ${i + 1}):`, row);
                    break;
                }
            }
        }

        // 종목명
        if (data[15]) {
            console.log('종목명 (행 16):', data[15][0]);
        }

        // 공모가
        if (data[20]) {
            console.log('공모가 (행 21):', data[20][0]);
        }

    } catch (error) {
        console.error(`오류: ${error.message}`);
    }
});
