import {BaseManager, getManager, manager} from "../../app/ManagerContext";
import {on} from "../../app/BotApp";
import {Message, User} from "discord.js";
import {Constructor} from "../../utils/SingletonUtils";
import {BaseSession} from "../session/BaseSession";
import {BaseData} from "../data/BaseData";
import {getMetaData} from "../../utils/TypeUtils";
import {CommandSetting, messageHandler, messageMgr} from "../message/MessageManager";

export function session(name: string, ...channelIds: string[]) {
	return clazz => {
		sessionMgr().registerSession(clazz, name, channelIds);
	}
}

type SessionSetting = {
	name: string
	channelIds?: string[]
}
const SessionSettingKey = "Setting";

export function sessionMgr() {
	return getManager(SessionManager);
}

@manager
class SessionManager extends BaseManager {

	private sessTypes: {[T: string]: Constructor<BaseSession>} = {};
	private sessions: {[T: string]: BaseSession} = {};

	// region 元数据

	public getSetting<T extends BaseSession>(type: Constructor<T>) {
		return getMetaData<SessionSetting>(
			type, SessionSettingKey, {
				name: "", channelIds: []
			});
	}

	public getName<T extends BaseSession>(type: Constructor<T>) {
		return this.getSetting(type).name;
	}
	public getChannelIds<T extends BaseSession>(type: Constructor<T>) {
		return this.getSetting(type).channelIds;
	}

	// endregion

	// region 初始化

	/**
	 * 注册会话
	 */
	public registerSession<T extends BaseSession>(
		clazz: Constructor<T>, name, channelIds) {

		const setting = sessionMgr().getSetting(clazz);
		setting.name = name;
		setting.channelIds = channelIds;

		this.sessTypes[name] = clazz;

		messageMgr().registerCommand(name, channelIds,
			(message: Message) => this.createSession(clazz, message))
	}

	// endregion

	// region 会话操作

	/**
	 * 处理消息
	 */
	@messageHandler
	private async _processMessage(message) {
		return sessionMgr().processMessage(message);
	}
	private async processMessage(message) {
		const sess = this.getSession(message.author, message.channelId);
		return sess ? sess.process(message) : false;
	}

	/**
	 * 会话key
	 */
	private sessionKey(user: User, channelId: string) {
		return `${user.id}-${channelId}`;
	}

	/**
	 * 创建会话
	 */
	public async createSession<T extends BaseSession>(
		sessType: Constructor<T>, message: Message) {

		const user = message.author;
		const channelId = message.channelId;
		const key = this.sessionKey(user, channelId);

		await this.releaseSession(this.sessions[key]);

		const sess = new sessType(user, channelId);
		this.sessions[key] = sess;

		return sess.start(message);
	}

	/**
	 * 是否存在指定会话
	 */
	public getSession(user: User, channelId: string) {
		return this.sessions[this.sessionKey(user, channelId)];
	}

	/**
	 * 释放会话
	 */
	public async releaseSession(sess: BaseSession) {
		if (!sess) return;
		await sess.release();
	}

	// endregion

	// region 更新

	update(dt: number) {
		super.update(dt);
		this.updateSession();
	}

	private updateSession() {
		const keys = Object.keys(this.sessions);
		keys.forEach(key => {
			this.sessions[key].update();
			if (this.sessions[key].isEnd())
				delete this.sessions[key];
		})
	}

	// endregion
}
