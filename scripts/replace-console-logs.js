#!/usr/bin/env node

/**
 * Script to replace console.* statements with proper logging
 * using the logger from '@/lib/logger'
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const stats = [];

function hasLoggerImport(content) {
  return content.includes("from '@/lib/logger'") || content.includes('from "@/lib/logger"');
}

function addLoggerImport(content) {
  // Find the last import statement
  const lines = content.split('\n');
  let lastImportIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('import ') && !lines[i].includes('type {')) {
      lastImportIndex = i;
    }
  }

  // Add logger import after last import
  if (lastImportIndex >= 0) {
    lines.splice(lastImportIndex + 1, 0, "import { logger } from '@/lib/logger';");
  } else {
    // No imports found, add at the beginning
    lines.unshift("import { logger } from '@/lib/logger';");
  }

  return lines.join('\n');
}

function replaceConsoleLogs(content) {
  let modified = content;

  // Replace console.error with logger.error
  // Pattern: console.error('message', error) or console.error('message:', error)
  modified = modified.replace(
    /console\.error\(\s*["'`]([^"'`]+)["'`]\s*,\s*([^)]+)\)/g,
    (match, message, args) => {
      const cleanMessage = message.replace(/[:\s]+$/, '');
      const trimmedArgs = args.trim();

      // Check if it's an error object or simple variable
      if (trimmedArgs.includes('.') || trimmedArgs === 'error' || trimmedArgs === 'err' || trimmedArgs === 'e') {
        return `logger.error({ error: ${trimmedArgs}.message || ${trimmedArgs}, stack: ${trimmedArgs}.stack }, '${cleanMessage}')`;
      }
      return `logger.error({ data: ${trimmedArgs} }, '${cleanMessage}')`;
    }
  );

  // Replace standalone console.error
  modified = modified.replace(
    /console\.error\(\s*([^)]+)\s*\)/g,
    (match, content) => {
      const trimmed = content.trim();
      // If it's a string literal, just log it
      if (trimmed.startsWith('"') || trimmed.startsWith("'") || trimmed.startsWith('`')) {
        return `logger.error(${content})`;
      }
      // Otherwise treat as error object
      return `logger.error({ error: ${content} })`;
    }
  );

  // Replace console.warn with logger.warn
  modified = modified.replace(
    /console\.warn\(\s*["'`]([^"'`]+)["'`]\s*,\s*([^)]+)\)/g,
    (match, message, args) => {
      return `logger.warn({ data: ${args.trim()} }, '${message}')`;
    }
  );

  modified = modified.replace(
    /console\.warn\(\s*([^)]+)\s*\)/g,
    (match, content) => {
      const trimmed = content.trim();
      if (trimmed.startsWith('"') || trimmed.startsWith("'") || trimmed.startsWith('`')) {
        return `logger.warn(${content})`;
      }
      return `logger.warn({ data: ${content} })`;
    }
  );

  // Replace console.info with logger.info
  modified = modified.replace(
    /console\.info\(\s*["'`]([^"'`]+)["'`]\s*,\s*([^)]+)\)/g,
    (match, message, args) => {
      return `logger.info({ data: ${args.trim()} }, '${message}')`;
    }
  );

  modified = modified.replace(
    /console\.info\(\s*([^)]+)\s*\)/g,
    (match, content) => {
      const trimmed = content.trim();
      if (trimmed.startsWith('"') || trimmed.startsWith("'") || trimmed.startsWith('`')) {
        return `logger.info(${content})`;
      }
      return `logger.info({ data: ${content} })`;
    }
  );

  // Replace console.log - wrap in development check for debugging logs
  modified = modified.replace(
    /console\.log\(\s*["'`]([^"'`]+)["'`]\s*,\s*([^)]+)\)/g,
    (match, message, args) => {
      return `if (process.env.NODE_ENV === 'development') { logger.debug({ data: ${args.trim()} }, '${message}'); }`;
    }
  );

  modified = modified.replace(
    /console\.log\(\s*([^)]+)\s*\)/g,
    (match, content) => {
      const trimmed = content.trim();
      if (trimmed.startsWith('"') || trimmed.startsWith("'") || trimmed.startsWith('`')) {
        return `if (process.env.NODE_ENV === 'development') { logger.debug(${content}); }`;
      }
      return `if (process.env.NODE_ENV === 'development') { logger.debug({ data: ${content} }); }`;
    }
  );

  return modified;
}

function countConsoleStatements(content) {
  const logCount = (content.match(/console\.log\(/g) || []).length;
  const errorCount = (content.match(/console\.error\(/g) || []).length;
  const warnCount = (content.match(/console\.warn\(/g) || []).length;
  const infoCount = (content.match(/console\.info\(/g) || []).length;

  return { log: logCount, error: errorCount, warn: warnCount, info: infoCount };
}

function processFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');

    const beforeCounts = countConsoleStatements(content);
    const totalBefore = beforeCounts.log + beforeCounts.error + beforeCounts.warn + beforeCounts.info;

    if (totalBefore === 0) {
      return; // No console statements
    }

    let modified = content;

    // Add logger import if not present
    if (!hasLoggerImport(content)) {
      modified = addLoggerImport(modified);
    }

    // Replace console statements
    modified = replaceConsoleLogs(modified);

    const afterCounts = countConsoleStatements(modified);
    const totalAfter = afterCounts.log + afterCounts.error + afterCounts.warn + afterCounts.info;
    const replaced = totalBefore - totalAfter;

    if (replaced > 0) {
      fs.writeFileSync(filePath, modified, 'utf-8');

      stats.push({
        file: filePath,
        consoleLogCount: beforeCounts.log,
        consoleErrorCount: beforeCounts.error,
        consoleWarnCount: beforeCounts.warn,
        consoleInfoCount: beforeCounts.info,
        totalReplaced: replaced,
      });

      const relativePath = path.relative(process.cwd(), filePath);
      console.log(`✓ ${relativePath}: Replaced ${replaced} console statements`);
    }
  } catch (error) {
    console.error(`✗ Error processing ${filePath}:`, error.message);
  }
}

function findFiles(pattern) {
  try {
    const cmd = `find ${pattern} -type f \\( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" \\) ! -path "*/node_modules/*" ! -name "*.test.ts" ! -name "*.spec.ts"`;
    const output = execSync(cmd, { encoding: 'utf-8' });
    return output.trim().split('\n').filter(f => f);
  } catch (error) {
    return [];
  }
}

function main() {
  console.log('Starting console.* replacement...\n');

  // Process files in order of priority
  const patterns = [
    'src/app/api',           // API routes (highest priority)
    'src/lib',               // Library utilities
    'src/app',               // Pages
    'src/components',        // Components
    'src/contexts',          // Contexts
  ];

  for (const pattern of patterns) {
    const files = findFiles(pattern);

    console.log(`\nProcessing ${files.length} files in ${pattern}...\n`);

    for (const file of files) {
      processFile(file);
    }
  }

  // Print summary
  console.log('\n' + '='.repeat(80));
  console.log('SUMMARY');
  console.log('='.repeat(80));

  const totalFiles = stats.length;
  const totalReplaced = stats.reduce((sum, s) => sum + s.totalReplaced, 0);
  const totalLogs = stats.reduce((sum, s) => sum + s.consoleLogCount, 0);
  const totalErrors = stats.reduce((sum, s) => sum + s.consoleErrorCount, 0);
  const totalWarns = stats.reduce((sum, s) => sum + s.consoleWarnCount, 0);
  const totalInfos = stats.reduce((sum, s) => sum + s.consoleInfoCount, 0);

  console.log(`Total files modified: ${totalFiles}`);
  console.log(`Total statements replaced: ${totalReplaced}`);
  console.log(`  - console.log: ${totalLogs}`);
  console.log(`  - console.error: ${totalErrors}`);
  console.log(`  - console.warn: ${totalWarns}`);
  console.log(`  - console.info: ${totalInfos}`);

  console.log('\n' + '='.repeat(80));
  console.log('TOP MODIFIED FILES');
  console.log('='.repeat(80));

  // Sort by total replaced and show top 20
  const topFiles = stats
    .sort((a, b) => b.totalReplaced - a.totalReplaced)
    .slice(0, 20);

  for (const file of topFiles) {
    const relativePath = path.relative(process.cwd(), file.file);
    console.log(`  ${relativePath}: ${file.totalReplaced} replacements`);
  }

  console.log('\n✨ Done!\n');
}

main();
