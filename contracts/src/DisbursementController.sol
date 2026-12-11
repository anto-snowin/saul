// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./ProjectRegistry.sol";
import "./InvestmentVault.sol";
import "./ConditionalLoan.sol";

/**
 * @title DisbursementController
 * @notice Enforces category spending caps, approved recipient whitelists,
 *         budget authorization workflows, and duplicate-payment idempotency.
 */
contract DisbursementController is AccessControl, ReentrancyGuard {
    bytes32 public constant EVALUATOR_ROLE = keccak256("EVALUATOR_ROLE");

    struct BudgetCategory {
        string name;
        uint256 allocatedAmount;
        uint256 spentAmount;
        bool approved;
    }

    struct ApprovedRecipient {
        bool active;
        uint256 maxAllocation;
        uint256 spentAmount;
    }

    ProjectRegistry public immutable registry;
    InvestmentVault public immutable vault;
    ConditionalLoan public immutable loan;

    mapping(uint256 => mapping(bytes32 => BudgetCategory)) private _budgets;
    mapping(uint256 => mapping(bytes32 => mapping(address => ApprovedRecipient))) private _recipients;
    mapping(uint256 => mapping(bytes32 => bool)) public usedIdempotencyKeys;

    event BudgetConfigured(uint256 indexed projectId, bytes32 indexed categoryKey, uint256 cap);
    event BudgetApproved(uint256 indexed projectId, bytes32 indexed categoryKey, address indexed evaluator);
    event RecipientWhitelisted(
        uint256 indexed projectId,
        bytes32 indexed categoryKey,
        address indexed recipient,
        uint256 maxAllocation
    );
    event ControlledDisbursementExecuted(
        uint256 indexed projectId,
        bytes32 indexed categoryKey,
        address indexed recipient,
        uint256 amount,
        bytes32 idempotencyKey
    );

    constructor(
        address admin,
        address registryAddress,
        address vaultAddress,
        address loanAddress
    ) {
        require(admin != address(0), "Invalid admin");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        registry = ProjectRegistry(registryAddress);
        vault = InvestmentVault(vaultAddress);
        loan = ConditionalLoan(loanAddress);
    }

    function configureBudgetCategory(
        uint256 projectId,
        string calldata categoryName,
        uint256 allocatedAmount
    ) external {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender == p.founder, "Only founder can propose budget");
        bytes32 key = keccak256(bytes(categoryName));
        BudgetCategory storage b = _budgets[projectId][key];
        require(allocatedAmount >= b.spentAmount, "Below already spent");

        b.name = categoryName;
        b.allocatedAmount = allocatedAmount;
        b.approved = false; // Revisions require fresh evaluator authorization
        emit BudgetConfigured(projectId, key, allocatedAmount);
    }

    function approveBudgetCategory(
        uint256 projectId,
        string calldata categoryName
    ) external onlyRole(EVALUATOR_ROLE) {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender != p.founder, "Founder cannot self-approve");
        bytes32 key = keccak256(bytes(categoryName));
        BudgetCategory storage b = _budgets[projectId][key];
        require(b.allocatedAmount > 0, "Category not configured");
        b.approved = true;
        emit BudgetApproved(projectId, key, msg.sender);
    }

    function setApprovedRecipient(
        uint256 projectId,
        string calldata categoryName,
        address recipient,
        uint256 maxAllocation,
        bool active
    ) external {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender == p.founder, "Only founder");
        require(recipient != address(0), "Invalid recipient");
        require(maxAllocation > 0, "Invalid allocation");

        bytes32 key = keccak256(bytes(categoryName));
        _recipients[projectId][key][recipient] = ApprovedRecipient({
            active: active,
            maxAllocation: maxAllocation,
            spentAmount: _recipients[projectId][key][recipient].spentAmount
        });

        emit RecipientWhitelisted(projectId, key, recipient, maxAllocation);
    }

    function executeDisbursement(
        uint256 projectId,
        string calldata categoryName,
        address recipient,
        uint256 amount,
        bytes32 idempotencyKey
    ) external nonReentrant {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender == p.founder, "Only founder");
        require(amount > 0, "Amount must be positive");
        require(!usedIdempotencyKeys[projectId][idempotencyKey], "Duplicate disbursement");

        bytes32 key = keccak256(bytes(categoryName));
        BudgetCategory storage b = _budgets[projectId][key];
        require(b.approved, "Budget category not authorized");
        require(b.spentAmount + amount <= b.allocatedAmount, "Exceeds category cap");

        ApprovedRecipient storage r = _recipients[projectId][key][recipient];
        require(r.active, "Recipient not whitelisted");
        require(r.spentAmount + amount <= r.maxAllocation, "Exceeds recipient cap");

        usedIdempotencyKeys[projectId][idempotencyKey] = true;
        b.spentAmount += amount;
        r.spentAmount += amount;

        loan.recordDisbursement(projectId, amount);
        vault.releaseDisbursement(projectId, recipient, amount);

        emit ControlledDisbursementExecuted(projectId, key, recipient, amount, idempotencyKey);
    }

    function getBudgetCategory(
        uint256 projectId,
        string calldata categoryName
    ) external view returns (BudgetCategory memory) {
        return _budgets[projectId][keccak256(bytes(categoryName))];
    }
}
