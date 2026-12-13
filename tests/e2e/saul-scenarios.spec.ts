import { test, expect } from "@playwright/test";

test.describe("SAUL Platform End-to-End UI & Responsive Flows", () => {
  test("Landing page renders hero, animated vault flow, featured startups, and navigates cleanly", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Capital That Moves/i }),
    ).toBeVisible();
    await expect(page.getByText("MediCore AI").first()).toBeVisible();
    await expect(page.getByText("GreenGrid").first()).toBeVisible();
    await expect(page.getByText("EduBridge").first()).toBeVisible();

    // Check no horizontal overflow on desktop or mobile
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(hasOverflow).toBe(false);

    await page.getByRole("link", { name: "Explore Startups" }).first().click();
    await expect(page).toHaveURL(/\/startups/);
    await expect(
      page.getByRole("heading", { name: /Explore Startups on SAUL/i }),
    ).toBeVisible();
  });

  test("Demo role sign-in, investor vault modal, startup expenses, evaluator desk, and admin portal work end-to-end", async ({
    page,
  }) => {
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

    // Navigate to Investor Governance
    await page.goto("/investor/governance");
    await expect(
      page.getByText(/Open Milestone Release Ballots/i),
    ).toBeVisible();

    // Switch to Startup Founder portal
    await page.goto("/login");
    await page.getByRole("button", { name: /Dr\. Aditi Sharma/i }).click();
    await expect(page).toHaveURL(/\/startup\/dashboard/);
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
    await expect(
      page.getByText(/Non-Custodial Multisig Guardrail Active/i),
    ).toBeVisible();
  });
});
