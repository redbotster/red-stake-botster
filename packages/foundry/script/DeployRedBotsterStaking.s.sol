// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../contracts/RedBotsterStaking.sol";

contract DeployRedBotsterStaking is Script {
    // RED token on Base mainnet
    address constant RED_TOKEN = 0x2e662015A501F066e043D64d04F77ffE551A4b07;

    function run() public {
        vm.startBroadcast();
        RedBotsterStaking staking = new RedBotsterStaking(RED_TOKEN);
        console.log("RedBotsterStaking deployed to:", address(staking));
        vm.stopBroadcast();
    }
}
