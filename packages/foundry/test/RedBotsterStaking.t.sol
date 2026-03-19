// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../contracts/RedBotsterStaking.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @dev Minimal ERC-20 for testing
contract MockRED is ERC20 {
    constructor() ERC20("RED", "RED") {
        _mint(msg.sender, 100_000_000e18);
    }
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract RedBotsterStakingTest is Test {
    RedBotsterStaking staking;
    MockRED red;

    address alice = makeAddr("alice");
    address bob   = makeAddr("bob");

    function setUp() public {
        red = new MockRED();
        staking = new RedBotsterStaking(address(red));

        // Fund users
        red.transfer(alice, 1_000_000e18);
        red.transfer(bob, 1_000_000e18);

        // Approve staking contract
        vm.prank(alice);
        red.approve(address(staking), type(uint256).max);
        vm.prank(bob);
        red.approve(address(staking), type(uint256).max);
    }

    // ─── Staking ───

    function test_stake_basic() public {
        vm.prank(alice);
        staking.stake(10_000e18);

        assertEq(staking.getUserTotalStaked(alice), 10_000e18);
        assertEq(staking.totalStakedGlobal(), 10_000e18);
        assertEq(staking.stakerCount(), 1);
        assertEq(red.balanceOf(address(staking)), 10_000e18);
    }

    function test_stake_below_min_reverts() public {
        vm.prank(alice);
        vm.expectRevert("Below min stake");
        staking.stake(999e18);
    }

    function test_stake_multiple() public {
        vm.startPrank(alice);
        staking.stake(5_000e18);
        staking.stake(10_000e18);
        vm.stopPrank();

        assertEq(staking.getUserTotalStaked(alice), 15_000e18);
        assertEq(staking.stakerCount(), 1);

        RedBotsterStaking.Stake[] memory stakes = staking.getStakes(alice);
        assertEq(stakes.length, 2);
        assertEq(stakes[0].amount, 5_000e18);
        assertEq(stakes[1].amount, 10_000e18);
    }

    function test_multiple_stakers() public {
        vm.prank(alice);
        staking.stake(5_000e18);
        vm.prank(bob);
        staking.stake(5_000e18);

        assertEq(staking.stakerCount(), 2);
        assertEq(staking.totalStakedGlobal(), 10_000e18);
    }

    // ─── Conviction (BOTSTER) math ───

    function test_botster_accrual() public {
        vm.prank(alice);
        staking.stake(10_000e18);

        // Warp 1 hour
        vm.warp(block.timestamp + 3600);

        uint256 expected = 10_000e18 * 3600;
        assertEq(staking.getBotster(alice), expected);
    }

    function test_botster_zero_before_staking() public view {
        assertEq(staking.getBotster(alice), 0);
    }

    function test_botster_multiple_stakes_different_times() public {
        uint256 t0 = block.timestamp;

        vm.prank(alice);
        staking.stake(10_000e18);

        vm.warp(t0 + 3600); // +1h

        vm.prank(alice);
        staking.stake(5_000e18);

        vm.warp(t0 + 7200); // +2h

        // stake1: 10_000e18 * 7200 seconds
        // stake2:  5_000e18 * 3600 seconds
        uint256 expected = 10_000e18 * 7200 + 5_000e18 * 3600;
        assertEq(staking.getBotster(alice), expected);
    }

    // ─── Unstaking ───

    function test_unstake_returns_red() public {
        uint256 balBefore = red.balanceOf(alice);

        vm.prank(alice);
        staking.stake(10_000e18);

        vm.warp(block.timestamp + 3600);

        vm.prank(alice);
        staking.unstake(0);

        assertEq(red.balanceOf(alice), balBefore);
        assertEq(staking.getUserTotalStaked(alice), 0);
        assertEq(staking.totalStakedGlobal(), 0);
        assertEq(staking.stakerCount(), 0);
    }

    function test_unstake_preserves_conviction() public {
        uint256 t0 = block.timestamp;

        vm.prank(alice);
        staking.stake(10_000e18);

        vm.warp(t0 + 3600);

        vm.prank(alice);
        staking.unstake(0);

        // Conviction earned = 10_000e18 * 3600
        uint256 expected = 10_000e18 * 3600;
        assertEq(staking.getBotster(alice), expected);

        // Time passes but no active stake — conviction stays the same
        vm.warp(t0 + 86400);
        assertEq(staking.getBotster(alice), expected);
    }

    function test_unstake_partial() public {
        uint256 t0 = block.timestamp;

        vm.startPrank(alice);
        staking.stake(10_000e18);

        vm.warp(t0 + 3600);
        staking.stake(5_000e18);

        vm.warp(t0 + 7200);
        // Unstake only the first stake
        staking.unstake(0);
        vm.stopPrank();

        // Earned from stake0: 10_000e18 * 7200 (materialized)
        // Pending from stake1: 5_000e18 * 3600
        uint256 expected = 10_000e18 * 7200 + 5_000e18 * 3600;
        assertEq(staking.getBotster(alice), expected);

        // Remaining staked
        assertEq(staking.getUserTotalStaked(alice), 5_000e18);
        assertEq(staking.stakerCount(), 1);
    }

    function test_unstake_already_unstaked_reverts() public {
        vm.prank(alice);
        staking.stake(10_000e18);

        vm.prank(alice);
        staking.unstake(0);

        vm.prank(alice);
        vm.expectRevert("Already unstaked");
        staking.unstake(0);
    }

    function test_unstake_bad_index_reverts() public {
        vm.prank(alice);
        vm.expectRevert("Bad index");
        staking.unstake(0);
    }

    // ─── Edge cases ───

    function test_stake_exact_minimum() public {
        vm.prank(alice);
        staking.stake(1000e18);
        assertEq(staking.getUserTotalStaked(alice), 1000e18);
    }

    function test_staker_count_decrements_on_full_unstake() public {
        vm.startPrank(alice);
        staking.stake(5_000e18);
        staking.stake(5_000e18);
        vm.stopPrank();

        assertEq(staking.stakerCount(), 1);

        vm.prank(alice);
        staking.unstake(0);
        // Still has stake[1] active
        assertEq(staking.stakerCount(), 1);

        vm.prank(alice);
        staking.unstake(1);
        assertEq(staking.stakerCount(), 0);
    }

    function test_restake_after_full_unstake() public {
        vm.prank(alice);
        staking.stake(5_000e18);

        vm.warp(block.timestamp + 3600);

        vm.prank(alice);
        staking.unstake(0);

        uint256 earned = staking.getBotster(alice);
        assertTrue(earned > 0);

        // Re-stake — staker count should increment again
        vm.prank(alice);
        staking.stake(5_000e18);
        assertEq(staking.stakerCount(), 1);

        // Conviction should still include the old earned amount
        assertEq(staking.getBotster(alice), earned);
    }

    // ─── Events ───

    event Staked(address indexed user, uint256 amount, uint256 stakeIndex);
    event Unstaked(address indexed user, uint256 amount, uint256 stakeIndex, uint256 botsterAtUnstake);

    function test_stake_event() public {
        vm.prank(alice);
        vm.expectEmit(true, false, false, true);
        emit Staked(alice, 10_000e18, 0);
        staking.stake(10_000e18);
    }

    function test_unstake_event() public {
        vm.prank(alice);
        staking.stake(10_000e18);

        vm.warp(block.timestamp + 3600);

        vm.prank(alice);
        vm.expectEmit(true, false, false, false);
        emit Unstaked(alice, 10_000e18, 0, 0);
        staking.unstake(0);
    }
}
