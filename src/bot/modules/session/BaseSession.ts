import {Message, User} from "discord.js";
import {CommandSetting} from "../message/MessageManager";

const SessionExpireTime = 600000; // 10 分钟
export enum SessionState {
	Pending, Processing, Finished, Terminated
}

/**
 * 会话
 */
export abstract class BaseSession<T = any> {

	public user: User
	public channelId: string
	public contents: string[] = [] // 记录所有回复内容

	public state: SessionState = SessionState.Pending
	public createTime: number
	public lastTime: number

	public data: T

	constructor(user, channelId) {
		this.user = user;
		this.channelId = channelId;
		this.createTime = this.lastTime = Date.now();
	}

	public get content() {
		return this.contents[this.contents.length - 1];
	}

	// region 初始

	public async start(message: Message) {
		this.lastTime = Date.now();

		this.state = SessionState.Processing;
		const res = await this.doStart(message);
		this.state = SessionState.Pending;
		return res;
	}

	protected abstract doStart(message: Message);

	// endregion

	// region 处理

	/**
	 * 能否完成
	 */
	protected abstract canFinish(): boolean;

	/**
	 * 处理
	 */
	public async process(message: Message) {
		this.lastTime = Date.now();

		this.contents.push(message.content);

		this.state = SessionState.Processing;
		const res = await this.doProcess(message);
		if (this.canFinish()) {
			await this.onFinish(); this.finish();
		} else
			this.state = SessionState.Pending;
		return res;
	}

	protected abstract doProcess(message: Message);

	protected async onFinish() { }

	// endregion

	// region 状态操作

	public finish() {
		this.state = SessionState.Finished;
	}

	public terminate() {
		this.state = SessionState.Terminated;
	}

	public isEnd() {
		return this.state == SessionState.Finished ||
			this.state == SessionState.Terminated;
	}

	// endregion

	// region 释放

	/**
	 * 释放
	 */
	public async release() {
		await this.doRelease();
		this.state = SessionState.Terminated;
	}

	protected doRelease() { }

	// endregion

	// region 更新

	public update() {
		if (Date.now() - this.lastTime >= SessionExpireTime && !this.isEnd())
			this.terminate();
	}

	// endregion
}
