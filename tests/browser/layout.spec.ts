import { test, expect, type Page } from '@playwright/test';

test.use({ hasTouch: true });

const RESERVE = 112;
const phones = [[320, 568], [360, 584], [360, 640], [360, 800], [375, 553], [375, 667], [390, 664], [390, 844], [412, 915]];
const others = [[768, 1024], [1024, 768], [1366, 768], [1920, 1080], [844, 390]];

async function play(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play as guest', exact: true }).click();
  await expect(page.locator('body')).toHaveClass(/game-focus/);
  return page.evaluate(() => {
    const box = (selector: string) => {
      const { left, top, right, bottom, width, height } = document.querySelector(selector)!.getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    };
    const canvas = document.querySelector<HTMLCanvasElement>('#maze')!;
    return {
      canvas: box('#maze'), ratio: canvas.width / canvas.height, viewport: { width: innerWidth, height: innerHeight },
      info: ['.hud', '.run-stats', '.cabinet-bottom'].map(box),
      // Values must not be clipped inside their own panel.
      clipped: ['.hud', '.run-stats', '.cabinet-bottom'].filter(s => {
        const e = document.querySelector(s)!; return e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1;
      }),
      scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    };
  });
}

for (const [width, height] of [...phones, ...others]) {
  test(`focus mode keeps tiles square at ${width}x${height}`, async ({ page }) => {
    const layout = await play(page, width, height), { canvas, viewport } = layout;
    expect(Math.abs(canvas.width / canvas.height / layout.ratio - 1)).toBeLessThan(.005);
    expect(layout.ratio).toBeCloseTo(28 / 39, 5);
    expect(layout.scroll[0]).toBeLessThanOrEqual(viewport.width);
    expect(layout.scroll[1]).toBeLessThanOrEqual(viewport.height);
    expect(Math.abs(canvas.top)).toBeLessThan(1);
    expect(Math.abs(canvas.left + canvas.right - viewport.width)).toBeLessThan(1.5);
    expect(layout.clipped).toEqual([]);
    for (const info of layout.info) {
      expect(info.width).toBeGreaterThan(0);
      expect(info.left).toBeGreaterThanOrEqual(-.5); expect(info.right).toBeLessThanOrEqual(viewport.width + .5);
      expect(info.bottom).toBeLessThanOrEqual(viewport.height + .5);
      const apart = info.top >= canvas.bottom - .5 || info.right <= canvas.left + .5 || info.left >= canvas.right - .5;
      expect(apart, 'information never covers the maze').toBe(true);
    }
    if (width / height < 4 / 3) {
      expect(viewport.height - canvas.bottom).toBeGreaterThanOrEqual(RESERVE - 1);
      const expected = Math.min(viewport.width, (viewport.height - RESERVE) * layout.ratio);
      expect(Math.abs(canvas.width - expected)).toBeLessThan(1);
    } else expect(Math.abs(canvas.height - viewport.height)).toBeLessThan(1);
  });
}

test('the area below the maze steers without covering it, and buttons still work', async ({ page, context }) => {
  const { canvas, viewport } = await play(page, 390, 844);
  const touch = await context.newCDPSession(page);
  const x = viewport.width / 2, y = (canvas.bottom + viewport.height) / 2 + 60;
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 40, y }] });
  await expect(page.locator('#touch-stick')).toBeVisible();
  const stick = (await page.locator('#touch-stick').boundingBox())!;
  expect(Math.abs(stick.x + stick.width / 2 - x)).toBeLessThan(2);
  expect(Math.abs(stick.y + stick.height / 2 - y)).toBeLessThan(2);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#touch-stick')).toBeHidden();
  await page.locator('#pause-button').tap();
  await expect(page.getByText('Take a breath.')).toBeVisible();
  await expect(page.locator('#touch-stick')).toBeHidden();
  await page.getByRole('button', { name: 'Resume' }).last().tap();
  await expect(page.getByText('Take a breath.')).toBeHidden();
});

test('the windowed board keeps its proportion and fits the window height', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  const box = (await page.locator('#maze').boundingBox())!;
  expect(Math.abs(box.width / box.height / (28 / 39) - 1)).toBeLessThan(.005);
  expect(box.height).toBeLessThanOrEqual(768);
});

test('a drag that starts on a button does not steer', async ({ page, context }) => {
  await play(page, 390, 844);
  const touch = await context.newCDPSession(page), box = (await page.locator('#pause-button').boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 60, y }] });
  await page.waitForTimeout(100);
  await expect(page.locator('#touch-stick')).toBeHidden();
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
});

test('the joystick art stays on screen when the touch starts at the edge', async ({ page, context }) => {
  const { viewport } = await play(page, 390, 844);
  const touch = await context.newCDPSession(page), x = 4, y = viewport.height - 4;
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 50, y }] });
  await expect(page.locator('#touch-stick')).toBeVisible();
  const stick = (await page.locator('#touch-stick').boundingBox())!;
  expect(stick.x).toBeGreaterThanOrEqual(-.5);
  expect(stick.y + stick.height).toBeLessThanOrEqual(viewport.height + .5);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
});

test('a mouse click on a button works right after a touch drag', async ({ page, context }) => {
  const { viewport } = await play(page, 390, 844);
  const touch = await context.newCDPSession(page), x = viewport.width / 2, y = viewport.height - 60;
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 40, y }] });
  await expect(page.locator('#touch-stick')).toBeVisible();
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#touch-stick')).toBeHidden();
  await page.locator('#pause-button').click();
  await expect(page.getByText('Take a breath.')).toBeVisible();
});

test('the first tap after a quick flick pauses, and exactly once', async ({ page, context }) => {
  const { viewport } = await play(page, 390, 844);
  const touch = await context.newCDPSession(page), x = viewport.width / 2, y = viewport.height - 60;
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 40, y }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(600);
  for (const paused of [true, false, true]) {
    await page.locator('#pause-button').tap();
    await page.waitForTimeout(400);
    await expect(page.getByText('Take a breath.')).toBeVisible({ visible: paused });
  }
});
