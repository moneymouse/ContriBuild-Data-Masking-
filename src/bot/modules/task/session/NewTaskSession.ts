import {session} from "../../session/SessionManager";
import {BaseSession} from "../../session/BaseSession";
import {Task, taskRepo} from "../data/Task";
import {
	ButtonInteraction,
	Interaction,
	Message,
	MessageActionRow,
	MessageButton,
	MessageEmbed,
	TextBasedChannel, TextChannel
} from "discord.js";
import {notionMgr} from "../../notion/NotionManager";
import {Config} from "../../../configs/Config";
import {interactionMgr} from "../../interaction/InteractionManager";
import {channelMgr} from "../../channel/ChannelManager";
import {AdminChannel, TaskListChannel} from "../TaskManager";

const NoCommands = ["N", "NO"];

export enum NewTaskStage {
	Name, Score, Deadline, Introduction, PeopleLimit
}

@session("new_task", AdminChannel)
export class NewTaskSession extends BaseSession<Task> {

	public stage: NewTaskStage = NewTaskStage.Name;
	public waitForConfirm = false;

	public published = false;

	public get stageName() {
		return NewTaskStage[this.stage];
	}

	/**
	 * 是否完成
	 */
	protected canFinish() {
		return this.published;
	}

	/**
	 * 下一步
	 */
	private nextStage() {
		return ++this.stage <= NewTaskStage.PeopleLimit;
	}

	/**
	 * 会话开始
	 */
	protected doStart(message: Message) {
		this.data = new Task();
		return `Hello ${message.author}, you are creating a new task now!
 First, Enter task **Name**:`;
	}

	/**
	 * 处理会话逻辑（应该可以继续优化）
	 */
	protected doProcess(message: Message) {
		const user = message.author;
		const content = message.content;
		const name = this.stageName;
		const key = name[0].toLowerCase() + name.slice(1);

		if (this.waitForConfirm) // 处于confirm状态
			return this.processConfirm(message);

		this.data[key] = this.stage == NewTaskStage.Deadline ?
			new Date(content).getTime() : content;
		this.waitForConfirm = true;

		return `Ok ${user}, the task **${name}** is: **${content}** 
 Type n(for No) or anything for yes`;
	}
	private processConfirm(message: Message) {
		this.waitForConfirm = false;

		const content = message.content;
		const isNo = NoCommands.includes(content.toUpperCase());
		return isNo ? this.processNo(message) : this.processYes(message);
	}
	private processNo(message: Message) {
		const user = message.author;
		const name = this.stageName;
		return `${user}, please enter the **${name}** again`;
	}
	private processYes(message: Message) {
		if (!this.nextStage()) // 超出stage，表示即将完成
			return this.processFinish(message);

		const user = message.author;
		const name = this.stageName;
		return `Ok ${user}, next, please Enter the **${name}** of task`
	}
	private async processFinish(message: Message) {
		const user = message.author;

		// 查询最后ID
		const last = await taskRepo().findOne({}, {id: "descending"});
		const newId = (Number(last?.id) || 0) + 1;

		// 补全任务数据
		this.data.id = newId.toString().padStart(4, "0");
		this.data.publisher = user.username;
		this.data.publisherId = user.id;

		// 插入数据
		const response = await taskRepo().insertOne(this.data);
		console.log("Insert task:", this.data);

		// 构建返回消息
		// 构建信息展示
		const taskEmbed = this.data.createCheckEmbed();
		// 构建交互
		const customId = `publish`;
		const row = this.data.createCheckAction(customId, response);

		interactionMgr().registerTempAction(customId,
			this.user, this.channelId, this.publish.bind(this));

		return {
			content: `Ok you are finishing`,
			embeds: [taskEmbed], components: [row]
		};
	}

	/**
	 * 发布
	 */
	private async publish(interaction: ButtonInteraction) {
		interactionMgr().removeTempAction(
			interaction.customId, this.user, this.channelId);

		await interaction.deferReply();

		const taskEmbed = this.data.publishEmbed();
		const row = this.data.publishAction();

		const channel = await channelMgr().fetchChannel<TextChannel>(interaction, TaskListChannel);
		await channel.send({embeds: [taskEmbed], components: [row]});

		await interaction.editReply({content: "Published!", components: []});

		this.published = true;
	}
}
