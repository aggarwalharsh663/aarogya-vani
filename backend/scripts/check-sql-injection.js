const fs = require('fs');
const path = require('path');

const SRC_DIR = path.resolve(__dirname, '../src');

function scanDirectory(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      scanDirectory(fullPath, fileList);
    } else if (file.endsWith('.js')) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

function checkFileForSqlConcatenation(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const violations = [];

  // Pattern 1: query called with template literals containing ${...}
  // Matches query(`... ${variable} ...`)
  const templateLiteralRegex = /query\s*\(\s*`[^`]*\$\{[^}]+\}[^`]*`/g;
  let match;
  while ((match = templateLiteralRegex.exec(content)) !== null) {
    violations.push({
      type: 'Template Literal Interpolation in query()',
      snippet: match[0].slice(0, 100)
    });
  }

  // Pattern 2: query called with string concatenation (+)
  // Matches query("..." + var) or query('...' + var)
  const concatRegex = /query\s*\(\s*(['"][^'"]*['"]\s*\+|\w+\s*\+\s*['"])/g;
  while ((match = concatRegex.exec(content)) !== null) {
    violations.push({
      type: 'String Concatenation (+) in query()',
      snippet: match[0].slice(0, 100)
    });
  }

  // Pattern 3: Dynamic SQL construction via variable string concatenation
  // E.g. let sql = "SELECT ... " + id;
  const dynamicSqlRegex = /(?:let|const|var)\s+\w*[sS][qQ][lL]\w*\s*=\s*['"`][^'"`]*(?:SELECT|INSERT|UPDATE|DELETE)[^'"`]*['"`]\s*\+/gi;
  while ((match = dynamicSqlRegex.exec(content)) !== null) {
    violations.push({
      type: 'Dynamic SQL variable concatenation',
      snippet: match[0].slice(0, 100)
    });
  }

  return violations;
}

function main() {
  console.log('[SQL CHECK] Scanning /backend/src for unsafe SQL string concatenation or template literal variables...');
  const files = scanDirectory(SRC_DIR);
  let totalViolations = 0;

  for (const file of files) {
    const relative = path.relative(path.resolve(__dirname, '..'), file);
    const violations = checkFileForSqlConcatenation(file);
    if (violations.length > 0) {
      totalViolations += violations.length;
      console.error(`[SQL CHECK FAIL] Unsafe SQL pattern in ${relative}:`);
      for (const v of violations) {
        console.error(`  - ${v.type}: ${v.snippet}`);
      }
    }
  }

  if (totalViolations > 0) {
    console.error(`\n[BUILD FAILED] ${totalViolations} unsafe SQL queries found. Parameterized queries ($1, $2, ...) are mandatory.`);
    process.exit(1);
  } else {
    console.log(`[SQL CHECK PASS] Scanned ${files.length} files. Zero SQL string concatenations or template literal variables detected. All queries parameterized.`);
    process.exit(0);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  checkFileForSqlConcatenation,
  scanDirectory
};
