import { test, expect } from "@playwright/test";

test.describe("SAUL Platform End-to-End UI Flows", () => {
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

    await page.getByRole("link", { name: "Explore Startups" }).first().click();
    await expect(page).toHaveURL(/\/startups/);
    await expect(
      page.getByRole("heading", { name: /Explore Startups on SAUL/i }),
    ).toBeVisible();
  });

  test("Demo role sign-in, investor dashboard, startup portal, evaluator desk, and admin portal render cleanly", async ({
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
      page.getByText(/Investor Portfolio & Accountability Overview/i),
    ).toBeVisible();
    await expect(page.getByText(/Total Portfolio Value/i)).toBeVisible();

    // Navigate to Investor Governance
    await page.getByRole("link", { name: "Governance" }).first().click();
    await expect(page).toHaveURL(/\/investor\/governance/);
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

    // Switch to Evaluator portal
    await page.goto("/login");
    await page.getByRole("button", { name: /Rajesh Subramanian/i }).click();
    await expect(page).toHaveURL(/\/evaluator\/dashboard/);
    await expect(
      page.getByText(/Independent Evaluator Assurance Desk/i),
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
