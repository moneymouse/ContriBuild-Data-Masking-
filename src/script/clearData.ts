/**
 *
 * Contribution，TwitterCard，DiscordCard，Participant，SBT
 *
 */
import Contribution from "../models/Contribution.model";
import UserCard from "../models/User.model";
import TwitterCard from "../models/Twitter.model";
import DiscordCard from "../models/Discord.model";
import Participant from "../models/Participant.model";
import SBT from "../models/SBT.model";
import {BaseError} from "../routers/utils/ResponseFactory";
import ProgressRecord from "../models/Progress.model";

export async function clearData(addressOrList: string | string[]) {
    if(Array.isArray(addressOrList)){
        await clearManyData(addressOrList);
    }else {
        const list = [];
        list.push(addressOrList);
        await clearManyData(list);
    }
}

async function clearManyData(addresses: string[]){
    for (const address of addresses) {
        const user = await UserCard.findOne({where: {address: address}});
        if(!user){
            throw new BaseError(400,"can not find address:" + address);
        }
        const userId = user.userId;
        //Contribution
        await Contribution.destroy({where: {userId : userId}});
        //TwitterCard
        await TwitterCard.destroy({where: {userId : userId}});
        //DiscordCard
        await DiscordCard.destroy({where: {userId : userId}});
        //Participant
        await Participant.destroy({where: {userId : userId}});
        //SBT
        await SBT.destroy({where: {address: address}});
        //ProgressRecord
        await ProgressRecord.destroy({where: {userId : userId}});
    }
}
