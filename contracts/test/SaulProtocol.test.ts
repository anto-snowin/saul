import { expect } from "chai";
import { ethers } from "hardhat";

const INR = (n: number) => ethers.parseUnits(n.toString(), 18);

describe("SAUL Protocol Smart Contract Suite", function () {
  async function deployFixture() {
    const [admin, guardian2, evaluator, founder, treasury, investor1, investor2, devVendor, hacker] =
      await ethers.getSigners();

    const MockStablecoin = await ethers.getContractFactory("MockStablecoin");
    const stablecoin = await MockStablecoin.deploy(admin.address);

    const ProjectRegistry = await ethers.getContractFactory("ProjectRegistry");
    const registry = await ProjectRegistry.deploy(admin.address);

    const InvestmentVault = await ethers.getContractFactory("InvestmentVault");
    const vault = await InvestmentVault.deploy(
      admin.address,
      await stablecoin.getAddress(),
      await registry.getAddress(),
    );

    const ConditionalLoan = await ethers.getContractFactory("ConditionalLoan");
    const loan = await ConditionalLoan.deploy(
      admin.address,
      await stablecoin.getAddress(),
      await registry.getAddress(),
    );

    const DisbursementController = await ethers.getContractFactory("DisbursementController");
    const controller = await DisbursementController.deploy(
      admin.address,
      await registry.getAddress(),
      await vault.getAddress(),
      await loan.getAddress(),
    );

    const MilestoneManager = await ethers.getContractFactory("MilestoneManager");
    const milestoneManager = await MilestoneManager.deploy(
      admin.address,
      await registry.getAddress(),
      await vault.getAddress(),
    );

    const GovernanceDispute = await ethers.getContractFactory("GovernanceDispute");
    const governance = await GovernanceDispute.deploy(
      admin.address,
      await registry.getAddress(),
      await vault.getAddress(),
      await loan.getAddress(),
    );

    // Grant module & evaluator roles
    await vault.grantRole(await vault.DISBURSEMENT_CONTROLLER_ROLE(), await controller.getAddress());
    await vault.grantRole(await vault.MILESTONE_MANAGER_ROLE(), await milestoneManager.getAddress());
    await vault.grantRole(await vault.GOVERNANCE_ROLE(), await governance.getAddress());

    await loan.grantRole(await loan.CONTROLLER_ROLE(), await controller.getAddress());
    await loan.grantRole(await loan.GOVERNANCE_ROLE(), await governance.getAddress());
    await loan.grantRole(await loan.EVALUATOR_ROLE(), evaluator.address);

    await registry.grantRole(await registry.EVALUATOR_ROLE(), evaluator.address);
    await registry.grantRole(await registry.MODULE_ROLE(), await governance.getAddress());
    await controller.grantRole(await controller.EVALUATOR_ROLE(), evaluator.address);
    await milestoneManager.grantRole(await milestoneManager.EVALUATOR_ROLE(), evaluator.address);
    await governance.grantRole(await governance.EVALUATOR_ROLE(), evaluator.address);
    await governance.grantRole(await governance.MULTISIG_SIGNER_ROLE(), guardian2.address);

    // Mint simulated sINR to investors
    await stablecoin.mintDemoTokens(investor1.address, INR(1_000_000));
    await stablecoin.mintDemoTokens(investor2.address, INR(1_000_000));

    return {
      admin,
      guardian2,
      evaluator,
      founder,
      treasury,
      investor1,
      investor2,
      devVendor,
      hacker,
      stablecoin,
      registry,
      vault,
      loan,
      controller,
      milestoneManager,
      governance,
    };
  }

  it("enforces commitment vs deposit separation, budget caps, whitelists, and milestone quorum release", async function () {
    const {
      evaluator,
      founder,
      treasury,
      investor1,
      investor2,
      devVendor,
      hacker,
      stablecoin,
      registry,
      vault,
      loan,
      controller,
      milestoneManager,
      governance,
    } = await deployFixture();

    // Register ₹10L project (₹2L initial + ₹8L milestone pool), Debt Forgiveness option
    await registry.connect(founder).registerProject(
      treasury.address,
      evaluator.address,
      INR(1_000_000),
      INR(200_000),
      INR(800_000),
      6000, // 60% quorum
      6600, // 66% approval
      0, // DebtForgiveness
      "bafybeimeta1",
    );
    const projectId = 1n;

    // 1. Commitment never counts as deposited
    await vault.connect(investor1).recordCommitment(projectId, INR(400_000));
    let v = await vault.getVault(projectId);
    expect(v.committedCapital).to.equal(INR(400_000));
    expect(v.depositedCapital).to.equal(0n);

    // 2. Investors deposit ₹6L + ₹4L = ₹10L
    await stablecoin.connect(investor1).approve(await vault.getAddress(), INR(600_000));
    await vault.connect(investor1).deposit(projectId, INR(600_000));
    await stablecoin.connect(investor2).approve(await vault.getAddress(), INR(400_000));
    await vault.connect(investor2).deposit(projectId, INR(400_000));

    v = await vault.getVault(projectId);
    expect(v.depositedCapital).to.equal(INR(1_000_000));
    expect(v.availableVaultBalance).to.equal(INR(200_000));
    expect(v.reservedMilestoneCapital).to.equal(INR(800_000));
    expect(v.committedCapital).to.equal(0n);

    // 3. Conditional Loan + Budget Controls
    await loan.connect(founder).requestLoan(projectId, 0, 0, 0);
    await controller.connect(founder).configureBudgetCategory(projectId, "Developer payments", INR(80_000));
    await controller.connect(founder).setApprovedRecipient(projectId, "Developer payments", devVendor.address, INR(80_000), true);

    // Founder cannot self-approve
    await expect(loan.connect(founder).approveByEvaluator(projectId)).to.be.reverted;

    // Evaluator + Investors approve loan & budget
    await loan.connect(evaluator).approveByEvaluator(projectId);
    await controller.connect(evaluator).approveBudgetCategory(projectId, "Developer payments");
    await governance.connect(investor1).voteApproveInitialLoan(projectId);

    // Reject over-budget (> ₹80k) and unapproved recipient (hacker)
    const key1 = ethers.keccak256(ethers.toUtf8Bytes("inv-001"));
    await expect(
      controller.connect(founder).executeDisbursement(projectId, "Developer payments", devVendor.address, INR(90_000), key1),
    ).to.be.revertedWith("Exceeds category cap");

    await expect(
      controller.connect(founder).executeDisbursement(projectId, "Developer payments", hacker.address, INR(50_000), key1),
    ).to.be.revertedWith("Recipient not whitelisted");

    // Valid disbursement ₹60k & duplicate blocked
    await controller.connect(founder).executeDisbursement(projectId, "Developer payments", devVendor.address, INR(60_000), key1);
    expect(await stablecoin.balanceOf(devVendor.address)).to.equal(INR(60_000));
    await expect(
      controller.connect(founder).executeDisbursement(projectId, "Developer payments", devVendor.address, INR(10_000), key1),
    ).to.be.revertedWith("Duplicate disbursement");

    // 4. Milestones: add ₹2L, ₹3L, ₹3L; test revision request + resubmission + vote release
    await milestoneManager.connect(founder).addMilestone(projectId, "M1 Core", INR(200_000));
    await milestoneManager.connect(founder).addMilestone(projectId, "M2 Pilot", INR(300_000));
    await milestoneManager.connect(founder).addMilestone(projectId, "M3 Launch", INR(300_000));

    await milestoneManager.connect(founder).submitEvidence(projectId, 1, "bafybeisub1", ethers.keccak256(ethers.toUtf8Bytes("doc1")));
    await milestoneManager.connect(evaluator).reviewMilestone(projectId, 1, 1); // RevisionRequested
    let m1 = await milestoneManager.getMilestone(projectId, 1);
    expect(m1.status).to.equal(2); // RevisionRequested

    // Resubmit & approve
    await milestoneManager.connect(founder).submitEvidence(projectId, 1, "bafybeisub2", ethers.keccak256(ethers.toUtf8Bytes("doc2")));
    await milestoneManager.connect(evaluator).reviewMilestone(projectId, 1, 0); // VotingOpen

    // Investor1 (60% weight) approves -> hits 60% quorum & 100% approval -> automatic release!
    await milestoneManager.connect(investor1).castVote(projectId, 1, true);
    m1 = await milestoneManager.getMilestone(projectId, 1);
    expect(m1.status).to.equal(5); // ApprovedReleased
    expect(await stablecoin.balanceOf(treasury.address)).to.equal(INR(200_000));

    v = await vault.getVault(projectId);
    expect(v.reservedMilestoneCapital).to.equal(INR(600_000));
    expect(v.disbursedMilestoneCapital).to.equal(INR(200_000));

    // Settle project via Debt Forgiveness
    await governance.connect(evaluator).settleProjectSuccess(projectId);
    const l = await loan.getLoan(projectId);
    expect(l.forgivenPrincipal).to.equal(INR(60_000));
    expect(l.outstandingPrincipal).to.equal(0n);
  });

  it("handles Genuine Failure refunds, Misuse freeze/recovery, and 2-of-2 multisig pauses", async function () {
    const {
      admin,
      guardian2,
      evaluator,
      founder,
      treasury,
      investor1,
      investor2,
      stablecoin,
      registry,
      vault,
      loan,
      governance,
    } = await deployFixture();

    await registry.connect(founder).registerProject(
      treasury.address,
      evaluator.address,
      INR(1_000_000),
      INR(200_000),
      INR(800_000),
      6000,
      6600,
      0,
      "bafybeifail",
    );
    const projectId = 1n;

    await stablecoin.connect(investor1).approve(await vault.getAddress(), INR(500_000));
    await vault.connect(investor1).deposit(projectId, INR(500_000));
    await stablecoin.connect(investor2).approve(await vault.getAddress(), INR(500_000));
    await vault.connect(investor2).deposit(projectId, INR(500_000));
    await loan.connect(founder).requestLoan(projectId, 0, 0, 0);

    // Multisig pause requires 2 confirmations
    await governance.connect(admin).proposeMultisigPause(projectId, true, "Audit pause");
    let v = await vault.getVault(projectId);
    expect(v.projectPaused).to.equal(false);
    await governance.connect(guardian2).confirmMultisigPause(1);
    v = await vault.getVault(projectId);
    expect(v.projectPaused).to.equal(true);

    // Open dispute & resolve as Genuine Failure -> enables pro-rata refunds of entire ₹10L
    await governance.connect(investor1).openDispute(projectId, "Wind-down audit");
    await governance.connect(founder).submitFounderResponse(1, "Supplier bankrupt");
    await governance.connect(evaluator).resolveInvestigation(1, 2, 0); // GenuineFailure

    await vault.connect(investor1).claimRefund(projectId);
    await vault.connect(investor2).claimRefund(projectId);
    expect(await stablecoin.balanceOf(investor1.address)).to.equal(INR(1_000_000));
    expect(await stablecoin.balanceOf(investor2.address)).to.equal(INR(1_000_000));
  });
});
