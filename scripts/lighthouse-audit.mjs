#!/usr/bin/env node
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import fs from 'fs';
import path from 'path';

const URLS = [
  { name: 'Home', url: 'http://localhost:3000/' },
  { name: 'Customer Login', url: 'http://localhost:3000/customer/login' },
  { name: 'Employee Login', url: 'http://localhost:3000/login' },
  { name: 'Booking Wizard', url: 'http://localhost:3000/schedule/zip' }
];

const config = {
  extends: 'lighthouse:default',
  settings: {
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
    formFactor: 'desktop',
    throttling: {
      rttMs: 40,
      throughputKbps: 10240,
      cpuSlowdownMultiplier: 1
    }
  }
};

async function runAudit(url, name) {
  const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless'] });
  const options = {
    logLevel: 'info',
    output: 'json',
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
    port: chrome.port
  };

  const runnerResult = await lighthouse(url, options, config);
  await chrome.kill();

  const { lhr } = runnerResult;
  const scores = {
    performance: Math.round(lhr.categories.performance.score * 100),
    accessibility: Math.round(lhr.categories.accessibility.score * 100),
    bestPractices: Math.round(lhr.categories['best-practices'].score * 100),
    seo: Math.round(lhr.categories.seo.score * 100)
  };

  const metrics = {
    fcp: lhr.audits['first-contentful-paint'].numericValue,
    lcp: lhr.audits['largest-contentful-paint'].numericValue,
    cls: lhr.audits['cumulative-layout-shift'].numericValue,
    tbt: lhr.audits['total-blocking-time'].numericValue
  };

  return { name, url, scores, metrics, report: lhr };
}

async function main() {
  console.log('🚀 Starting Lighthouse Audits...\n');

  const results = [];
  const reportsDir = path.join(process.cwd(), 'lighthouse-reports');

  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  for (const { name, url } of URLS) {
    console.log(`📊 Auditing: ${name} (${url})`);

    try {
      const result = await runAudit(url, name);
      results.push(result);

      // Save detailed report
      const reportPath = path.join(reportsDir, `${name.toLowerCase().replace(/\s+/g, '-')}.json`);
      fs.writeFileSync(reportPath, JSON.stringify(result.report, null, 2));

      console.log(`  ✅ Performance: ${result.scores.performance}`);
      console.log(`  ✅ Accessibility: ${result.scores.accessibility}`);
      console.log(`  ✅ Best Practices: ${result.scores.bestPractices}`);
      console.log(`  ✅ SEO: ${result.scores.seo}`);
      console.log(`  📏 LCP: ${(result.metrics.lcp / 1000).toFixed(2)}s`);
      console.log(`  📏 FCP: ${(result.metrics.fcp / 1000).toFixed(2)}s`);
      console.log(`  📏 CLS: ${result.metrics.cls.toFixed(3)}`);
      console.log('');
    } catch (error) {
      console.error(`  ❌ Failed: ${error.message}\n`);
    }
  }

  // Summary
  const avgScores = {
    performance: Math.round(results.reduce((sum, r) => sum + r.scores.performance, 0) / results.length),
    accessibility: Math.round(results.reduce((sum, r) => sum + r.scores.accessibility, 0) / results.length),
    bestPractices: Math.round(results.reduce((sum, r) => sum + r.scores.bestPractices, 0) / results.length),
    seo: Math.round(results.reduce((sum, r) => sum + r.scores.seo, 0) / results.length)
  };

  console.log('📊 SUMMARY');
  console.log('='.repeat(50));
  console.log(`Average Performance:      ${avgScores.performance}/100`);
  console.log(`Average Accessibility:    ${avgScores.accessibility}/100`);
  console.log(`Average Best Practices:   ${avgScores.bestPractices}/100`);
  console.log(`Average SEO:              ${avgScores.seo}/100`);
  console.log('');
  console.log(`Reports saved to: ${reportsDir}`);
}

// Note: Lighthouse requires dev server running
console.log('⚠️  NOTE: This script requires the dev server to be running');
console.log('   Start with: npm run dev\n');

if (process.env.RUN_LIGHTHOUSE === 'true') {
  main().catch(console.error);
} else {
  console.log('✅ Lighthouse audit script created');
  console.log('   Run with: RUN_LIGHTHOUSE=true node scripts/lighthouse-audit.mjs');
}
