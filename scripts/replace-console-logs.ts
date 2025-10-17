#!/usr/bin/env ts-node

/**
 * Script to replace console.* statements with proper logging
 * using the logger from '@/lib/logger'
 */

import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';

interface FileStats {
  file: string;
  consoleLogCount: number;
  consoleErrorCount: number;
  consoleWarnCount: number;
  consoleInfoCount: number;
  totalReplaced: number;
}

const stats: FileStats[] = [];

function hasLoggerImport(content: string): boolean {
  return content.includes("from '@/lib/logger'") || content.includes('from "@/lib/logger"');
}

function addLoggerImport(content: string): string {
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

function replaceConsoleLogs(content: string): string {
  let modified = content;

  // Replace console.error with logger.error
  // Pattern: console.error('message', variable) or console.error('message:', variable)
  modified = modified.replace(
    /console\.error\((["'`])([^"'`]+)["'`],?\s*([^)]*)\)/g,
    (match, quote, message, args) => {
      if (args.trim()) {
        // Has additional arguments - treat as error object
        const cleanMessage = message.replace(/[:\s]+$/, '');
        return `logger.error({ error: ${args.trim()} }, ${quote}${cleanMessage}${quote})`;
      } else {
        return `logger.error(${quote}${message}${quote})`;
      }
    }
  );

  // Replace console.error with error object
  modified = modified.replace(
    /console\.error\(([^)]+)\)/g,
    (match, content) => {
      return `logger.error({ error: ${content} }, 'Error occurred')`;
    }
  );

  // Replace console.warn with logger.warn
  modified = modified.replace(
    /console\.warn\((["'`])([^"'`]+)["'`],?\s*([^)]*)\)/g,
    (match, quote, message, args) => {
      if (args.trim()) {
        return `logger.warn({ data: ${args.trim()} }, ${quote}${message}${quote})`;
      } else {
        return `logger.warn(${quote}${message}${quote})`;
      }
    }
  );

  // Replace console.info - in production logs, in development wraps
  modified = modified.replace(
    /console\.info\((["'`])([^"'`]+)["'`],?\s*([^)]*)\)/g,
    (match, quote, message, args) => {
      if (args.trim()) {
        return `logger.info({ data: ${args.trim()} }, ${quote}${message}${quote})`;
      } else {
        return `logger.info(${quote}${message}${quote})`;
      }
    }
  );

  // Replace console.log - wrap in development check for debugging logs
  modified = modified.replace(
    /console\.log\((["'`])([^"'`]+)["'`],?\s*([^)]*)\)/g,
    (match, quote, message, args) => {
      // For debugging logs, wrap in development check
      if (args.trim()) {
        return `if (process.env.NODE_ENV === 'development') {\n    logger.debug({ data: ${args.trim()} }, ${quote}${message}${quote});\n  }`;
      } else {
        return `if (process.env.NODE_ENV === 'development') {\n    logger.debug(${quote}${message}${quote});\n  }`;
      }
    }
  );

  // Replace remaining simple console.log
  modified = modified.replace(
    /console\.log\(([^)]+)\)/g,
    (match, content) => {
      return `if (process.env.NODE_ENV === 'development') {\n    logger.debug({ data: ${content} });\n  }`;
    }
  );

  return modified;
}

function countConsoleStatements(content: string): {
  log: number;
  error: number;
  warn: number;
  info: number;
} {
  const logCount = (content.match(/console\.log\(/g) || []).length;
  const errorCount = (content.match(/console\.error\(/g) || []).length;
  const warnCount = (content.match(/console\.warn\(/g) || []).length;
  const infoCount = (content.match(/console\.info\(/g) || []).length;

  return { log: logCount, error: errorCount, warn: warnCount, info: infoCount };
}

async function processFile(filePath: string): Promise<void> {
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

      console.log(`✓ ${path.relative(process.cwd(), filePath)}: Replaced ${replaced} console statements`);
    }
  } catch (error) {
    console.error(`✗ Error processing ${filePath}:`, error);
  }
}

async function main() {
  console.log('Starting console.* replacement...\n');

  // Process files in order of priority
  const patterns = [
    'src/app/api/**/*.ts',           // API routes (highest priority)
    'src/lib/**/*.ts',                // Library utilities
    'src/app/**/page.tsx',            // Pages
    'src/components/**/*.tsx',        // Components
    'src/contexts/**/*.tsx',          // Contexts
    'scripts/**/*.ts',                // Scripts
  ];

  for (const pattern of patterns) {
    const files = await glob(pattern, {
      ignore: ['**/node_modules/**', '**/*.test.ts', '**/*.spec.ts'],
    });

    console.log(`\nProcessing ${files.length} files matching ${pattern}...\n`);

    for (const file of files) {
      await processFile(file);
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
  console.log('FILES BY CATEGORY');
  console.log('='.repeat(80));

  // Group by directory
  const byCategory: { [key: string]: FileStats[] } = {};

  for (const stat of stats) {
    const relativePath = path.relative(process.cwd(), stat.file);
    const category = relativePath.split('/')[1] || 'root';

    if (!byCategory[category]) {
      byCategory[category] = [];
    }
    byCategory[category].push(stat);
  }

  for (const [category, files] of Object.entries(byCategory)) {
    const categoryTotal = files.reduce((sum, f) => sum + f.totalReplaced, 0);
    console.log(`\n${category}: ${files.length} files, ${categoryTotal} replacements`);

    for (const file of files.slice(0, 10)) { // Show top 10 per category
      const relativePath = path.relative(process.cwd(), file.file);
      console.log(`  - ${relativePath}: ${file.totalReplaced} replacements`);
    }

    if (files.length > 10) {
      console.log(`  ... and ${files.length - 10} more files`);
    }
  }

  console.log('\n✨ Done!\n');
}

main().catch(console.error);
