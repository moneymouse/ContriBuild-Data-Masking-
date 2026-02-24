import { BaseManager, getManager, manager } from "../../app/ManagerContext";
import { CommandInteraction, MessageEmbed, TextChannel, User } from "discord.js";
import { Account, accountRepo } from "./data/Account";
import { option, slashCommand } from "../interaction/InteractionManager";
import { Config } from "../../configs/Config";
import { channelMgr } from "../channel/ChannelManager";
import { taskRepo } from "../task/data/Task";
import { historyRepo } from "../task/data/History";
import { taskMgr } from "../task/TaskManager";
import DiscordCard from "../../../models/Discord.model";
import Project from "../../../models/Project.model";
import { projectMgr } from "../../../managers/ProjectManager";
import Participant from "../../../models/Participant.model";

const SelfIntroduceChannel = Config.discord.channels["selfIntroductionChannel"]
const TaskListChannel = Config.discord.channels["taskList"]

export function accountMgr() {
	return getManager(AccountManager);
}

@manager
export class AccountManager extends BaseManager {

	/**
	 * 创建Account
	 */
	public createAccount(user: User) {
		const account = new Account();
		account.discordId = user.id;
		account.discordName = user.username;

		return accountRepo().insertOne(account);
	}

	/**
	 * 获取积分对应的等级
	 */
	public getLevel(score) {
		if (score === 0) return 0;
		if (score < 500) return 1;
		if (score < 1000) return 2;
		return 3;
	}

	@slashCommand("add", "Add your address below...")
	private _addAddress(interaction: CommandInteraction,
		@option("address", "Input your address here.") address: string) {
		return accountMgr().addAddress(interaction, address);
	}
	private async addAddress(interaction: CommandInteraction, address: string) {
		await interaction.deferReply();
		const userId = interaction.user.id;

		const account = await accountRepo().findOneById(userId);
		if (!account)
			await interaction.editReply({
				content: `Please use /intro to introduce yourself to be our member.`
			})

		account.address = address;
		await account.save();
		await interaction.editReply({
			content: `Set address successfully! ${interaction.channel.isThread() ? "Please react to the ✅ above" : ""
				}`
		});
	}

	@slashCommand("intro", "Add your introduction below...")
	private _introduce(interaction: CommandInteraction,
		@option("introduction", "Input your introduction here.") introduction: string) {
		return accountMgr().introduce(interaction, introduction);
	}
	private async introduce(interaction: CommandInteraction, introduction: string) {
		// 内部判断
		if (interaction.channelId !== SelfIntroduceChannel) {
			const channel = await channelMgr().fetchChannel(interaction, SelfIntroduceChannel);
			await interaction.reply(`Pong! Nice to meet you ${interaction.user},but you should send your introduction on ${channel}.`);
			return;
		}

		await interaction.deferReply();
		const user = interaction.user;

		const account = await accountRepo().findOneById(user.id)
			|| await accountMgr().createAccount(user);

		const task = await taskRepo().findOneByType("introduce");
		if (task.bountyHunters.includes(account._id)) { // 如果接受了任务
			const history = await historyRepo().findOneByTaskTake(account._id, task._id);
			if (history && history.status == "ongoing") {
				const channel = channelMgr().getChannel<TextChannel>(
					interaction, TaskListChannel);
				const webhooks = await channel.fetchWebhooks();
				const webhook = webhooks.first();

				// 自动通过
				await taskMgr().audit(true, history, webhook);
			}
		}

		account.introduction = introduction;
		await account.save();

		const embed = account.introEmbed();
		await interaction.editReply({
			content: `Pong! Nice to meet your ${interaction.user}
 We receive and keep your introduction carefully and you can check it on 
 https://saanhoiclub.notion.site/saanhoiclub/31ad0e8db77742ad8424b6f7fdca97af`,
			embeds: [embed]
		});
	}

}
