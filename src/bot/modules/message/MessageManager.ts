import {BaseManager, getManager, manager} from "../../app/ManagerContext";
import {botApp, on} from "../../app/BotApp";
import {
	Client,
	Guild,
	Message,
	MessageReaction,
	PartialMessageReaction,
	PartialUser, ReactionManager, TextChannel,
	User,
	VoiceState
} from "discord.js";
import {getProgresses} from "../../../app/Task/Progress";
import {DetailType} from "../../../models/JSONModel/ProjectModel";
import {inToday, inYesterday} from "../../../utils/DateUtils";
import {userMgr} from "../../../managers/UserManager";
import ProgressRecord from "../../../models/Progress.model";
import BotGuildRecord from "../../../models/BotGuildRecord.model";
import {interactionMgr} from "../interaction/InteractionManager";
import BotMessageReactRecord from "../../../models/BotMessageReactRecord";
import {Channels, subscribeHandler} from "../plugin/pub-sub";

const CommandFlag = "!";

export function command(name: string, ...channelIds: string[]) {
	return (obj, key, desc) => {
		messageMgr().registerCommand(name, channelIds, desc.value);
	}
}
export function messageHandler(regExpOrObj: RegExp | Object,
															 rateOrKey?, desc?): any {
	const hasParam = regExpOrObj instanceof RegExp;
	const regExp = hasParam ? regExpOrObj : new RegExp("");
	const rate = hasParam ? rateOrKey : undefined;
	const process = (obj, key, desc) => {
		messageMgr().registerMessageHandler(regExp, desc.value, rate);
	}

	if (hasParam) return process;
	process(regExpOrObj, rateOrKey, desc);
}

export type CommandSetting = {
	name: string
	channelIds: string[]
	func: (message: Message, ...params) => any
}
export type MessageHandler = {
	regExp: RegExp
	func: (message: Message, ...params) => any
	rate?: number
}

export function messageMgr() {
	return getManager(MessageManager);
}

@manager
class MessageManager extends BaseManager {

	private commands: {[T: string]: CommandSetting} = {};
	private handlers: MessageHandler[] = [];

	//region 获取message
	public async fetchMessage(channelId: string, messageId: string) {
		const c = botApp().client
		// @ts-ignore
		return await c.channels.cache.get(channelId)?.messages?.fetch(messageId);
		//messageReacted.reactions.cache.length
	}

	public async checkReact(discordUserId: string, channelId: string, messageId: string ){
		const r = (await this.fetchMessage(channelId, messageId)).m.reactions as ReactionManager
		if (!r.cache) return false;
		for (const rElement of r.cache.values()) {
			if(!rElement.users.cache) continue
			for (const user of rElement.users.cache.values()) {
				if (user.id === discordUserId) {
					return true;
				}
			}
		}
		return false;
	}
	//endregion



	// region 初始化

	/**
	 * 注册指令
	 */
	public registerCommand(name, channelIds, func) {
		this.commands[name] ||= { name, channelIds, func }
	}

	/**
	 * 注册自定义消息处理
	 */
	public registerMessageHandler(regExp, func, rate?) {
		rate ||= this.handlers.length;
		this.handlers.push({regExp, func, rate});
		this.handlers.sort((h1, h2) => h1.rate - h2.rate);
	}

	// endregion

	// region 事件接收

	@on("messageCreate")
	public async _onMessage(message: Message) {
		//对于每一条消息，需要更新进度
		await messageMgr().recordMessage(message);
		return messageMgr().onMessage(message);
	}
	private async onMessage(message: Message) {
		const handlers = this.handlers;

		for (const handler of handlers)
			if (handler.regExp.test(message.content)) {
				const res = await handler.func(message);
				if (res === false) continue;
				if (this.isReply(res))
					await message.reply(res);
				return;
			}
	}
	private isReply(res) {
		return !!res && (typeof res == "string" || typeof res == "object");
	}

	// endregion

	// region 指令操作

	/**
	 * 处理指令
	 */
	@messageHandler(/^!(.+)/, -9999)
	private async _processCommand(message) {
		console.log(message)
		return messageMgr().processCommand(message);
	}
	private async processCommand(message) {
		const str = message.content.replace(CommandFlag, "").trim();
		const group = str.split(" ");
		const name = group[0], params = group.slice(1);

		const command = this.commands[name];
		const channelId = message.channelId;
		if (command && (!command.channelIds ||
			command.channelIds.length == 0 ||
			command.channelIds.includes(channelId)))
			return await command.func(message, ...params)
		else
			console.error("未找到指令：", message);
	}


	// endregion

	private async recordMessage(message: Message) {
		// check for bot
		if (message.author.bot) return
		const userId = await userMgr().getUserIdByDiscord(message.author.id);
		if (!userId) return;

		const records = await getProgresses(DetailType.ActiveDiscord, userId, false);
		// 测试用数据
		// const progressRecord = await ProgressRecord.findOne({where: {index: 0}})
		// const records = [{
		// 	progressRecord,
		// 	subTask: {
		// 		payload: {
		// 			guildId: "1004204605992878130",
		// 			channelIds:["1004204605992878133"],
		// 			dayCount: 5,
		// 			messageCount: 8
		//
		// 		}
		// 	}
		// }]
		// 该用户没有接受过该任务，无需记录
		if (!records || records.length <= 0) return;

		for (const record of records) {
			// 获取配置
			const guildId = record.subTask.payload.guildId;
			const channelIds = record.subTask.payload.channelIds;

			console.log("record", JSON.stringify(record));

			if (message.guildId !== guildId || !channelIds.includes(message.channelId)) continue;

			const progressRecord = record.progressRecord as ProgressRecord<DetailType.ActiveDiscord>;

			let pr: number = Number(progressRecord.progress)
			let mc: number = progressRecord.payload.messageCount

			if (pr >= 1) return // 进度已满无需记录

			const subTask = record.subTask;

			// 判断上一次发消息时间
			const lastTime = progressRecord.payload.lastTime;
			const isToday = inToday(lastTime);
			const isYes = inYesterday(lastTime);
			if (!isToday && !isYes) { // 既不是今天也不是昨天，之前已经失效
				// 清空进度
				pr = 0
				mc = 1
			} else if (isToday) { // 上一条消息在今天
				if (progressRecord.payload.messageCount !== -1) {
					mc++ // 今天任务未完成
					if (subTask.payload.messageCount <= mc) { // 一天的任务已经完成
						pr += (1 / subTask.payload.dayCount) // 更新progress
						if (Math.abs(pr - 1) < 0.0001 || pr >= 1) pr = 1; // 解决误差问题 TODO：误差问题的其他方案
						mc = -1 // 本天任务已完成，无需再记录
					}
				} else continue
			} else mc = 1; // 上条消息在昨天

			progressRecord.set({
				progress: pr,
				payload : {
					lastTime: Date.now(),
					messageCount: mc
				}
			})
			await progressRecord.save();
		}
	}

	@on("voiceStateUpdate")
	public async _onVoice(oldState: VoiceState, newState: VoiceState) {
		// check for bot
		if (oldState.member.user.bot) return;
		// 测试用数据
		// const progressRecord1 = new ProgressRecord<DetailType.VoicePartiDiscord>();
		// progressRecord1.index = 0
		// progressRecord1.type = 9
		// progressRecord1.progress = 0
		// const p: ProgressPayload<DetailType.VoicePartiDiscord> = {
		// 	lastTime: 1659921261984,
		// 	lastOn: false
		// }
		// progressRecord1.payload = p
		// const s = JSON.stringify(progressRecord1);
		// const to = JSON.parse(s);
		// await ProgressRecord.create(to)

		// const progressRecord = await ProgressRecord.findOne({where: {index: 0}})
		// const records = [{
		// 	progressRecord,
		// 	subTask: {
		// 		payload: {
		// 			guildId: "1004204605992878130",
		// 			channelIds:["1004609712123289690"],
		// 			totalSeconds: 10
		// 		}
		// 	}
		// }]
		const userId = await userMgr().getUserIdByDiscord(oldState.member.user.id);
		if (!userId) return;

		const records = await getProgresses(DetailType.VoicePartiDiscord, userId, false);
		// console.log("records", JSON.stringify(records));

		if (records == null || records.length == 0)
			return // 该用户没有接受过该任务，无需记录

		for (const record of records) {
			const guildId = record.subTask.payload.guildId;
			const channelIds = record.subTask.payload.channelIds;
			const progressRecord = record.progressRecord as ProgressRecord<DetailType.VoicePartiDiscord>;

			let lastTime = record.progressRecord.payload.lastTime
			let on = progressRecord.payload.lastOn
			let pr = Number(progressRecord.progress)

			console.log("record", JSON.stringify(record));

			if (pr >= 1) continue; //进度已满无需记录

			const relatedState = (state: VoiceState): boolean =>
				state.guild.id === guildId && channelIds.includes(state.channelId);

			if (newState.channelId === null) {
				// left语音
				if (!relatedState(oldState)) continue
				// 结算本次语音
				if (!on) {
					console.error("[Task Record Error] record voice error, invalid operation")
					continue;
				}
				pr += (Date.now() - lastTime) * 0.001 / record.subTask.payload.totalSeconds;
				if (Math.abs(pr - 1) < 0.0001 || pr >= 1) pr = 1; // 解决误差问题 TODO：误差问题的其他方案

				on = false
			} else if (oldState.channelId === null) { // joined
				if (!relatedState(newState)) continue
				if (progressRecord.payload.lastOn){
					// 上一次也是加入，说明存在问题
					console.error("[Task Record Error] record voice error, invalid operation")
					continue;
				}
				on = true
			} else { // moved，切换
				if (!relatedState(newState) && !relatedState(oldState)) continue
				if (relatedState(newState) && !relatedState(oldState)) {
					// 进入到新的有关的channel，视同进入频道
					if (progressRecord.payload.lastOn){
						// 上一次也是加入，说明存在问题
						console.log("[Task Record Error] record voice error, invalid operation")
						break;
					}
					on = true
				} else if (!relatedState(newState) && relatedState(oldState)){
					// 退出有关的频道
					if (!on) {
						console.log("[Task Record Error] record voice error, invalid operation")
						continue;
					}
					pr += (Date.now() - lastTime) * 0.001 / record.subTask.payload.totalSeconds
					if (Math.abs(pr - 1) < 0.0001 || pr >= 1) pr = 1; // 解决误差问题 TODO：误差问题的其他方案

					on = false
				}
			}
			progressRecord.set({
				progress: pr,
				payload : {
					lastTime: Date.now(),
					lastOn: on
				}
			})
			await progressRecord.save();
		}

	}

	// region 记录机器人加入的Guild

	@on("guildCreate")
	public async _onJoinGuild(guild: Guild) {
		const guildId = guild.id
		interactionMgr().buildSlashCommands(guildId)
		await BotGuildRecord.create({ guildId })
	}

	@on("guildDelete")
	public async _onRemovedGuild(guild: Guild) {
		const guildId = guild.id
		interactionMgr().buildSlashCommands(guildId)
		const record = await BotGuildRecord.findOne({ where: { guildId } })
		if (record != null) {
			record.isDeleted = true
			await record.save()
		}
	}

	// endregion

	// region 反应记录

	@on("messageReactionAdd")
	public async _onReactMessageAdd(
		reaction: MessageReaction | PartialMessageReaction, user: User | PartialUser) {
		if (!reaction || !user || user.bot) return;

		const emojiId = reaction.emoji.id;
		const messageId = reaction.message.id;
		const channelId = reaction.message.channelId;
		const discordId = user.id;


		await BotMessageReactRecord.findOrCreate({
			where: { messageId, channelId, discordId, emojiId}});
	}

	@on("messageReactionRemove")
	public async _onReactMessageRemove(
		reaction: MessageReaction | PartialMessageReaction, user: User | PartialUser) {
		if (!reaction || !user || user.bot) return;

		const emojiId = reaction.emoji.id;
		const messageId = reaction.message.id;
		const channelId = reaction.message.channelId;
		const discordId = user.id;

		await BotMessageReactRecord.destroy({
			where: { messageId, channelId, discordId, emojiId}});
	}



	@subscribeHandler(Channels.BuilderBotChannel)
	public async cacheMessageHandler(message: string) {
		type CacheMessageReq =  {
			guildId: string
			messageId: string
			channelId: string
		}
		const req = JSON.parse(message) as CacheMessageReq

		const guild = await botApp().client.guilds.fetch(req.guildId);
		const channel = guild.channels.cache.get(req.channelId) as TextChannel;
		await channel.messages.fetch(req.messageId);

		// const channel = (await botApp().client.channels.fetch(req.channelId) as TextChannel)
		// await channel.messages.fetch(req.messageId);
	}
	// endregion
}
