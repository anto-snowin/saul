import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const baseSepoliaRpc =
  process.env.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org";
const deployerKey = process.env.DEPLOYER_PRIVATE_KEY;
const validPrivateKey =
  deployerKey && /^0x[a-fA-F0-9]{64}$/.test(deployerKey)
    ? [deployerKey]
    : [];

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
    },
  },
  paths: {
    sources: "./src",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    baseSepolia: {
      url: baseSepoliaRpc,
      chainId: 84532,
      accounts: validPrivateKey,
    },
  },
};

export default config;
