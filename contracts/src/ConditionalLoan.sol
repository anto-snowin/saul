// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./ProjectRegistry.sol";

/**
 * @title ConditionalLoan
 * @notice Records conditional initial financing obligations and hybrid settlement modes:
 *         Debt Forgiveness, Simulated Equity Entitlement Conversion, Revenue Sharing, and Recovery.
 */
contract ConditionalLoan is AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant EVALUATOR_ROLE = keccak256("EVALUATOR_ROLE");
    bytes32 public constant CONTROLLER_ROLE = keccak256("CONTROLLER_ROLE");
    bytes32 public constant GOVERNANCE_ROLE = keccak256("GOVERNANCE_ROLE");

    enum LoanStatus {
        Requested,
        Approved,
        Active,
        Paused,
        Forgiven,
        ConvertedToEquity,
        RepayingRevenue,
        Settled,
        RecoveryInitiated
    }

    struct LoanAccount {
        uint256 authorizedPrincipal;
        uint256 disbursedPrincipal;
        uint256 outstandingPrincipal;
        uint256 repaidPrincipal;
        uint256 forgivenPrincipal;
        uint256 convertedEquityPrincipal;
        uint256 recoveredPrincipal;
        uint16 revenueShareBps;
        uint256 repaymentCap;
        uint256 simulatedValuation;
        bool evaluatorApproved;
        bool investorQuorumApproved;
        LoanStatus status;
    }

    IERC20 public immutable stablecoin;
    ProjectRegistry public immutable registry;
    mapping(uint256 => LoanAccount) private _loans;

    event LoanRequested(uint256 indexed projectId, uint256 authorizedPrincipal);
    event LoanAuthorized(uint256 indexed projectId, bool evaluatorApproved, bool investorApproved);
    event LoanDisbursed(uint256 indexed projectId, uint256 amount, uint256 totalDisbursed);
    event LoanForgiven(uint256 indexed projectId, uint256 forgivenAmount);
    event EquityConversionRecorded(uint256 indexed projectId, uint256 convertedPrincipal, uint256 valuation);
    event RevenueRepaymentRecorded(uint256 indexed projectId, uint256 remittedAmount, uint256 remainingOutstanding);
    event RecoveryInitiated(uint256 indexed projectId, uint256 recoveryClaimAmount);

    constructor(address admin, address stablecoinAddress, address registryAddress) {
        require(admin != address(0), "Invalid admin");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        stablecoin = IERC20(stablecoinAddress);
        registry = ProjectRegistry(registryAddress);
    }

    function requestLoan(
        uint256 projectId,
        uint16 revenueShareBps,
        uint256 repaymentCap,
        uint256 simulatedValuation
    ) external {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender == p.founder, "Only founder can request");
        LoanAccount storage l = _loans[projectId];
        require(l.authorizedPrincipal == 0, "Loan already created");

        l.authorizedPrincipal = p.initialFinancingAllocation;
        l.revenueShareBps = revenueShareBps;
        l.repaymentCap = repaymentCap;
        l.simulatedValuation = simulatedValuation;
        l.status = LoanStatus.Requested;

        emit LoanRequested(projectId, p.initialFinancingAllocation);
    }

    function approveByEvaluator(uint256 projectId) external onlyRole(EVALUATOR_ROLE) {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender != p.founder, "Founder cannot self-approve");
        LoanAccount storage l = _loans[projectId];
        require(l.authorizedPrincipal > 0, "Loan not requested");
        l.evaluatorApproved = true;
        if (l.investorQuorumApproved) {
            l.status = LoanStatus.Approved;
        }
        emit LoanAuthorized(projectId, l.evaluatorApproved, l.investorQuorumApproved);
    }

    function approveByGovernance(uint256 projectId) external onlyRole(GOVERNANCE_ROLE) {
        LoanAccount storage l = _loans[projectId];
        require(l.authorizedPrincipal > 0, "Loan not requested");
        l.investorQuorumApproved = true;
        if (l.evaluatorApproved) {
            l.status = LoanStatus.Approved;
        }
        emit LoanAuthorized(projectId, l.evaluatorApproved, l.investorQuorumApproved);
    }

    function recordDisbursement(uint256 projectId, uint256 amount) external onlyRole(CONTROLLER_ROLE) {
        LoanAccount storage l = _loans[projectId];
        require(
            l.status == LoanStatus.Approved || l.status == LoanStatus.Active,
            "Loan not approved/active"
        );
        require(l.evaluatorApproved && l.investorQuorumApproved, "Missing dual approval");
        require(l.disbursedPrincipal + amount <= l.authorizedPrincipal, "Exceeds loan cap");

        l.status = LoanStatus.Active;
        l.disbursedPrincipal += amount;
        l.outstandingPrincipal += amount;
        _assertLoanInvariant(l);
        emit LoanDisbursed(projectId, amount, l.disbursedPrincipal);
    }

    function forgiveLoan(uint256 projectId) external onlyRole(GOVERNANCE_ROLE) {
        LoanAccount storage l = _loans[projectId];
        uint256 amt = l.outstandingPrincipal;
        l.forgivenPrincipal += amt;
        l.outstandingPrincipal = 0;
        l.status = LoanStatus.Forgiven;
        _assertLoanInvariant(l);
        emit LoanForgiven(projectId, amt);
    }

    function recordEquityConversion(uint256 projectId) external onlyRole(GOVERNANCE_ROLE) {
        LoanAccount storage l = _loans[projectId];
        uint256 amt = l.outstandingPrincipal;
        l.convertedEquityPrincipal += amt;
        l.outstandingPrincipal = 0;
        l.status = LoanStatus.ConvertedToEquity;
        _assertLoanInvariant(l);
        emit EquityConversionRecorded(projectId, amt, l.simulatedValuation);
    }

    function recordRevenueRepayment(
        uint256 projectId,
        uint256 remittedAmount
    ) external nonReentrant {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender == p.founder || msg.sender == p.treasury, "Only founder/treasury");
        LoanAccount storage l = _loans[projectId];
        require(l.outstandingPrincipal > 0 && remittedAmount > 0, "Nothing outstanding");

        uint256 principalPay = remittedAmount < l.outstandingPrincipal
            ? remittedAmount
            : l.outstandingPrincipal;
        stablecoin.safeTransferFrom(msg.sender, address(this), principalPay);

        l.repaidPrincipal += principalPay;
        l.outstandingPrincipal -= principalPay;
        l.status = l.outstandingPrincipal == 0 ? LoanStatus.Settled : LoanStatus.RepayingRevenue;
        _assertLoanInvariant(l);
        emit RevenueRepaymentRecorded(projectId, principalPay, l.outstandingPrincipal);
    }

    function initiateRecovery(
        uint256 projectId,
        uint256 recoveredAmount
    ) external onlyRole(GOVERNANCE_ROLE) {
        LoanAccount storage l = _loans[projectId];
        uint256 applied = recoveredAmount < l.outstandingPrincipal
            ? recoveredAmount
            : l.outstandingPrincipal;
        l.recoveredPrincipal += applied;
        l.outstandingPrincipal -= applied;
        l.status = LoanStatus.RecoveryInitiated;
        _assertLoanInvariant(l);
        emit RecoveryInitiated(projectId, applied);
    }

    function getLoan(uint256 projectId) external view returns (LoanAccount memory) {
        return _loans[projectId];
    }

    function _assertLoanInvariant(LoanAccount storage l) internal view {
        require(l.disbursedPrincipal <= l.authorizedPrincipal, "Exceeds authorized principal");
        uint256 sum = l.outstandingPrincipal +
            l.repaidPrincipal +
            l.forgivenPrincipal +
            l.convertedEquityPrincipal +
            l.recoveredPrincipal;
        require(sum == l.disbursedPrincipal, "Loan conservation invariant violated");
    }
}
