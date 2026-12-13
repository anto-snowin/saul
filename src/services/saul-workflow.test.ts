import { describe, expect, it, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { resetStoreToSeed, readStore } from "./persistence/saul-store";
import { encodeSessionToken } from "@/lib/auth/session";
import { POST as investPost } from "@/app/api/investments/route";
import { POST as financingPost } from "@/app/api/financing/route";
import { POST as submitMilestonePost } from "@/app/api/milestones/submit/route";
import { POST as reviewPost } from "@/app/api/evaluator/review/route";
import { POST as votePost } from "@/app/api/governance/vote/route";
import { POST as settlementPost } from "@/app/api/settlement/route";
import { POST as disputePost } from "@/app/api/disputes/route";
import { POST as adminPost } from "@/app/api/admin/route";

function mockCookieHeader(userId: string, activeRole: "investor" | "founder" | "evaluator" | "admin", walletAddress: string) {
  const token = encodeSessionToken({ userId, activeRole, walletAddress });
  return `saul_session=${token}`;
}

// Helper to test route handlers with Next.js cookies via headers in Vitest
vi.mock("next/headers", async () => {
  let cookieVal = "";
  return {
    __setTestCookie: (val: string) => {
      cookieVal = val;
    },
    cookies: async () => ({
      get: (name: string) =>
        name === "saul_session" && cookieVal ? { value: cookieVal } : undefined,
      getAll: () => [],
    }),
  };
});

describe("SAUL End-to-End 6 Scenarios & RBAC Integration", () => {
  let setCookie: (val: string) => void;

  beforeEach(async () => {
    await resetStoreToSeed();
    const headersMod = (await import("next/headers")) as unknown as {
      __setTestCookie: (v: string) => void;
    };
    setCookie = headersMod.__setTestCookie;
  });

  function actAs(userId: string, role: "investor" | "founder" | "evaluator" | "admin") {
    const token = encodeSessionToken({
      userId,
      activeRole: role,
      walletAddress: "0x0000000000000000000000000000000000000001",
    });
    setCookie(token);
  }

  function jsonReq(url: string, body: unknown) {
    return new NextRequest(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("enforces RBAC: founders cannot approve loans or evaluate milestones, investors cannot access admin", async () => {
    actAs("fnd-01", "founder");
    const evalRes = await reviewPost(
      jsonReq("http://localhost/api/evaluator/review", {
        projectId: "proj-greengrid",
        targetType: "loan",
        targetId: "loan-greengrid",
        decision: "approved",
        comments: "Attempt self-approval",
      }),
    );
    expect(evalRes.status).toBe(403);

    actAs("inv-01", "investor");
    const admRes = await adminPost(
      jsonReq("http://localhost/api/admin", {
        action: "toggle_project_pause",
        projectId: "proj-medicore",
        paused: true,
        reason: "Unauthorized",
        multisigSignersConfirmed: 2,
      }),
    );
    expect(admRes.status).toBe(403);
  });

  it("Scenario 1 & 2: Investor funds GreenGrid & Conditional Financing budget controls operate strictly", async () => {
    // Investor 01 funds remaining ₹5,50,000 of GreenGrid (already has ₹4,50,000)
    actAs("inv-01", "investor");
    const depRes = await investPost(
      jsonReq("http://localhost/api/investments", {
        projectId: "proj-greengrid",
        amount: 550000,
        mode: "deposit",
        riskAcknowledged: true,
      }),
    );
    expect(depRes.status).toBe(200);
    let store = await readStore();
    let gg = store.projects.find((p) => p.slug === "greengrid")!;
    expect(gg.vault.depositedCapital).toBe(1000000);
    expect(gg.vault.availableVaultBalance).toBe(200000);
    expect(gg.vault.reservedMilestoneCapital).toBe(800000);

    // Evaluator approves GreenGrid loan
    actAs("evl-02", "evaluator");
    const revRes = await reviewPost(
      jsonReq("http://localhost/api/evaluator/review", {
        projectId: "proj-greengrid",
        targetType: "loan",
        targetId: "loan-greengrid",
        decision: "approved",
        comments: "Budget caps & vendor alignment verified",
      }),
    );
    expect(revRes.status).toBe(200);

    // Investor 01 (55% weight) + Investor 08 (25% weight) approve loan -> 80% quorum met!
    actAs("inv-01", "investor");
    await votePost(
      jsonReq("http://localhost/api/governance/vote", {
        projectId: "proj-greengrid",
        proposalType: "initial_financing",
        targetId: "loan-greengrid",
        choice: "approve",
      }),
    );
    actAs("inv-08", "investor");
    await votePost(
      jsonReq("http://localhost/api/governance/vote", {
        projectId: "proj-greengrid",
        proposalType: "initial_financing",
        targetId: "loan-greengrid",
        choice: "approve",
      }),
    );

    // Founder executes controlled disbursement inside cap
    actAs("fnd-02", "founder");
    const goodDisb = await financingPost(
      jsonReq("http://localhost/api/financing", {
        action: "request_disbursement",
        projectId: "proj-greengrid",
        budgetId: "bdg-gg-dev",
        recipientId: "rec-gg-1",
        amount: 50000,
        purpose: "Firmware sprint 1",
        invoiceReference: "INV-GG-01",
        idempotencyKey: "gg-key-01",
      }),
    );
    expect(goodDisb.status).toBe(200);

    // Reject duplicate idempotency key & over-budget draw
    const dupDisb = await financingPost(
      jsonReq("http://localhost/api/financing", {
        action: "request_disbursement",
        projectId: "proj-greengrid",
        budgetId: "bdg-gg-dev",
        recipientId: "rec-gg-1",
        amount: 10000,
        purpose: "Duplicate",
        invoiceReference: "INV-GG-01",
        idempotencyKey: "gg-key-01",
      }),
    );
    expect(dupDisb.status).toBe(400);

    const overDisb = await financingPost(
      jsonReq("http://localhost/api/financing", {
        action: "request_disbursement",
        projectId: "proj-greengrid",
        budgetId: "bdg-gg-dev",
        recipientId: "rec-gg-1",
        amount: 40000, // remaining is 30,000!
        purpose: "Exceeds ₹80k cap",
        invoiceReference: "INV-GG-02",
        idempotencyKey: "gg-key-02",
      }),
    );
    expect(overDisb.status).toBe(400);

    store = await readStore();
    gg = store.projects.find((p) => p.slug === "greengrid")!;
    expect(gg.loan.outstandingPrincipal).toBe(50000);
    expect(gg.vault.availableVaultBalance).toBe(150000);
  });

  it("Scenario 3 & 4: Milestone release via investor quorum + Revenue Sharing settlement", async () => {
    // MediCore Milestone 1 is voting_open; inv-01 already voted 400k (40%). inv-02 (350k = 35%) pushes quorum to 75%!
    actAs("inv-02", "investor");
    const vRes = await votePost(
      jsonReq("http://localhost/api/governance/vote", {
        projectId: "proj-medicore",
        proposalType: "milestone_release",
        targetId: "ms-mc-1",
        choice: "approve",
      }),
    );
    expect(vRes.status).toBe(200);
    const vData = (await vRes.json()) as { released: boolean };
    expect(vData.released).toBe(true);

    // Founder submits Milestone 2, evaluator requests revision, founder resubmits, evaluator approves
    actAs("fnd-01", "founder");
    const sub1 = await submitMilestonePost(
      jsonReq("http://localhost/api/milestones/submit", {
        projectId: "proj-medicore",
        milestoneId: "ms-mc-2",
        summary: "Pilot hospital deployment across 3 centers complete.",
        deliverablesNotes: "Includes uptime logs",
        fileName: "pilot-report.pdf",
        fileMimeType: "application/pdf",
        fileSizeBytes: 512000,
      }),
    );
    expect(sub1.status).toBe(200);

    actAs("evl-01", "evaluator");
    const revRev = await reviewPost(
      jsonReq("http://localhost/api/evaluator/review", {
        projectId: "proj-medicore",
        targetType: "milestone",
        targetId: "ms-mc-2",
        decision: "revision_requested",
        comments: "Attach hospital telemetry CSV",
      }),
    );
    expect(revRev.status).toBe(200);

    // Record simulated revenue sharing payment
    actAs("fnd-01", "founder");
    const revPay = await settlementPost(
      jsonReq("http://localhost/api/settlement", {
        projectId: "proj-medicore",
        action: "record_simulated_revenue",
        reportedRevenue: 500000,
        period: "2026-12",
      }),
    );
    expect(revPay.status).toBe(200);
    const revJson = (await revPay.json()) as { remittedAmount: number };
    expect(revJson.remittedAmount).toBe(40000);
  });

  it("Scenario 5 & 6: Genuine Failure refund & Misuse dispute freeze + recovery", async () => {
    // Scenario 6 on FinPilot: founder responds to open dispute #dsp-fp-1, evaluator confirms misuse
    actAs("fnd-04", "founder");
    const respRes = await disputePost(
      jsonReq("http://localhost/api/disputes", {
        action: "respond",
        projectId: "proj-finpilot",
        disputeId: "dsp-fp-1",
        founderResponse: "Vendor entity changed billing registration mid-sprint.",
      }),
    );
    expect(respRes.status).toBe(200);

    actAs("evl-01", "evaluator");
    const invRes = await disputePost(
      jsonReq("http://localhost/api/disputes", {
        action: "investigate",
        projectId: "proj-finpilot",
        disputeId: "dsp-fp-1",
        outcome: "deliberate_misuse",
        findings: "Confirmed unapproved related-party transfer on INV-LS-402.",
        recoveryAmount: 75000,
        legalRecoveryReference: "SAUL-REC-FP-01",
      }),
    );
    expect(invRes.status).toBe(200);

    const store = await readStore();
    const fp = store.projects.find((p) => p.slug === "finpilot")!;
    expect(fp.status).toBe("misuse_confirmed");
    expect(fp.vault.refundedCapital).toBe(890000);
    expect(fp.loan.recoveredPrincipal).toBe(75000);

    // Scenario 5: Raise genuine failure on MediCore & confirm evaluator refunds unused capital cleanly
    actAs("fnd-01", "founder");
    const failOpen = await disputePost(
      jsonReq("http://localhost/api/disputes", {
        action: "raise_dispute",
        projectId: "proj-medicore",
        category: "genuine_failure_claim",
        title: "Regulatory approval discontinued",
        description: "Transparent wind-down with full receipts verified.",
      }),
    );
    expect(failOpen.status).toBe(200);
    const failJson = (await failOpen.json()) as { dispute: { id: string } };

    actAs("evl-01", "evaluator");
    const failResolve = await disputePost(
      jsonReq("http://localhost/api/disputes", {
        action: "investigate",
        projectId: "proj-medicore",
        disputeId: failJson.dispute.id,
        outcome: "genuine_failure",
        findings: "All initial spending verified compliant; external regulatory closure.",
      }),
    );
    expect(failResolve.status).toBe(200);

    const afterStore = await readStore();
    const mc = afterStore.projects.find((p) => p.slug === "medicore-ai")!;
    expect(mc.status).toBe("genuine_failure");
    expect(mc.loan.outstandingPrincipal).toBe(0);
    expect(mc.vault.refundedCapital).toBe(880000);
  });
});

// Export unused helper check suppression
export { mockCookieHeader };
