// 本地开发配置
import { MainConfig } from "./Config";
import { Intents } from "discord.js";

const allIntents = new Intents(32767);
const Config: MainConfig = {
    updateInterval: 250,
    restRequestTimeout: 60000,

    discord: {
        clientId: "",
        guildId: "",
        // Contri Bot
        token: "",

        client: {
            intents: allIntents
        },
        channels: {
            selfIntroductionChannel: "",
            taskList: "",
            admin: "",
            generateTaskChannel: ""
        }
    },
    notion: {
        access: "",
        databaseId: {
            selfIntroduction: "",
            taskOverview: "",
            history: ""
        }
    },
    other: {
        inviteThreshold: 10,
        inviteScore: 100
    },
    redis: {
        host: "",
        port: 6379,
        password: ""
    }
}

export default Config;
