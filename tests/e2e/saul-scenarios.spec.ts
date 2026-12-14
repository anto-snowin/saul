import { test, expect } from "@playwright/test";

test.describe("SAUL Platform End-to-End UI & Responsive Flows", () => {
  test("Landing page renders hero, Three.js 3D vault, featured startups, and navigates cleanly", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Capital That Moves/i }),
    ).toBeVisible();
    await expect(page.getByText("MediCore AI").first()).toBeVisible();
    await expect(page.getByText("GreenGrid").first()).toBeVisible();
    await expect(page.getByText("EduBridge").first()).toBeVisible();

    // Verify 3D vault stage switching & viewport X-Ray toggle work without runtime errors
    await page.getByRole("button", { name: /X-Ray View/i }).click();
    await expect(page.getByRole("button", { name: /Exploded X-Ray/i })).toBeVisible();
    await page.getByRole("button", { name: /Conditional Loan/i }).click();
    await expect(page.getByText(/Dev ₹80k/i)).toBeVisible();

    // Verify interactive Partition Simulator & Verification Filter work smoothly
    const honestBtn = page.getByRole("button", {
      name: "Honest Failure",
      exact: true,
    });
    await honestBtn.scrollIntoViewIfNeeded();
    await honestBtn.click();
    await expect(page.getByText(/refunded pro-rata/i)).toBeVisible();

    const tierBtn = page.getByRole("button", {
      name: /TIER 01 • ON-CHAIN VERIFIED/i,
    });
    await tierBtn.scrollIntoViewIfNeeded();
    await tierBtn.click();
    await expect(page.getByText(/Specimen Verification Payload/i)).toBeVisible();

    expect(errors).toEqual([]);

    // Check no horizontal overflow on desktop or mobile
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(hasOverflow).toBe(false);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole("link", { name: "Explore Startups" }).first().click();
    await expect(page).toHaveURL(/\/startups/);
    await expect(
      page.getByRole("heading", { name: /Explore Startups on SAUL/i }),
    ).toBeVisible();
    await expect(page.getByText(/SAUL-CORE/i).first()).toBeVisible();

    await page.goto("/how-it-works");
    await expect(
      page.getByRole("heading", { name: /How SAUL Balances/i }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("Demo role sign-in, investor vault modal, startup expenses, evaluator desk, and admin portal work end-to-end", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: /Sign In to SAUL Protocol/i }),
    ).toBeVisible();

    // Sign in as Investor Arjun Mehta
    await page.getByRole("button", { name: /Arjun Mehta/i }).click();
    await expect(page).toHaveURL(/\/investor\/dashboard/);
    await expect(
      page.getByRole("heading", { name: /Investor Portfolio & Accountability Overview/i }),
    ).toBeVisible();
    await expect(page.getByText(/Total Portfolio Value/i)).toBeVisible();

    // Open GreenGrid startup detail & open Deposit modal
    await page.goto("/investor/startups/greengrid");
    await expect(page.getByText(/Segregated Vault Ledger/i)).toBeVisible();
    await page.getByRole("button", { name: /Deposit \/ Commit sINR/i }).click();
    await expect(page.getByText(/Step 1 of 3/i)).toBeVisible();
    await page.getByRole("button", { name: /Review Risk Disclosure/i }).click();
    await expect(page.getByText(/Mandatory Financial Risk/i)).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).or(page.locator("button:has-text('Back')")).first().click();

    // Navigate to Investor Vaults (3D Vault Inspector) & Governance
    await page.goto("/investor/vaults");
    await expect(
      page.getByRole("heading", { name: /Segregated Project Investment Vaults/i }),
    ).toBeVisible();

    await page.goto("/investor/governance");
    await expect(
      page.getByText(/Open Milestone Release Ballots/i),
    ).toBeVisible();

    // Switch to Startup Founder portal & 3D Milestone Gate Tower
    await page.goto("/login");
    await page.getByRole("button", { name: /Dr\. Aditi Sharma/i }).click();
    await expect(page).toHaveURL(/\/startup\/dashboard/);
    await expect(page.getByText(/3D Milestone Gate Tower/i)).toBeVisible();
    await expect(
      page.getByText(/Conditional Budget Utilization/i),
    ).toBeVisible();
    await page.goto("/startup/expenses");
    await expect(
      page.getByText(/Execute Authorized Disbursement/i),
    ).toBeVisible();

    // Switch to Evaluator portal
    await page.goto("/login");
    await page.getByRole("button", { name: /Rajesh Subramanian/i }).click();
    await expect(page).toHaveURL(/\/evaluator\/dashboard/);
    await expect(
      page.getByRole("heading", { name: /Independent Evaluator Assurance Desk/i }),
    ).toBeVisible();
    await page.goto("/evaluator/disputes");
    await expect(
      page.getByRole("heading", { name: /Auditable Dispute Investigation Desk/i }),
    ).toBeVisible();

    // Switch to Admin portal
    await page.goto("/login");
    await page.getByRole("button", { name: /Vikramaditya Sen/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await expect(page.locator("main").getByText(/GUARD-ADM/i)).toBeVisible();
    await expect(
      page.getByText(/Non-Custodial Multisig Guardrail Active/i),
    ).toBeVisible();
  });
});
