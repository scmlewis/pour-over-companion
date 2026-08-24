import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const OUT = path.resolve('docs/screenshots');
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
});
const page = await context.newPage();
page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE ERR:', m.text()); });

const BASE = 'http://localhost:3000';

async function clickByText(re) {
  const el = page.getByRole('button', { name: re }).first();
  await el.waitFor({ state: 'attached', timeout: 8000 });
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await el.click({ force: true });
}

async function screenshot(name) {
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(`saved ${name}.png`);
}

async function dismissOnboarding() {
  const skipBtn = page.getByRole('button', { name: /略過|Skip/i });
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
    await page.waitForTimeout(500);
  }
}

// 1. Home screen
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await dismissOnboarding();
await page.waitForTimeout(500);
await screenshot('01-home');

// 2. Bean Cellar
await clickByText(/精品豆窖|Bean Cellar/i);
await page.waitForTimeout(1000);
await screenshot('02-bean-cellar');

// 3. Method Selector (go back home first, then browse methods)
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await dismissOnboarding();
await page.waitForTimeout(300);
await clickByText(/揀沖煮方法|Select Brew Method/i);
await page.waitForTimeout(1000);
await screenshot('03-method-selector');

// 4. Recipe Detail (select first recipe, then click Continue)
const recipeCard = page.locator('.cursor-pointer').first();
await recipeCard.waitFor({ state: 'visible', timeout: 5000 });
await recipeCard.click();
await page.waitForTimeout(500);
// Click Continue button to navigate to recipe detail
await clickByText(/繼續|Continue/i);
await page.waitForTimeout(1000);
await screenshot('04-recipe-detail');

// 5. Prep Checklist (scroll down and click Proceed to Prep)
await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
await page.waitForTimeout(300);
await clickByText(/進入沖煮準備|Proceed to Prep/i);
await page.waitForTimeout(800);
await clickByText(/全部完成|Check All/i);
await page.waitForTimeout(400);
await screenshot('05-prep-checklist');

// 6. Brew Timer (start brewing)
await clickByText(/進入沖煮計時|Start Brewing Timer/i);
await page.waitForTimeout(2000);
await screenshot('06-brew-timer');

// 7. Barista Lab
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await dismissOnboarding();
await page.waitForTimeout(300);
await clickByText(/咖啡萃取實驗室|Barista Lab/i);
await page.waitForTimeout(1000);
await screenshot('07-barista-lab');

// 8. History (empty state — no direct button; navigate via React state)
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await dismissOnboarding();
await page.waitForTimeout(300);
await page.evaluate(() => {
  const root = document.getElementById('root');
  if (!root) return;
  const fiberKey = Object.keys(root).find(k => k.startsWith('__reactFiber'));
  if (!fiberKey) return;
  const walk = (node) => {
    if (!node) return null;
    if (node.type && node.type.name === 'App') return node;
    return walk(node.child) || walk(node.sibling);
  };
  const appFiber = walk(root[fiberKey]);
  if (!appFiber) return;
  let hook = appFiber.memoizedState;
  while (hook) {
    if (hook.queue && hook.queue.dispatch) {
      hook.queue.dispatch('history');
      break;
    }
    hook = hook.next;
  }
});
await page.waitForTimeout(1000);
await screenshot('08-history');

await browser.close();
console.log('ALL SCREENSHOTS DONE');
