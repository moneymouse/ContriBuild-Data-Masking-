// 本地开发配置
import { MainConfig } from "./Config";
import { Intents } from "discord.js";

const allIntents = new Intents(32767);
const Config: MainConfig = {
	updateInterval: 250,
	restRequestTimeout: 60000,

	//TODO：更改bot的配置
	discord: {

		clientId: "",
		guildId: "",
		token: "",

		client: {
			intents: allIntents
			// intents: [Intents.FLAGS.GUILDS, Intents.FLAGS.GUILD_MESSAGES, Intents.FLAGS.GUILD_MESSAGE_REACTIONS,
			// 	Intents.FLAGS.GUILD_WEBHOOKS, Intents.FLAGS.GUILD_MEMBERS, Intents.FLAGS.GUILD_INVITES, Intents.FLAGS.GUILD_VOICE_STATES]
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
		port: 0,
		password: ''
	}
}

export default Config;
