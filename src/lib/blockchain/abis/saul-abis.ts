export const MOCK_STABLECOIN_ABI = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "mintDemoTokens",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
] as const;

export const INVESTMENT_VAULT_ABI = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "nonpayable",
    inputs: [
      { name: "projectId", type: "uint256" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "recordCommitment",
    stateMutability: "nonpayable",
    inputs: [
      { name: "projectId", type: "uint256" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "claimRefund",
    stateMutability: "nonpayable",
    inputs: [{ name: "projectId", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "getVault",
    stateMutability: "view",
    inputs: [{ name: "projectId", type: "uint256" }],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "committedCapital", type: "uint256" },
          { name: "depositedCapital", type: "uint256" },
          { name: "availableVaultBalance", type: "uint256" },
          { name: "reservedMilestoneCapital", type: "uint256" },
          { name: "disbursedInitialFinancing", type: "uint256" },
          { name: "disbursedMilestoneCapital", type: "uint256" },
          { name: "refundedCapital", type: "uint256" },
          { name: "projectPaused", type: "bool" },
          { name: "refundsEnabled", type: "bool" },
          { name: "refundableSnapshotTotal", type: "uint256" },
        ],
      },
    ],
  },
] as const;

export const MILESTONE_MANAGER_ABI = [
  {
    type: "function",
    name: "castVote",
    stateMutability: "nonpayable",
    inputs: [
      { name: "projectId", type: "uint256" },
      { name: "milestoneId", type: "uint256" },
      { name: "approve", type: "bool" },
    ],
    outputs: [],
  },
] as const;

export const GOVERNANCE_DISPUTE_ABI = [
  {
    type: "function",
    name: "openDispute",
    stateMutability: "nonpayable",
    inputs: [
      { name: "projectId", type: "uint256" },
      { name: "title", type: "string" },
    ],
    outputs: [{ name: "disputeId", type: "uint256" }],
  },
] as const;
