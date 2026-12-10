import { createConfig, createStorage, http, noopStorage } from "wagmi";
import { baseSepolia, hardhat } from "wagmi/chains";
import { injected } from "wagmi/connectors";

export const SAUL_CHAIN = baseSepolia;

export const CONTRACT_ADDRESSES = {
  mockStablecoin:
    process.env.NEXT_PUBLIC_MOCK_STABLECOIN_ADDRESS ||
    "0x0000000000000000000000000000000000000000",
  projectRegistry:
    process.env.NEXT_PUBLIC_PROJECT_REGISTRY_ADDRESS ||
    "0x0000000000000000000000000000000000000000",
  vaultFactory:
    process.env.NEXT_PUBLIC_INVESTMENT_VAULT_FACTORY_ADDRESS ||
    "0x0000000000000000000000000000000000000000",
  conditionalLoan:
    process.env.NEXT_PUBLIC_CONDITIONAL_LOAN_ADDRESS ||
    "0x0000000000000000000000000000000000000000",
  disbursementController:
    process.env.NEXT_PUBLIC_DISBURSEMENT_CONTROLLER_ADDRESS ||
    "0x0000000000000000000000000000000000000000",
  milestoneManager:
    process.env.NEXT_PUBLIC_MILESTONE_MANAGER_ADDRESS ||
    "0x0000000000000000000000000000000000000000",
  governanceDispute:
    process.env.NEXT_PUBLIC_GOVERNANCE_DISPUTE_ADDRESS ||
    "0x0000000000000000000000000000000000000000",
};

export function hasLiveContractDeployment(): boolean {
  return (
    !CONTRACT_ADDRESSES.projectRegistry.startsWith("0x000000000000") &&
    !CONTRACT_ADDRESSES.projectRegistry.includes("replace_with")
  );
}

const rpcUrl =
  process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org";

export const wagmiConfig = createConfig({
  chains: [baseSepolia, hardhat],
  connectors: [injected()],
  storage: createStorage({
    storage: typeof window !== "undefined" ? window.localStorage : noopStorage,
  }),
  ssr: true,
  transports: {
    [baseSepolia.id]: http(rpcUrl),
    [hardhat.id]: http("http://127.0.0.1:8545"),
  },
});
