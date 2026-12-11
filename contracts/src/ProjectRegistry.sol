// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title ProjectRegistry
 * @notice Stores startup project registrations, verification state, and financial configuration.
 */
contract ProjectRegistry is AccessControl {
    bytes32 public constant EVALUATOR_ROLE = keccak256("EVALUATOR_ROLE");
    bytes32 public constant MODULE_ROLE = keccak256("MODULE_ROLE");

    enum ProjectStatus {
        Funding,
        Active,
        AwaitingVerification,
        MilestoneCompleted,
        UnderInvestigation,
        Completed,
        GenuineFailure,
        MisuseConfirmed
    }

    enum SettlementOption {
        DebtForgiveness,
        EquityConversion,
        RevenueSharing
    }

    struct Project {
        uint256 id;
        address founder;
        address treasury;
        address assignedEvaluator;
        uint256 fundingTarget;
        uint256 initialFinancingAllocation;
        uint256 milestonePoolAllocation;
        uint16 quorumBps;
        uint16 approvalThresholdBps;
        SettlementOption settlementOption;
        ProjectStatus status;
        bool founderVerified;
        string metadataCid;
    }

    uint256 public nextProjectId = 1;
    mapping(uint256 => Project) private _projects;

    event ProjectRegistered(
        uint256 indexed projectId,
        address indexed founder,
        uint256 fundingTarget,
        uint256 initialFinancingAllocation,
        SettlementOption settlementOption
    );
    event ProjectVerified(uint256 indexed projectId, address indexed evaluator, bool verified);
    event ProjectStatusUpdated(uint256 indexed projectId, ProjectStatus status);

    constructor(address admin) {
        require(admin != address(0), "Invalid admin");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    function registerProject(
        address treasury,
        address assignedEvaluator,
        uint256 fundingTarget,
        uint256 initialFinancingAllocation,
        uint256 milestonePoolAllocation,
        uint16 quorumBps,
        uint16 approvalThresholdBps,
        SettlementOption settlementOption,
        string calldata metadataCid
    ) external returns (uint256 projectId) {
        require(treasury != address(0), "Invalid treasury");
        require(assignedEvaluator != address(0), "Invalid evaluator");
        require(fundingTarget > 0, "Target must be positive");
        require(
            fundingTarget == initialFinancingAllocation + milestonePoolAllocation,
            "Target partition mismatch"
        );
        require(quorumBps > 0 && quorumBps <= 10_000, "Invalid quorum bps");
        require(approvalThresholdBps > 0 && approvalThresholdBps <= 10_000, "Invalid approval bps");

        projectId = nextProjectId++;
        _projects[projectId] = Project({
            id: projectId,
            founder: msg.sender,
            treasury: treasury,
            assignedEvaluator: assignedEvaluator,
            fundingTarget: fundingTarget,
            initialFinancingAllocation: initialFinancingAllocation,
            milestonePoolAllocation: milestonePoolAllocation,
            quorumBps: quorumBps,
            approvalThresholdBps: approvalThresholdBps,
            settlementOption: settlementOption,
            status: ProjectStatus.Funding,
            founderVerified: false,
            metadataCid: metadataCid
        });

        emit ProjectRegistered(
            projectId,
            msg.sender,
            fundingTarget,
            initialFinancingAllocation,
            settlementOption
        );
    }

    function verifyProject(uint256 projectId, bool verified) external onlyRole(EVALUATOR_ROLE) {
        Project storage p = _projects[projectId];
        require(p.id != 0, "Project not found");
        require(msg.sender != p.founder, "Founder cannot self-verify");
        p.founderVerified = verified;
        emit ProjectVerified(projectId, msg.sender, verified);
    }

    function setProjectStatus(uint256 projectId, ProjectStatus status) external onlyRole(MODULE_ROLE) {
        Project storage p = _projects[projectId];
        require(p.id != 0, "Project not found");
        p.status = status;
        emit ProjectStatusUpdated(projectId, status);
    }

    function getProject(uint256 projectId) external view returns (Project memory) {
        require(_projects[projectId].id != 0, "Project not found");
        return _projects[projectId];
    }
}
