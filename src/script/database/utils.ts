import {sequelize} from "../../database";
import Project from "../../models/Project.model";
import Participant from "../../models/Participant.model";
import Badge from "../../models/Badge.model";
import Contribution from "../../models/Contribution.model";
import DiscordCard from "../../models/Discord.model";
import SBT from "../../models/SBT.model";
import Honor from "../../models/Honor.model";
import Task from "../../models/Task.model";
import TwitterCard from "../../models/Twitter.model";
import UserCard from "../../models/User.model";
import PassCard from "../../models/PassCard.model";

/**
 * @param {{force?:boolean,alter?:boolean}} options - sequelize.sync options
 */
export async function asyncDatabase(options?:{force?:boolean,alter?:boolean}){
    await sequelize.sync(options)
}

export async function destroyDatabase(){
    await sequelize.drop();
    await sequelize.close();
}
