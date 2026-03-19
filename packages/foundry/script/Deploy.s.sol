// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "./DeployRedBotsterStaking.s.sol";

contract DeployScript is Script {
    function run() external {
        DeployRedBotsterStaking deployStaking = new DeployRedBotsterStaking();
        deployStaking.run();
    }
}
