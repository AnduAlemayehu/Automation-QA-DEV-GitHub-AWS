import { expect, Page } from "@playwright/test";

export async function ensureMinimumStake(
  page: Page,
  requestedStake: number,
): Promise<number> {
  if (!Number.isFinite(requestedStake) || requestedStake <= 0) {
    throw new Error(`Invalid requested stake: ${requestedStake}`);
  }

  const validationText = [
    ...(await page
      .locator("ion-modal#place-bet-modal:visible")
      .allInnerTexts()),
    ...(await page
      .locator(
        ".compact-validation-bar:visible, .invalid-odd:visible",
      )
      .allTextContents()),
    ...(await page
      .getByText(/Min\s*Bet\s*:/i)
      .allTextContents()),
  ].join(" ");

  const minimumPatterns = [
    /min(?:imum)?\s*(?:bet|stake)(?:\s+amount)?\s*[:=]\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)/i,
    /stake\s+must\s+be\s+at\s+least\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)/i,
    /minimum\s+(?:stake|bet)(?:\s+amount)?\s+(?:is|of)\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)/i,
  ];

  for (const pattern of minimumPatterns) {
    const match = validationText.match(pattern);
    if (!match) continue;

    const minimumStake = Number(match[1].replace(/,/g, ""));
    if (!Number.isFinite(minimumStake) || minimumStake <= 0) {
      throw new Error(`Invalid displayed minimum stake: ${match[1]}`);
    }

    if (requestedStake >= minimumStake) return requestedStake;

    const stakeInput = page
      .locator(
        'ion-modal#place-bet-modal:visible input[formcontrolname="stake"], input[placeholder="Stake"]:visible',
      )
      .first();
    const adjustedStake = String(minimumStake);

    console.warn(
      `⚠️ Requested stake ${requestedStake} is below the displayed market minimum ` +
        `${minimumStake}. Raising stake to ${minimumStake} to continue.`,
    );

    await expect(stakeInput).toBeVisible({ timeout: 5000 });
    await stakeInput.fill(adjustedStake);
    await expect(stakeInput).toHaveValue(adjustedStake);

    return minimumStake;
  }

  return requestedStake;
}
