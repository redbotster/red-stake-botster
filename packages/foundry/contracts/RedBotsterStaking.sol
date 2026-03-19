// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title RedBotsterStaking — Conviction staking for RED token
/// @notice Stake RED, earn BOTSTER conviction points over time (amount * seconds staked).
///         O(1) conviction math — no loops for reads.
///         Unstaking returns your RED; earned BOTSTER is preserved forever.
contract RedBotsterStaking is ReentrancyGuard {
    IERC20 public immutable RED;
    uint256 public constant MIN_STAKE = 1000e18; // 1 000 RED minimum

    struct Stake {
        uint256 amount;
        uint256 stakedAt;
    }

    struct UserState {
        uint256 botsterAccrued;     // materialized conviction (wei·seconds)
        uint256 totalStaked;        // sum of active stake amounts
        uint256 weightedStakeSum;   // Σ(amount_i * stakedAt_i) for active stakes
        Stake[] stakes;
    }

    mapping(address => UserState) internal _users;

    uint256 public totalStakedGlobal;
    uint256 public stakerCount;

    event Staked(address indexed user, uint256 amount, uint256 stakeIndex);
    event Unstaked(address indexed user, uint256 amount, uint256 stakeIndex, uint256 botsterAtUnstake);

    constructor(address redToken) {
        RED = IERC20(redToken);
    }

    // ───────── Write ─────────

    function stake(uint256 amount) external nonReentrant {
        require(amount >= MIN_STAKE, "Below min stake");
        require(RED.transferFrom(msg.sender, address(this), amount), "Transfer failed");

        UserState storage u = _users[msg.sender];
        if (u.stakes.length == 0 || _activeStakeCount(u) == 0) {
            stakerCount++;
        }

        u.stakes.push(Stake(amount, block.timestamp));
        u.totalStaked += amount;
        u.weightedStakeSum += amount * block.timestamp;
        totalStakedGlobal += amount;

        emit Staked(msg.sender, amount, u.stakes.length - 1);
    }

    function unstake(uint256 stakeIndex) external nonReentrant {
        UserState storage u = _users[msg.sender];
        require(stakeIndex < u.stakes.length, "Bad index");
        Stake storage s = u.stakes[stakeIndex];
        require(s.amount > 0, "Already unstaked");

        uint256 amt = s.amount;
        uint256 earned = amt * (block.timestamp - s.stakedAt);

        // Materialize this stake's conviction
        u.botsterAccrued += earned;
        u.totalStaked -= amt;
        u.weightedStakeSum -= amt * s.stakedAt;
        s.amount = 0; // mark unstaked (preserves stakedAt for history)

        totalStakedGlobal -= amt;

        if (_activeStakeCount(u) == 0) {
            stakerCount--;
        }

        require(RED.transfer(msg.sender, amt), "Transfer failed");

        emit Unstaked(msg.sender, amt, stakeIndex, u.botsterAccrued + _pendingBotster(u));
    }

    // ───────── Read ─────────

    /// @notice Current BOTSTER conviction for a wallet (O(1))
    function getBotster(address wallet) external view returns (uint256) {
        UserState storage u = _users[wallet];
        return u.botsterAccrued + _pendingBotster(u);
    }

    /// @notice All stakes (active + historical) for a wallet
    function getStakes(address wallet) external view returns (Stake[] memory) {
        return _users[wallet].stakes;
    }

    /// @notice Total RED currently staked by a wallet
    function getUserTotalStaked(address wallet) external view returns (uint256) {
        return _users[wallet].totalStaked;
    }

    // ───────── Internal ─────────

    function _pendingBotster(UserState storage u) internal view returns (uint256) {
        if (u.totalStaked == 0) return 0;
        return u.totalStaked * block.timestamp - u.weightedStakeSum;
    }

    function _activeStakeCount(UserState storage u) internal view returns (uint256 count) {
        for (uint256 i = 0; i < u.stakes.length; i++) {
            if (u.stakes[i].amount > 0) count++;
        }
    }
}
