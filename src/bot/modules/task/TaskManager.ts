import {BaseManager, getManager, manager} from "../../app/ManagerContext";
import {command} from "../message/MessageManager";
import {
	ButtonInteraction, CommandInteraction, GuildMemberRoleManager,
	Message, MessageActionRow, MessageButton, TextChannel,
	ThreadChannel
} from "discord.js";
import {button, slashCommand} from "../interaction/InteractionManager";
import {Task, taskRepo} from "./data/Task";
import {Account, accountRepo} from "../account/data/Account";
import {channelMgr} from "../channel/ChannelManager";
import {accountMgr} from "../account/AccountManager";
import {History, historyRepo} from "./data/History";
import {Config} from "../../configs/Config";

export const AdminChannel = Config.discord.channels["generateTaskChannel"]
export const TaskListChannel = Config.discord.channels["taskList"]

export function taskMgr() {
	return getManager(TaskManager)
}

@manager
export class TaskManager extends BaseManager {

	@command("hello")
	private onHello(message: Message) { return "Hi"; }

	@button("take")
	private async _onTake(interaction: ButtonInteraction, id) {
		return taskMgr().onTake(interaction, id);
	}
	private async onTake(interaction: ButtonInteraction, id) {
		await interaction.deferReply({ephemeral: true});

		const tName = `task-${id}-${interaction.user.username}-ongoing`;

		let thread = channelMgr().findThread(interaction, tName);
		if (thread) {
			await interaction.editReply({
				content: `You had taken the task on ${thread}.`
			});
			return;
		}

		const user = interaction.user;
		const account = await accountRepo().findOneById(user.id)
			|| await accountMgr().createAccount(user);

		const task = await taskRepo().getById(id);
		const history = await historyRepo().findOneByTaskTake(account._id, task._id);
		if (history) { // 已经接受过任务了
			await interaction.editReply({
				content: `You have taken this task, check on ${history.url}.`
			})
			return;
		}

		thread = await channelMgr().createThread(interaction, tName, {
			autoArchiveDuration: 10080, // 60 * 24 * 7,
			reason: `You can send your result here with !commit`,
			type: "GUILD_PUBLIC_THREAD",
			invitable: false
		})
		await thread.members.add(user);

		if (!account.address) {
			const msg = await thread.send({
				content: `Before starting any of the tasks, we have to make sure your Discord account is connected to your ERC20 wallet address, and it will be automatically whitelisted once you have 1000 score.
Please add address by following steps:
 1.Input **/add** + *your wallet address* 
 e.g. /add 0x0000000000000000000000000000000000000000. 
 2.**Then** click ✅ (and wait for 5 secs).`
			});
			await msg.react('✅');
			const filter = (reaction, user) => {
				return reaction.emoji.name === '✅' && user === interaction.user;
			};
			const collector = msg.createReactionCollector({filter, time: 24 * 60 * 60000});

			collector.on('collect', async (reaction, user) => {

				// 需要重新获取
				const account = await accountRepo().getById(user.id);
				if (!account.address) {
					await thread.send(`Your address is not set. ${thread} will close after 30sec, please take task again.`);
					setTimeout(() => thread.delete(), 30000);
				} else await this.doTakeTask(thread, task, account);
			});
		} else await this.doTakeTask(thread, task, account);

		await interaction.editReply({content: `Thread created ${thread}`});

		// const thread = await channel.threads.create({
		// 	name: tName,
		// 	autoArchiveDuration: 10080, // 60 * 24 * 7,
		// 	reason: `You can send your result here with !commit`,
		// 	type: "GUILD_PRIVATE_THREAD",
		// 	invitable: false
		// });

	}
	private async doTakeTask(thread: ThreadChannel, task: Task, account: Account) {

		// 参加任务
		if (!task.bountyHunters.includes(account._id))
			task.bountyHunters.push(account._id);

		// 未超过数量
		if (task.bountyHunters.length <= task.peopleLimit) {
			await task.save();

			const history = History.create(thread.id, task._id, account._id);
			await history.save();

			await thread.send({
				content: "Congratulations :sparkler:! You take it! \n **How to commit?**",
				embeds: [...task.commitEmbed(), task.detailEmbed()]
			});
			const filter = msg => {
				return msg.content.includes("!commit");
			}

			const collector = thread.createMessageCollector({filter, time: 7 * 24 * 60 * 6000});
			collector.on("collect", async (msg) => {
				// 接收到 !commit 指令 TODO: 需要优化
				const content = msg.content.replace("!commit","").trim();
				const attachment = msg.attachments.at(0) ? msg.attachments.at(0).attachment : "";
				if (msg.attachments.at(0) === undefined) {
					await thread.send({
						content: `There are no attachment you send, please check whether attachment need to commit for auditing.`
					});
				}
				history.status = "ongoing";
				// @ts-ignore TODO: 可能需要完善，不知道attachment的具体类型
				history.attachment = attachment;
				await history.save();

				await thread.send({
					content: `Commit successfully, please wait for audit. 
 Your content: ${content}
 Your result: ${attachment}`
				});
			})
		} else {
			await thread.send({content: "All of times have been taken. :frowning2: "});
			await thread.send({content: `${thread} will be closed after 30 sec`});
			setTimeout(() => thread.delete(), 30000);
		}
	}

	@button("detail")
	private async _detail(interaction: ButtonInteraction, id) {
		return taskMgr().detail(interaction, id);
	}
	private async detail(interaction: ButtonInteraction, id) {
		const task = await taskRepo().getById(id);
		await interaction.deferReply({ephemeral:true});
		const detailEmbed = task.detailEmbed();
		await interaction.editReply({embeds: [detailEmbed]});
	}

	@button("pass", AdminChannel)
	private async _pass(interaction: ButtonInteraction, id: string) {
		return taskMgr().pass(interaction, id);
	}
	public async pass(interaction: ButtonInteraction, id: string) {
		await interaction.deferReply();

		const channel = channelMgr().getChannel<TextChannel>(
			interaction, TaskListChannel);
		const webhooks = await channel.fetchWebhooks();
		const webhook = webhooks.first();

		const history = await historyRepo().getById(id);
		const response = await this.audit(true, history, webhook);

		if (response.err)
			await interaction.editReply({
				content: `${id} ${response.err}`});
		else
			await interaction.editReply({
			content: `${id} **pass**!
 Check it on ${response.url}`
		});
	}

	@button("no", AdminChannel)
	private async _no(interaction: ButtonInteraction, id: string) {
		return taskMgr().no(interaction, id);
	}
	public async no(interaction: ButtonInteraction, id: string) {
		await interaction.deferReply();

		const channel = channelMgr().getChannel<TextChannel>(
			interaction, TaskListChannel);
		const webhooks = await channel.fetchWebhooks();
		const webhook = webhooks.first();

		const history = await historyRepo().getById(id);
		const response = await this.audit(false, history, webhook);

		if (response.err)
			await interaction.editReply({
				content: `${id} ${response.err}`});
		else
			await interaction.editReply({
				content: `${id} **No**!
 Check it on https://www.notion.so/saanhoiclub/${id}`
		});
	}

	public async audit(pass, history: History, webhook) {
		if (history.status !== "ongoing") return {err: "have been audit"};
		history.status = pass ? "yes" : "no";
		await history.save();

		const account = await accountRepo().doc(history.bountyHunter[0]);

		if (pass) {
			const task = await taskRepo().doc(history.task[0]);
			account.addScore(task.score);
			await account.save();
		}
		const user = await webhook.client.users.fetch(account.discordId);
		await webhook.send({
			content: `Pong! ${user}!! Your job was **${ pass ? "pass!!!" : "not pass.." }** 
 Check it on ${history.url.replace("https://www.notion.so/", "https://saanhoiclub.notion.site/")}`,
			threadId: history.threadId
		});
		return {url: history.url}
	}

	@slashCommand("audit", "Audit tasks.")
	private _getAudit(interaction: CommandInteraction) {
		return taskMgr().getAudit(interaction);
	}
	public async getAudit(interaction: CommandInteraction) {
		// TODO: 待优化
		if (interaction.channel.id !== AdminChannel) {
		// if (interaction.channel.id !== AdminChannel ||
		// 	!(interaction.member.roles as GuildMemberRoleManager)
		// 		.cache.some(role => role.name === "Task admin")) {
			const channel = await channelMgr().getChannel(interaction, AdminChannel);
			return interaction.reply(`Only Task admin can use this command in ${channel}.`);
		}
		await interaction.deferReply();

		const histories = (await historyRepo().findByStatus("ongoing"))
			.filter(h => h.content || h.attachment);
		await interaction.editReply({content: `There are ${histories.length} tasks need to audit.`});

		histories.forEach(history =>
			interaction.followUp({
				content: `${history.id}
Content: ${history.content}
Attachment: ${history.attachment}`,
				components: [history.auditAction()]
			})
		);
	}
}
