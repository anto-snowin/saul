// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "./ProjectRegistry.sol";
import "./InvestmentVault.sol";
import "./ConditionalLoan.sol";

/**
 * @title GovernanceDispute
 * @notice Handles investor loan approvals, dispute escalation, independent failure vs.
 *         misuse investigation outcomes, hybrid settlement, and 2-of-N multisig pauses.
 */
contract GovernanceDispute is AccessControl {
    bytes32 public constant EVALUATOR_ROLE = keccak256("EVALUATOR_ROLE");
    bytes32 public constant MULTISIG_SIGNER_ROLE = keccak256("MULTISIG_SIGNER_ROLE");

    enum DisputeOutcome {
        Pending,
        Cleared,
        GenuineFailure,
        DeliberateMisuse
    }

    struct Dispute {
        uint256 id;
        uint256 projectId;
        address raisedBy;
        string title;
        string founderResponse;
        DisputeOutcome outcome;
        uint256 recoveryAmount;
    }

    struct PauseProposal {
        uint256 projectId;
        bool pauseState;
        string reason;
        uint256 confirmations;
        bool executed;
    }

    ProjectRegistry public immutable registry;
    InvestmentVault public immutable vault;
    ConditionalLoan public immutable loan;

    uint256 public nextDisputeId = 1;
    uint256 public nextPauseProposalId = 1;
    uint256 public constant MULTISIG_THRESHOLD = 2;

    mapping(uint256 => Dispute) public disputes;
    mapping(uint256 => PauseProposal) public pauseProposals;
    mapping(uint256 => mapping(address => bool)) public pauseConfirmedBy;
    mapping(uint256 => mapping(address => bool)) public loanApprovalVoted;
    mapping(uint256 => uint256) public loanApprovalWeight;

    event LoanApprovalVoteCast(uint256 indexed projectId, address indexed investor, uint256 weight);
    event DisputeOpened(uint256 indexed disputeId, uint256 indexed projectId, address indexed raisedBy);
    event FounderDisputeResponse(uint256 indexed disputeId, string response);
    event InvestigationResolved(
        uint256 indexed disputeId,
        uint256 indexed projectId,
        DisputeOutcome outcome,
        uint256 recoveryAmount
    );
    event MultisigPauseProposed(uint256 indexed proposalId, uint256 indexed projectId, bool pauseState);
    event MultisigPauseExecuted(uint256 indexed proposalId, uint256 indexed projectId, bool pauseState);

    constructor(
        address admin,
        address registryAddress,
        address vaultAddress,
        address loanAddress
    ) {
        require(admin != address(0), "Invalid admin");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MULTISIG_SIGNER_ROLE, admin);
        registry = ProjectRegistry(registryAddress);
        vault = InvestmentVault(vaultAddress);
        loan = ConditionalLoan(loanAddress);
    }

    function voteApproveInitialLoan(uint256 projectId) external {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(!loanApprovalVoted[projectId][msg.sender], "Already voted");
        uint256 weight = vault.investorDeposits(projectId, msg.sender);
        require(weight > 0, "Depositors only");

        loanApprovalVoted[projectId][msg.sender] = true;
        loanApprovalWeight[projectId] += weight;
        emit LoanApprovalVoteCast(projectId, msg.sender, weight);

        InvestmentVault.VaultAccounting memory v = vault.getVault(projectId);
        uint256 quorumNeeded = (v.depositedCapital * p.quorumBps) / 10_000;
        if (loanApprovalWeight[projectId] >= quorumNeeded) {
            loan.approveByGovernance(projectId);
            registry.setProjectStatus(projectId, ProjectRegistry.ProjectStatus.Active);
        }
    }

    function openDispute(
        uint256 projectId,
        string calldata title
    ) external returns (uint256 disputeId) {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(
            vault.investorDeposits(projectId, msg.sender) > 0 || msg.sender == p.founder,
            "Only project participant"
        );

        disputeId = nextDisputeId++;
        disputes[disputeId] = Dispute({
            id: disputeId,
            projectId: projectId,
            raisedBy: msg.sender,
            title: title,
            founderResponse: "",
            outcome: DisputeOutcome.Pending,
            recoveryAmount: 0
        });

        vault.setProjectPaused(projectId, true, title);
        registry.setProjectStatus(projectId, ProjectRegistry.ProjectStatus.UnderInvestigation);
        emit DisputeOpened(disputeId, projectId, msg.sender);
    }

    function submitFounderResponse(uint256 disputeId, string calldata response) external {
        Dispute storage d = disputes[disputeId];
        require(d.id != 0, "Dispute not found");
        ProjectRegistry.Project memory p = registry.getProject(d.projectId);
        require(msg.sender == p.founder, "Only founder");
        d.founderResponse = response;
        emit FounderDisputeResponse(disputeId, response);
    }

    function resolveInvestigation(
        uint256 disputeId,
        DisputeOutcome outcome,
        uint256 recoveryAmount
    ) external onlyRole(EVALUATOR_ROLE) {
        Dispute storage d = disputes[disputeId];
        require(d.id != 0 && d.outcome == DisputeOutcome.Pending, "Already resolved");
        ProjectRegistry.Project memory p = registry.getProject(d.projectId);
        require(msg.sender != p.founder, "Founder cannot investigate");
        require(outcome != DisputeOutcome.Pending, "Invalid outcome");

        d.outcome = outcome;
        d.recoveryAmount = recoveryAmount;

        if (outcome == DisputeOutcome.Cleared) {
            vault.setProjectPaused(d.projectId, false, "Investigation cleared");
            registry.setProjectStatus(d.projectId, ProjectRegistry.ProjectStatus.Active);
        } else if (outcome == DisputeOutcome.GenuineFailure) {
            loan.forgiveLoan(d.projectId);
            vault.enableRefunds(d.projectId);
            registry.setProjectStatus(d.projectId, ProjectRegistry.ProjectStatus.GenuineFailure);
        } else {
            loan.initiateRecovery(d.projectId, recoveryAmount);
            vault.enableRefunds(d.projectId);
            registry.setProjectStatus(d.projectId, ProjectRegistry.ProjectStatus.MisuseConfirmed);
        }

        emit InvestigationResolved(disputeId, d.projectId, outcome, recoveryAmount);
    }

    function settleProjectSuccess(uint256 projectId) external onlyRole(EVALUATOR_ROLE) {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender != p.founder, "Founder cannot settle");
        if (p.settlementOption == ProjectRegistry.SettlementOption.DebtForgiveness) {
            loan.forgiveLoan(projectId);
        } else if (p.settlementOption == ProjectRegistry.SettlementOption.EquityConversion) {
            loan.recordEquityConversion(projectId);
        }
        registry.setProjectStatus(projectId, ProjectRegistry.ProjectStatus.Completed);
    }

    function proposeMultisigPause(
        uint256 projectId,
        bool pauseState,
        string calldata reason
    ) external onlyRole(MULTISIG_SIGNER_ROLE) returns (uint256 proposalId) {
        proposalId = nextPauseProposalId++;
        pauseProposals[proposalId] = PauseProposal({
            projectId: projectId,
            pauseState: pauseState,
            reason: reason,
            confirmations: 1,
            executed: false
        });
        pauseConfirmedBy[proposalId][msg.sender] = true;
        emit MultisigPauseProposed(proposalId, projectId, pauseState);
    }

    function confirmMultisigPause(uint256 proposalId) external onlyRole(MULTISIG_SIGNER_ROLE) {
        PauseProposal storage prop = pauseProposals[proposalId];
        require(prop.projectId != 0 && !prop.executed, "Invalid proposal");
        require(!pauseConfirmedBy[proposalId][msg.sender], "Already confirmed");

        pauseConfirmedBy[proposalId][msg.sender] = true;
        prop.confirmations += 1;
        if (prop.confirmations >= MULTISIG_THRESHOLD) {
            prop.executed = true;
            vault.setProjectPaused(prop.projectId, prop.pauseState, prop.reason);
            emit MultisigPauseExecuted(proposalId, prop.projectId, prop.pauseState);
        }
    }
}
