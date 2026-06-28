import { test, expect, Page } from '@playwright/test';

// App under test: Coffee Cart — https://seleniumbase.io/coffee/
// Routes: menu — /coffee/, cart — /coffee/cart
//
// This file is a structural skeleton only. Test bodies are intentionally
// left as test.skip(true, 'TODO: ...') placeholders — no locators or
// expect() assertions are implemented yet. Replace each TODO with the
// real steps/assertions described in the comment.

async function addRandomDrinks(page: Page, count: number = 2): Promise<void> {
  const cups = page.locator('.cup');
  const cupsCount = await cups.count();
  console.log('Total cups: ' + cupsCount);

  const randomIndices: number[] = [];
  for (let i = 0; i < count; i++) {
    let randomIndex;
    do {
      randomIndex = Math.floor(Math.random() * cupsCount);
    } while (randomIndices.includes(randomIndex));
    randomIndices.push(randomIndex);
  }
  console.log('Selecting random cups with indices: ' + randomIndices.join(', '));
  const randomCups = randomIndices.map(index => cups.nth(index));

  for (const cup of randomCups) {
    await cup.click();
  }
}

async function openCart(page: Page): Promise<void> {
  await page.locator('[href="/coffee/cart"]').click();
}

async function doPayment(page: Page): Promise<void> {
  await page.locator('[data-test="checkout"]').click();
  await page.locator('#name').fill('John Doe');
  await page.locator('#email').fill('john.doe@example.com');
  await page.locator('#submit-payment').click();
}

test.describe('Coffee Cart', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/coffee/');
  });

  test('Smoke: menu loads with drinks list and Total button @smoke', async ({ page }) => {
    await expect(page.locator('#app')).toBeVisible();
    await expect(page.locator('[data-test="checkout"]')).toBeVisible();
  });

  test('Adding two different drinks updates the header cart counter and Total', async ({
    page,
  }) => {
    await addRandomDrinks(page);

    await expect(page.locator('[href="/coffee/cart"]')).not.toHaveText('cart (0)');
    await expect(page.locator('[data-test="checkout"]')).not.toHaveText('Total: $0.00');
  });

  test('Cart page lists exactly the added items', async ({ page }) => {
    const countOfSelectedDrinks = 2;
    await addRandomDrinks(page);
    await openCart(page);

    await expect(page.locator('*:not(.cart-preview) > .list-item')).toHaveCount(
      countOfSelectedDrinks,
    );
  });

  test('Increasing item quantity on the cart page updates counter and Total', async ({ page }) => {
    const countOfSelectedDrinks = 2;
    await addRandomDrinks(page);
    await openCart(page);
    const initialTotalText =
      (await page.locator('[data-test="checkout"]').textContent()) ?? 'Total: $0.00';

    await page
      .locator('*:not(.cart-preview) > .list-item')
      .locator('button[aria-label*="Add one"]')
      .first()
      .click();

    await expect(page.locator('[href="/coffee/cart"]')).toHaveText(
      'cart (' + (countOfSelectedDrinks + 1) + ')',
    );
    await expect(page.locator('[data-test="checkout"]')).not.toHaveText(initialTotalText);
  });

  test('Empty cart shows no items on a fresh session', async ({ page }) => {
    await openCart(page);
    await expect(page.locator('*:not(.cart-preview) > .list-item')).toHaveCount(0);
  });

  test('Payment modal shows Name, Email and Submit', async ({ page }) => {
    await page.locator('[data-test="checkout"]').click();

    await expect(page.locator('.modal-content')).toBeVisible();
    await expect.soft(page.locator('#name')).toBeVisible();
    await expect.soft(page.locator('#email')).toBeVisible();
    await expect.soft(page.locator('#submit-payment')).toBeVisible();
  });

  test.describe('Optional', () => {
    test('Promo dialog after a 3rd drink is dismissed with No', async ({ page }) => {
      const countOfSelectedDrinks = 3;
      await addRandomDrinks(page, countOfSelectedDrinks);
      await page.getByText("Nah, I'll skip.").click();
      await openCart(page);

      await expect(page.locator('*:not(.cart-preview) > .list-item')).toHaveCount(
        countOfSelectedDrinks,
      );
    });

    test('Completed payment form shows a success message', async ({ page }) => {
      await doPayment(page);
      await expect(
        page.getByText('Thanks for your purchase. Please check your email for payment.'),
      ).toBeVisible();
    });

    test('Skipped on a specific browser with a documented reason', async ({
      page,
      browserName,
    }) => {
      test.skip(
        browserName === 'webkit',
        'webkit project is disabled in playwright.config.ts for this assignment',
      );

      await doPayment(page);
      await expect(
        page.getByText('Thanks for your purchase. Please check your email for payment.'),
      ).toBeVisible();
    });

    test('Annotated with a tracking issue', async ({ page }) => {
      const issueUrl = 'https://example.com/issues/123';
      test.info().annotations.push({ type: 'issue', description: issueUrl });

      await doPayment(page);
      await expect(
        page.getByText('Thanks for your purchase. Please check your email for payment.'),
      ).toBeVisible();
    });
  });
});
