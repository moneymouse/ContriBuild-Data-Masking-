import {BaseData, field, MainData, PK, pkType} from "../../data/BaseData";
import {notionData, notionField, notionGetter} from "../../notion/NotionManager";
import {ColorResolvable, MessageActionRow, MessageButton, MessageEmbed} from "discord.js";
import {NewTaskStage} from "../session/NewTaskSession";
import {BaseRepository, getRepository, repository} from "../../../app/RepositoryContext";
import {Constructor} from "../../../utils/SingletonUtils";
import tz from "timezone/loaded";

export type TaskType = "normal" | "introduce";

@notionData("taskOverview")
export class Task extends MainData {

	@field
	@notionField("Id", "title")
	public id: string = "";
	@field
	@notionField("Name", "rich_text")
	public name: string = "";
	@field
	@notionField("Introduction", "rich_text")
	public introduction: string = "";
	@field
	@notionField("Score", "number")
	public score: number = 0;

	@field
	@notionField("Publisher", "rich_text")
	public publisher: string = "";
	@field
	@notionField("Publisher Id", "rich_text")
	public publisherId: string = "";

	@field
	@notionField("Deadline", "date")
	public deadline: number = 0;

	@field
	@notionField("People Limit", "number")
	public peopleLimit: number = 0;

	@field([pkType()])
	@notionField("Bounty Hunters", "relation")
	public bountyHunters: PK[] = [];

	@field
	@notionField("Type", "select")
	public type: TaskType = "normal";

	@notionGetter("Status", "rich_text")
	public get status() {
		return `${this.bountyHunters.length}/${this.peopleLimit}`;
	}

	// region 界面相关

	public createCheckEmbed(color: ColorResolvable = '#0099ff',
													title = 'Check your task here.') {
		const res = new MessageEmbed()
			.setColor(color).setTitle(title)
			.addField("Task id", this.id, true);
		for (let name in NewTaskStage) {
			if (Number(name) >= 0) continue; // 如果是数字
			const key = name[0].toLowerCase() + name.slice(1);
			const val = Number(NewTaskStage[name]);
			let str = val == NewTaskStage.Deadline ?
				new Date(this[key]).toISOString() : this[key];

			res.addField(name, str, val < 2);
		}
		return res;
	}
	public createCheckAction(customId, response) {
		return new MessageActionRow()
			.addComponents([
				new MessageButton()
					.setCustomId(customId)
					.setStyle('PRIMARY').setLabel('Publish'),
				new MessageButton()
					.setURL(response.url).setStyle("LINK")
					.setLabel("Check in Notion")
			]);
	}
	public publishEmbed(color: ColorResolvable = '#0099ff') {
		return new MessageEmbed()
			.setColor(color)
			.setTitle(`${this.name}#${this.id}`)
			.addField("Score", this.score.toString())
			.addField("Introduction", this.introduction);
	}
	public publishAction() {
		return new MessageActionRow()
			.addComponents([
				new MessageButton()
					.setLabel("Take it!")
					.setStyle("PRIMARY")
					.setCustomId(`take_${this.id}`),
				new MessageButton()
					.setLabel("Detail")
					.setStyle("SECONDARY")
					.setCustomId(`detail_${this.id}`)
			]);
	}
	public detailEmbed(color: ColorResolvable = '#0099ff') {
		const ddl = new Date(this.deadline).toISOString();
		return new MessageEmbed()
			.setColor(color)
			.setTitle('Task detail')
			.addField("Task id", this.id, true)
			.addField("Name", this.name,true)
			.addField("Score", this.score.toString(),true)
			.addField("Introduction", this.introduction)
			.addField("Deadline", tz(ddl, "%c", "America/New_York"))
			.addField("Status", this.status);
	}
	public commitEmbed(color: ColorResolvable = '#0099ff') {
		return [
			new MessageEmbed()
				.setColor(color)
				.setTitle("How to commit?")
				.setDescription("Great hunter!!! \n Follow this tutorial to commit your result."),
			new MessageEmbed()
				.setColor(color)
				.setTitle("First! Upload file")
				.setDescription("Firstly, you should **upload image**.")
				.setImage("https://cdn.discordapp.com/attachments/943829964288041013/967684653576253550/a5290cc568763f5cf03c175d7d0f077.png"),
			new MessageEmbed()
				.setColor(color)
				.setTitle("Then. Input !commit")
				.setDescription("Then, you **should** input **!commit** to tell us you're ready to commit.")
				.setImage("https://cdn.discordapp.com/attachments/967686418522603520/967687016424833024/bfe92446b611794b7b44e0d87c31272.png"),
			new MessageEmbed()
				.setColor(color)
				.setTitle("You can also commit content")
				.setDescription("You can also **commit content** by **!commit** + *content*")
				.setImage("https://cdn.discordapp.com/attachments/943829964288041013/967685141495414784/4cd0087489b25b439d607d81e60c107.png")
		]
	}

	// endregion

}

export function taskRepo() {
	return getRepository(TaskRepo);
}

@repository
export class TaskRepo extends BaseRepository<Task> {

	get clazz(): Constructor<Task> { return Task; }

	// @ts-ignore
	public async getById(id: string): Promise<Task> {}
	// @ts-ignore
	public async findOneByType(type: TaskType): Promise<Task> {}
}
