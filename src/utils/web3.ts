import Web3 from "web3";
import {getProject} from "./ProjectUtil";
import contractJson from "../app/SBT/SBT.json";

const provider:string = process.env["POLY_PROVIDER"] as string;
export const web3:Web3 = new Web3(provider);

export const account = web3.eth.accounts.privateKeyToAccount(process.env["SECRET_KEY"]);

export async function getTransaction(txHash:string){
    return await web3.eth.getTransaction(txHash);
}

export function getPureContract(){
    // @ts-ignore
    return new web3.eth.Contract(contractJson["abi"]);
}

export async function getContractOf(projectId:string){
    const projectData = await getProject(projectId);

    if(!projectData.Module.useMint.isUsed) return false;

    const pureContract = getPureContract();

    pureContract.options.address = projectData.Module.useMint.contract;
    const contract = pureContract;
    return contract
}

export async function getTokenId(address:string, projectId: string){
    const contract = await getContractOf(projectId);
    if(!contract) return 0;
    return await contract.methods.SBTOf(address).call();
}

export async function send(tx,contract,to:boolean|string=false){
    const gasInNeed = await tx.estimateGas({from: account.address});
    console.log(`tx: from ${contract.options.address} cost ${gasInNeed} wei.`);
    const signedTx = await account.signTransaction({
        from: account.address,
        gas: gasInNeed.toString(),
        data: tx.encodeABI(),
        to: to || contract.options.address
    });
    return web3.eth.sendSignedTransaction(signedTx.rawTransaction);
}
