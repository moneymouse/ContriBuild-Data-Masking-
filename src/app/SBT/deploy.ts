import { getPureContract } from "../../utils/web3";
import contractJson from "./SBT.json";
import { send } from "../../utils/web3";

export async function deploy(projectId: string, _name: string, _symbol: string, isTest: boolean) {
    const contract = getPureContract();
    const deployTx = contract.deploy({
        data: "0x" + contractJson["data"]["bytecode"]["object"],
        arguments: [`...`, _name, _symbol]
    });
    const contractInstance = await send(deployTx, {}, "0x0");
    return contractInstance.contractAddress;
}