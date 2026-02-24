import {ClientOptions} from "discord.js";

const env = process.env.NODE_ENV;

// Discord配置
export type DiscordConfig = {
	clientId: string
	guildId: string
	token: string

	client: ClientOptions
	channels: ChannelConfig
}

export type ChannelConfig = {[T: string]: string}

// Notion配置
export type NotionConfig = {
	access: string
	databaseId: {[T: string]: string}
}

// 其他配置
export type OtherConfig = {
	inviteThreshold: number
	inviteScore: number
}

export type MainConfig = {
	updateInterval: number,
	restRequestTimeout: number,

	discord: DiscordConfig
	notion: NotionConfig
	other: OtherConfig

	redis: RedisConfig
}

export type RedisConfig = {
	host: string,
	port: number,
	password: string
}

import devConfig from "./dev.config";
import productionConfig from "./production.config";

console.log("env", env);

export const Config = productionConfig;
// export const Config = env === "development" ? devConfig : productionConfig;
