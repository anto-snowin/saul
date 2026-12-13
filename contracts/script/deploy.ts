import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying SAUL Protocol with account:", deployer.address);

  const MockStablecoin = await ethers.getContractFactory("MockStablecoin");
  const stablecoin = await MockStablecoin.deploy(deployer.address);
  await stablecoin.waitForDeployment();
  const stablecoinAddr = await stablecoin.getAddress();

  const ProjectRegistry = await ethers.getContractFactory("ProjectRegistry");
  const registry = await ProjectRegistry.deploy(deployer.address);
  await registry.waitForDeployment();
  const registryAddr = await registry.getAddress();

  const InvestmentVault = await ethers.getContractFactory("InvestmentVault");
  const vault = await InvestmentVault.deploy(
    deployer.address,
    stablecoinAddr,
    registryAddr,
  );
  await vault.waitForDeployment();
  const vaultAddr = await vault.getAddress();

  const ConditionalLoan = await ethers.getContractFactory("ConditionalLoan");
  const loan = await ConditionalLoan.deploy(
    deployer.address,
    stablecoinAddr,
    registryAddr,
  );
  await loan.waitForDeployment();
  const loanAddr = await loan.getAddress();

  const DisbursementController = await ethers.getContractFactory(
    "DisbursementController",
  );
  const controller = await DisbursementController.deploy(
    deployer.address,
    registryAddr,
    vaultAddr,
    loanAddr,
  );
  await controller.waitForDeployment();
  const controllerAddr = await controller.getAddress();

  const MilestoneManager = await ethers.getContractFactory("MilestoneManager");
  const milestoneManager = await MilestoneManager.deploy(
    deployer.address,
    registryAddr,
    vaultAddr,
  );
  await milestoneManager.waitForDeployment();
  const milestoneAddr = await milestoneManager.getAddress();

  const GovernanceDispute = await ethers.getContractFactory("GovernanceDispute");
  const governance = await GovernanceDispute.deploy(
    deployer.address,
    registryAddr,
    vaultAddr,
    loanAddr,
  );
  await governance.waitForDeployment();
  const governanceAddr = await governance.getAddress();

  // Wire cross-contract AccessControl roles
  await (
    await vault.grantRole(await vault.DISBURSEMENT_CONTROLLER_ROLE(), controllerAddr)
  ).wait();
  await (
    await vault.grantRole(await vault.MILESTONE_MANAGER_ROLE(), milestoneAddr)
  ).wait();
  await (
    await vault.grantRole(await vault.GOVERNANCE_ROLE(), governanceAddr)
  ).wait();
  await (
    await loan.grantRole(await loan.CONTROLLER_ROLE(), controllerAddr)
  ).wait();
  await (
    await loan.grantRole(await loan.GOVERNANCE_ROLE(), governanceAddr)
  ).wait();
  await (
    await registry.grantRole(await registry.MODULE_ROLE(), governanceAddr)
  ).wait();

  console.log("MockStablecoin (sINR):", stablecoinAddr);
  console.log("ProjectRegistry:      ", registryAddr);
  console.log("InvestmentVault:      ", vaultAddr);
  console.log("ConditionalLoan:      ", loanAddr);
  console.log("DisbursementCtrl:     ", controllerAddr);
  console.log("MilestoneManager:     ", milestoneAddr);
  console.log("GovernanceDispute:    ", governanceAddr);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
