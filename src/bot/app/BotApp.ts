import {Client, Intents, Collection, ClientEvents, Interaction, Message, Invite, GuildMember} from "discord.js";
import {Config} from "../configs/Config";
import {getSingleton, singleton} from "../utils/SingletonUtils";

export function on(event: keyof ClientEvents) {
	return (obj, key, desc) => {
		botApp().registerHandler("on", event, desc.value);
	}
}
export function once(event: keyof ClientEvents) {
	return (obj, key, desc) => {
		botApp().registerHandler("once", event, desc.value);
	}
}

export function botApp() {
	const res = getSingleton(App)
	if (!res) singleton(App);
	return getSingleton(App);
}

export function managerContext(): ManagerContext {
	return botApp().managerContext;
}
export function repositoryContext(): RepositoryContext {
	return botApp().repositoryContext;
}

export class App {

	public deltaTime: number = 0;
	public lastTime: number = 0;
	public nowTime: number = 0;

	public client: Client;

	private onHandlers = {};
	private onceHandlers = {};

	private updateTask;

	// region 初始化

	public _managerContext;
	public get managerContext() {
		return this._managerContext ||= new ManagerContext();
	};
	public _repositoryContext;
	public get repositoryContext() {
		return this._repositoryContext ||= new RepositoryContext();
	};

	constructor() {
	}

	/**
	 * 初始化Client
	 */
	private setupClient() {
		this.client = new Client(Config.discord.client);
		this.setupEvents();
	}
	private setupEvents() {
		Object.keys(this.onHandlers).forEach(key =>
			this.onHandlers[key].forEach(handler =>
				this.client.on(key, async (...p) => {
					console.log("[on start]",key, p)
					try { await handler(...p) }
					catch (e) { console.error("[on error]",key, e) }
				}))
		)
		Object.keys(this.onHandlers).forEach(key =>
			console.log("[onHandlers Setup]",key)
		)
		Object.keys(this.onceHandlers).forEach(key =>
			this.onceHandlers[key].forEach(handler =>
				this.client.once(key, async (...p) => {
					console.log("[once start]",key, p)
					try { await handler(...p) }
					catch (e) { console.log("[once error]", key, e) }
				}))
		)
		Object.keys(this.onceHandlers).forEach(key =>
			console.log("[onceHandlers Setup]", key)
		)
	}

	/**
	 * 初始化Update任务
	 */
	protected setupUpdateTask() {
		this.updateTask = setInterval(() => {
			this.lastTime = this.nowTime;
			this.nowTime = Date.now();
			if (this.lastTime == 0) return; // 第一帧跳过

			this.deltaTime = this.nowTime - this.lastTime;
			this.managerContext.update(this.deltaTime);
		}, Config.updateInterval)
	}

	public registerHandler(type: "on" | "once",
												 event: keyof ClientEvents,
												 func: Function) {
		this[`${type}Handlers`][event] ||= [];
		this[`${type}Handlers`][event].push(func);
	}

	// endregion

	// region 开始

	/**
	 * 启动
	 */
	public async start() {
		this.setupClient();
		this.setupUpdateTask();
		await this.client.login(Config.discord.token);
	}

	// endregion

	// region 事件

	@once("ready")
	private onReady() {
		console.log("Ready!");
	}

	@on("inviteCreate")
	private onInvite(invite: Invite) {

	}

	@on("threadMembersUpdate")
	private onThreadMembersUpdate(oldMembers, newMember) {

	}

	@on("guildMemberAdd")
	private onGuildMemberAdd(guildMember: GuildMember) {

	}

	// endregion
}

import {ManagerContext} from "./ManagerContext";
import {RepositoryContext} from "./RepositoryContext";

require("../modules/account/AccountManager")
require("../modules/message/MessageManager")
require("../modules/notion/NotionManager")
require("../modules/task/TaskManager")
