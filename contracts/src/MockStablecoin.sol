// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title MockStablecoin (sINR)
 * @notice Simulated ERC-20 stablecoin for Base Sepolia SAUL protocol demonstrations.
 *         NOT a live monetary instrument. 1 sINR = ₹1 prototype unit.
 */
contract MockStablecoin is ERC20, AccessControl {
    bytes32 public constant FAUCET_ROLE = keccak256("FAUCET_ROLE");

    uint256 public constant MAX_FAUCET_MINT = 2_000_000 * 1e18;

    event DemoTokensMinted(address indexed recipient, uint256 amount);

    constructor(address admin) ERC20("SAUL Mock Stablecoin", "sINR") {
        require(admin != address(0), "Invalid admin");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(FAUCET_ROLE, admin);
    }

    function mintDemoTokens(address to, uint256 amount) external {
        require(to != address(0), "Invalid recipient");
        require(amount > 0 && amount <= MAX_FAUCET_MINT, "Amount exceeds faucet cap");
        _mint(to, amount);
        emit DemoTokensMinted(to, amount);
    }
}
