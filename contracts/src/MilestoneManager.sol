// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./ProjectRegistry.sol";
import "./InvestmentVault.sol";

/**
 * @title MilestoneManager
 * @notice Registers project milestones, tracks off-chain evidence hashes,
 *         enforces independent evaluator review + grace periods, and conducts
 *         deposit-weighted investor quorum voting to release locked milestone tranches.
 */
contract MilestoneManager is AccessControl, ReentrancyGuard {
    bytes32 public constant EVALUATOR_ROLE = keccak256("EVALUATOR_ROLE");

    enum MilestoneStatus {
        Pending,
        Submitted,
        RevisionRequested,
        VotingOpen,
        EvaluatorRejected,
        ApprovedReleased
    }

    struct Milestone {
        uint256 id;
        string name;
        uint256 allocation;
        string evidenceCid;
        bytes32 evidenceHash;
        uint256 gracePeriodUntil;
        uint256 votingDeadline;
        uint256 approveWeight;
        uint256 rejectWeight;
        uint256 totalVotedWeight;
        MilestoneStatus status;
    }

    ProjectRegistry public immutable registry;
    InvestmentVault public immutable vault;

    mapping(uint256 => uint256) public milestoneCount;
    mapping(uint256 => mapping(uint256 => Milestone)) private _milestones;
    mapping(uint256 => mapping(uint256 => mapping(address => bool))) public hasVoted;

    event MilestoneCreated(uint256 indexed projectId, uint256 indexed milestoneId, uint256 allocation);
    event MilestoneSubmitted(
        uint256 indexed projectId,
        uint256 indexed milestoneId,
        string evidenceCid,
        bytes32 evidenceHash
    );
    event MilestoneReviewed(
        uint256 indexed projectId,
        uint256 indexed milestoneId,
        MilestoneStatus nextStatus,
        address indexed evaluator
    );
    event MilestoneVoted(
        uint256 indexed projectId,
        uint256 indexed milestoneId,
        address indexed investor,
        bool approve,
        uint256 weight
    );
    event MilestoneReleased(uint256 indexed projectId, uint256 indexed milestoneId, uint256 amount);

    constructor(address admin, address registryAddress, address vaultAddress) {
        require(admin != address(0), "Invalid admin");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        registry = ProjectRegistry(registryAddress);
        vault = InvestmentVault(vaultAddress);
    }

    function addMilestone(
        uint256 projectId,
        string calldata name,
        uint256 allocation
    ) external returns (uint256 milestoneId) {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender == p.founder, "Only founder");
        require(allocation > 0, "Allocation must be positive");

        milestoneId = ++milestoneCount[projectId];
        _milestones[projectId][milestoneId] = Milestone({
            id: milestoneId,
            name: name,
            allocation: allocation,
            evidenceCid: "",
            evidenceHash: bytes32(0),
            gracePeriodUntil: 0,
            votingDeadline: 0,
            approveWeight: 0,
            rejectWeight: 0,
            totalVotedWeight: 0,
            status: MilestoneStatus.Pending
        });

        emit MilestoneCreated(projectId, milestoneId, allocation);
    }

    function submitEvidence(
        uint256 projectId,
        uint256 milestoneId,
        string calldata evidenceCid,
        bytes32 evidenceHash
    ) external {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender == p.founder, "Only founder");
        Milestone storage m = _milestones[projectId][milestoneId];
        require(m.id != 0, "Milestone not found");
        require(m.status != MilestoneStatus.ApprovedReleased, "Already released");

        m.evidenceCid = evidenceCid;
        m.evidenceHash = evidenceHash;
        m.status = MilestoneStatus.Submitted;

        emit MilestoneSubmitted(projectId, milestoneId, evidenceCid, evidenceHash);
    }

    function reviewMilestone(
        uint256 projectId,
        uint256 milestoneId,
        uint8 decision // 0 = approve, 1 = request revision, 2 = reject with grace period
    ) external onlyRole(EVALUATOR_ROLE) {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        require(msg.sender != p.founder, "Founder cannot self-review");
        Milestone storage m = _milestones[projectId][milestoneId];
        require(m.status == MilestoneStatus.Submitted, "Not awaiting review");

        if (decision == 0) {
            m.status = MilestoneStatus.VotingOpen;
            m.votingDeadline = block.timestamp + 14 days;
        } else if (decision == 1) {
            m.status = MilestoneStatus.RevisionRequested;
            m.gracePeriodUntil = block.timestamp + 14 days;
        } else {
            m.status = MilestoneStatus.EvaluatorRejected;
            m.gracePeriodUntil = block.timestamp + 14 days;
        }

        emit MilestoneReviewed(projectId, milestoneId, m.status, msg.sender);
    }

    function castVote(
        uint256 projectId,
        uint256 milestoneId,
        bool approve
    ) external nonReentrant {
        ProjectRegistry.Project memory p = registry.getProject(projectId);
        Milestone storage m = _milestones[projectId][milestoneId];
        require(m.status == MilestoneStatus.VotingOpen, "Voting not open");
        require(block.timestamp <= m.votingDeadline, "Voting deadline passed");
        require(!hasVoted[projectId][milestoneId][msg.sender], "Already voted");

        uint256 weight = vault.investorDeposits(projectId, msg.sender);
        require(weight > 0, "Depositors only");

        hasVoted[projectId][milestoneId][msg.sender] = true;
        m.totalVotedWeight += weight;
        if (approve) {
            m.approveWeight += weight;
        } else {
            m.rejectWeight += weight;
        }

        emit MilestoneVoted(projectId, milestoneId, msg.sender, approve, weight);

        // Evaluate quorum & approval thresholds automatically
        InvestmentVault.VaultAccounting memory v = vault.getVault(projectId);
        uint256 quorumNeeded = (v.depositedCapital * p.quorumBps) / 10_000;
        uint256 totalDecisive = m.approveWeight + m.rejectWeight;
        if (
            m.totalVotedWeight >= quorumNeeded &&
            totalDecisive > 0 &&
            (m.approveWeight * 10_000) / totalDecisive >= p.approvalThresholdBps
        ) {
            m.status = MilestoneStatus.ApprovedReleased;
            vault.releaseMilestone(projectId, p.treasury, m.allocation);
            emit MilestoneReleased(projectId, milestoneId, m.allocation);
        }
    }

    function getMilestone(uint256 projectId, uint256 milestoneId) external view returns (Milestone memory) {
        return _milestones[projectId][milestoneId];
    }
}
