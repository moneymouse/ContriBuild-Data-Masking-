import { Sequelize } from "sequelize-typescript";
import envConfig from "./env";
import UserCard from "./models/User.model";
import Badge from "./models/Badge.model";
import Contribution from "./models/Contribution.model";
import DiscordCard from "./models/Discord.model";
import Honor from "./models/Honor.model";
import Participant from "./models/Participant.model";
import Project from "./models/Project.model";
import SBT from "./models/SBT.model";
import Task from "./models/Task.model";
import TwitterCard from "./models/Twitter.model";
import Admin from "./models/Admin.model";
import ProgressRecord from "./models/Progress.model";
import PassCard from "./models/PassCard.model";
import BotGuildRecord from "./models/BotGuildRecord.model";
import BotMessageReactRecord from "./models/BotMessageReactRecord";

envConfig();

const opt = {
    database: process.env["DB"] as string,
    dialect: "mysql",
    host: process.env["HOST"] as string,
    username: process.env["SQL_USER"] as string,
    password: process.env["SQL_PASSWORD"] as string,
    dialectOptions: {
        supportBigNumbers: true,
        bigNumberStrings: true
    },
    timezone: "+08:00",
    logging: console.log,
    models: [UserCard, Badge, Contribution, TwitterCard, Task, SBT, Project, Participant, Honor, DiscordCard, Admin, ProgressRecord, PassCard, BotGuildRecord, BotMessageReactRecord]
}
console.log("Setup database", opt)

export const sequelize = new Sequelize(opt)
