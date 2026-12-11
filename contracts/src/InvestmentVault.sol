// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./ProjectRegistry.sol";

/**
 * @title InvestmentVault
 * @notice Segregated per-project escrow vault. Enforces strict capital conservation:
 *         depositedCapital == availableVaultBalance + reservedMilestoneCapital
 *                             + disbursedInitialFinancing + disbursedMilestoneCapital + refundedCapital.
 *         Contains NO arbitrary admin withdrawal function.
 */
contract InvestmentVault is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    bytes32 public constant DISBURSEMENT_CONTROLLER_ROLE = keccak256("DISBURSEMENT_CONTROLLER_ROLE");
    bytes32 public constant MILESTONE_MANAGER_ROLE = keccak256("MILESTONE_MANAGER_ROLE");
    bytes32 public constant GOVERNANCE_ROLE = keccak256("GOVERNANCE_ROLE");
    bytes32 public constant GUARDIAN_ROLE = keccak256("GUARDIAN_ROLE");

    struct VaultAccounting {
        uint256 committedCapital;
        uint256 depositedCapital;
        uint256 availableVaultBalance;
        uint256 reservedMilestoneCapital;
        uint256 disbursedInitialFinancing;
        uint256 disbursedMilestoneCapital;
        uint256 refundedCapital;
        bool projectPaused;
        bool refundsEnabled;
        uint256 refundableSnapshotTotal;
    }

    IERC20 public immutable stablecoin;
    ProjectRegistry public immutable registry;

    mapping(uint256 => VaultAccounting) private _vaults;
    mapping(uint256 => mapping(address => uint256)) public investorDeposits;
    mapping(uint256 => mapping(address => uint256)) public investorCommitments;
    mapping(uint256 => mapping(address => bool)) public refundClaimed;

    event CommitmentRecorded(uint256 indexed projectId, address indexed investor, uint256 amount);
    event Deposited(
        uint256 indexed projectId,
        address indexed investor,
        uint256 amount,
        uint256 allocatedInitial,
        uint256 reservedMilestone
    );
    event InitialDisbursementReleased(uint256 indexed projectId, address indexed recipient, uint256 amount);
    event MilestoneFundsReleased(uint256 indexed projectId, address indexed treasury, uint256 amount);
    event ProjectVaultPaused(uint256 indexed projectId, bool paused, string reason);
    event RefundsEnabled(uint256 indexed projectId, uint256 refundableTotal);
    event RefundClaimed(uint256 indexed projectId, address indexed investor, uint256 amount);

    constructor(address admin, address stablecoinAddress, address registryAddress) {
        require(admin != address(0), "Invalid admin");
        require(stablecoinAddress != address(0), "Invalid token");
        require(registryAddress != address(0), "Invalid registry");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(GUARDIAN_ROLE, admin);
        stablecoin = IERC20(stablecoinAddress);
        registry = ProjectRegistry(registryAddress);
    }

    function recordCommitment(uint256 projectId, uint256 amount) external whenNotPaused {
        require(amount > 0, "Commitment must be positive");
        registry.getProject(projectId);
        VaultAccounting storage v = _vaults[projectId];
        require(!v.projectPaused && !v.refundsEnabled, "Project not accepting commitments");

        v.committedCapital += amount;
        investorCommitments[projectId][msg.sender] += amount;
        emit CommitmentRecorded(projectId, msg.sender, amount);
    }

    function deposit(uint256 projectId, uint256 amount) external nonReentrant whenNotPaused {
        require(amount > 0, "Deposit must be positive");
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        VaultAccounting storage v = _vaults[projectId];
        require(!v.projectPaused && !v.refundsEnabled, "Vault paused or closed");
        require(v.depositedCapital + amount <= p.fundingTarget, "Exceeds funding target");

        stablecoin.safeTransferFrom(msg.sender, address(this), amount);

        uint256 fundedInitial = v.availableVaultBalance + v.disbursedInitialFinancing;
        uint256 remainingInitialNeed = p.initialFinancingAllocation > fundedInitial
            ? p.initialFinancingAllocation - fundedInitial
            : 0;
        uint256 toInitial = amount < remainingInitialNeed ? amount : remainingInitialNeed;
        uint256 toMilestone = amount - toInitial;

        v.depositedCapital += amount;
        v.availableVaultBalance += toInitial;
        v.reservedMilestoneCapital += toMilestone;
        investorDeposits[projectId][msg.sender] += amount;

        // Reduce non-deposited commitment tracker if investor had a prior pledge
        uint256 pendingCommitment = investorCommitments[projectId][msg.sender];
        if (pendingCommitment > 0) {
            uint256 fulfilled = amount < pendingCommitment ? amount : pendingCommitment;
            investorCommitments[projectId][msg.sender] = pendingCommitment - fulfilled;
            v.committedCapital -= fulfilled;
        }

        _assertInvariant(v);
        emit Deposited(projectId, msg.sender, amount, toInitial, toMilestone);
    }

    function releaseDisbursement(
        uint256 projectId,
        address recipient,
        uint256 amount
    ) external onlyRole(DISBURSEMENT_CONTROLLER_ROLE) nonReentrant whenNotPaused {
        VaultAccounting storage v = _vaults[projectId];
        require(!v.projectPaused && !v.refundsEnabled, "Project vault paused");
        require(recipient != address(0), "Invalid recipient");
        require(amount > 0 && amount <= v.availableVaultBalance, "Insufficient initial pool");

        v.availableVaultBalance -= amount;
        v.disbursedInitialFinancing += amount;
        _assertInvariant(v);

        stablecoin.safeTransfer(recipient, amount);
        emit InitialDisbursementReleased(projectId, recipient, amount);
    }

    function releaseMilestone(
        uint256 projectId,
        address treasury,
        uint256 amount
    ) external onlyRole(MILESTONE_MANAGER_ROLE) nonReentrant whenNotPaused {
        VaultAccounting storage v = _vaults[projectId];
        require(!v.projectPaused && !v.refundsEnabled, "Project vault paused");
        require(treasury != address(0), "Invalid treasury");
        require(amount > 0 && amount <= v.reservedMilestoneCapital, "Insufficient milestone reserve");

        v.reservedMilestoneCapital -= amount;
        v.disbursedMilestoneCapital += amount;
        _assertInvariant(v);

        stablecoin.safeTransfer(treasury, amount);
        emit MilestoneFundsReleased(projectId, treasury, amount);
    }

    function setProjectPaused(
        uint256 projectId,
        bool paused,
        string calldata reason
    ) external {
        require(
            hasRole(GOVERNANCE_ROLE, msg.sender) || hasRole(GUARDIAN_ROLE, msg.sender),
            "Unauthorized pause caller"
        );
        VaultAccounting storage v = _vaults[projectId];
        v.projectPaused = paused;
        emit ProjectVaultPaused(projectId, paused, reason);
    }

    function enableRefunds(uint256 projectId) external onlyRole(GOVERNANCE_ROLE) {
        VaultAccounting storage v = _vaults[projectId];
        require(!v.refundsEnabled, "Refunds already enabled");

        uint256 lockBalance = v.availableVaultBalance + v.reservedMilestoneCapital;
        v.projectPaused = true;
        v.refundsEnabled = true;
        v.refundableSnapshotTotal = lockBalance;
        v.availableVaultBalance = 0;
        v.reservedMilestoneCapital = 0;
        v.refundedCapital += lockBalance;
        _assertInvariant(v);

        emit RefundsEnabled(projectId, lockBalance);
    }

    function claimRefund(uint256 projectId) external nonReentrant {
        VaultAccounting storage v = _vaults[projectId];
        require(v.refundsEnabled, "Refunds not enabled");
        require(!refundClaimed[projectId][msg.sender], "Refund already claimed");

        uint256 userDeposit = investorDeposits[projectId][msg.sender];
        require(userDeposit > 0 && v.depositedCapital > 0, "No refundable deposit");

        uint256 refundAmount = (v.refundableSnapshotTotal * userDeposit) / v.depositedCapital;
        require(refundAmount > 0, "Zero refund due");

        refundClaimed[projectId][msg.sender] = true;
        stablecoin.safeTransfer(msg.sender, refundAmount);
        emit RefundClaimed(projectId, msg.sender, refundAmount);
    }

    function pauseGlobal() external onlyRole(GUARDIAN_ROLE) {
        _pause();
    }

    function unpauseGlobal() external onlyRole(GUARDIAN_ROLE) {
        _unpause();
    }

    function getVault(uint256 projectId) external view returns (VaultAccounting memory) {
        return _vaults[projectId];
    }

    function _assertInvariant(VaultAccounting storage v) internal view {
        uint256 sum = v.availableVaultBalance +
            v.reservedMilestoneCapital +
            v.disbursedInitialFinancing +
            v.disbursedMilestoneCapital +
            v.refundedCapital;
        require(sum == v.depositedCapital, "Vault conservation invariant violated");
    }
}
