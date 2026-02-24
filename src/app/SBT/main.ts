import {web3} from "../../utils/web3";

export function getSignData(timestamp?:number){
    const timestampString = timestamp || "${timestamp}"
    return `please sign this data to obtain a SBT.\n timestamp:${timestampString}`;
}

export function verifySignData(timestamp,signature,address){
    return address === web3.eth.accounts.recover(getSignData(timestamp),signature);
}