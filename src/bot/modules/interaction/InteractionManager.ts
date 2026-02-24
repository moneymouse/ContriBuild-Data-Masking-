import {BaseManager, getManager, manager} from "../../app/ManagerContext";
import {botApp, on} from "../../app/BotApp";
import {ButtonInteraction, CommandInteraction, Interaction, Message, User} from "discord.js";
import {SlashCommandBuilder, SlashCommandStringOption} from "@discordjs/builders";
import {REST} from "@discordjs/rest";
import {Routes} from "discord-api-types/v9";
import {Config} from "../../configs/Config";

export function button(name: string, ...channelIds: string[]) {
	return (obj, key, desc) => {
		interactionMgr().registerButton(name, channelIds, desc.value);
	}
}
export function slashCommand(name: string, description: string, ...channelIds: string[]) {
	return (obj, key, desc) => {
		interactionMgr().registerSlashCommand(name, description, channelIds, desc.value);
	}
}

export type OptionType = "String" | "Boolean" | "Integer" |
	"Number" | "Mentionable" | "Role" | "Channel" | "User";
export function option(name: string, description: string,
											 type: OptionType = "String", required = true) {
	return (obj, key, index) => {
		obj[key].options ||= [] as OptionSetting[];
		obj[key].options.push({name, description, type, required, index})
	}
}

export type InteractionFunc = (interaction: Interaction, ...params) => any;
export type ButtonSetting = {
	name: string
	channelIds?: string[]
	func: InteractionFunc
}

export type OptionSetting = {
	name: string
	description: string
	type: OptionType
	required: boolean
	index: number
}
export type CommandSetting = {
	name: string
	channelIds?: string[]
	description: string
	func: InteractionFunc
	options?: OptionSetting[]
}

export function interactionMgr() {
	return getManager(InteractionManager)
}

@manager
export class InteractionManager extends BaseManager {

	private slashCommands: {[T: string]: CommandSetting} = {};
	private buttons: {[T: string]: ButtonSetting} = {};

	// runtime interaction
	private tempActions: {[T: string]: InteractionFunc} = {};

	// region 初始化

	constructor() {
		super();
		setTimeout(() => this.buildSlashCommands(), 1000);
	}

	/**
	 * 注册指令
	 */
	public registerSlashCommand(name, description, channelIds, func) {
		const command: CommandSetting = this.slashCommands[name] ||=
			{ name, description, channelIds, func }
		if (func.options) {
			command.options = func.options.slice();
			command.options.sort((a, b) => a.index - b.index);
		}
		// this.buildSlashCommand(name);
	}
	// private buildSlashCommand(key) {
	// 	const builder = this.makeSlashCommand(key);
	//
	// 	const rest = new REST().setToken(Config.discord.token);
	// 	rest.put(Routes.applicationGuildCommands(
	// 		Config.discord.clientId, Config.discord.guildId), {body: [builder]})
	// 		.then(() => console.log('Successfully registered application interaction: ', key))
	// 		.catch(console.error);
	// }
	private makeSlashCommandBuilder(key) {
		const setting = this.slashCommands[key];
		const res = new SlashCommandBuilder()
			.setName(setting.name)
			.setDescription(setting.description);


		setting.options?.forEach(option =>
			res[`add${option.type}Option`](
				// @ts-ignore
				(opt: SlashCommandStringOption) =>
					opt.setName(option.name)
						.setDescription(option.description)
						.setRequired(true)
			)
		)
		return res
	}

	/**
	 * 注册按钮
	 */
	public registerButton(name, channelIds, func) {
		this.buttons[name] ||= { name, channelIds, func }
	}

	/**
	 * 配置指令
	 */
	public buildSlashCommands(guild?: string) {
		const keys = Object.keys(this.slashCommands);
		const builders = keys.map(key => this.makeSlashCommandBuilder(key));

		const rest = new REST().setToken(Config.discord.token);

		const curGuildId = guild ? guild : Config.discord.guildId
		rest.put(Routes.applicationGuildCommands(
				Config.discord.clientId, curGuildId), {body: builders})
			.then(() => console.log('Successfully registered application commands:', keys))
			.catch(console.error);
	}

	// endregion

	// region 事件接收

	@on("interactionCreate")
	private async _onCommand(interaction: Interaction) {
		return interactionMgr().onCommand(interaction)
	}
	private async onCommand(interaction: Interaction) {
		if (!interaction.isCommand()) return;
		const name = interaction.commandName;
		await this.processCommand(name, interaction);
	}

	@on("interactionCreate")
	private async _onButton(interaction: Interaction) {
		return interactionMgr().onButton(interaction)
	}
	private async onButton(interaction: Interaction) {
		if (!interaction.isButton()) return;
		const idSlices = interaction.customId.split("_");
		const name = idSlices[0], params = idSlices.slice(1);
		await this.processButton(name, params, interaction);
	}

	@on("interactionCreate")
	private async _onTempAction(interaction: Interaction) {
		return interactionMgr().onTempAction(interaction);
	}
	private async onTempAction(interaction: Interaction) {
		const name = interaction.isButton() ? interaction.customId :
			interaction.isCommand() ? interaction.commandName : undefined;
		if (!name) return;

		const mgr = interactionMgr();
		const user = interaction.user, channelId = interaction.channelId;
		const reaction = mgr.getTempAction(name, user, channelId);

		// TODO: 可能需要加锁
		if (reaction) await reaction(interaction);
	}

	// endregion

	// region 普通交互处理

	/**
	 * 处理指令
	 */
	public async processCommand(name, interaction: CommandInteraction) {
		const command = this.slashCommands[name];
		const channelId = interaction.channelId;
		if (command && (!command.channelIds ||
			command.channelIds.length == 0 ||
			command.channelIds.includes(channelId))) {

			const params = []
			command.options?.forEach(option =>
				params.push(interaction.options[`get${option.type}`]
					(option.name, option.required))
			)
			console.log("params", params)

			return await command.func(interaction, ...params);
		} else
			console.error("未找到指令交互：", interaction);
	}

	/**
	 * 处理按钮
	 */
	public async processButton(name, params, interaction: ButtonInteraction) {
		const button = this.buttons[name];
		const channelId = interaction.channelId;
		if (button && (!button.channelIds ||
			button.channelIds.length == 0 ||
			button.channelIds.includes(channelId)))
		// if (button && button.channelIds &&
		// 	!button.channelIds.includes(channelId))
			return await button.func(interaction, ...params);
		else
			console.error("未找到按钮交互：", interaction);
	}

	// endregion

	// region 运行时交互处理

	private getTempActionKey(
		name, user: User, channelId: string) {
		return `${name}-${user.id}-${channelId}`;
	}

	/**
	 * 注册运行时交互
	 */
	public registerTempAction(name, user, channelId, func) {
		const key = this.getTempActionKey(name, user, channelId);
		this.tempActions[key] = func;
	}

	/**
	 * 注册按钮
	 */
	public removeTempAction(name, user, channelId) {
		const key = this.getTempActionKey(name, user, channelId);
		delete this.tempActions[key];
	}

	/**
	 * 获取运行时交互
	 */
	public getTempAction(name, user, channelId) {
		const key = this.getTempActionKey(name, user, channelId);
		return this.tempActions[key];
	}

	// endregion

}
