import {field, MainData, PK, pkType} from "../../data/BaseData";
import {notionData, notionField} from "../../notion/NotionManager";
import {BaseRepository, filterKeys, getRepository, repository} from "../../../app/RepositoryContext";
import {Constructor} from "../../../utils/SingletonUtils";
import {MessageActionRow, MessageButton} from "discord.js";

export type HistoryStatus = "pending" | "ongoing" | "yes" | "no";

@notionData("history")
export class History extends MainData {

	@field
	@notionField("Id", "title")
	public id: string = "";
	@field
	@notionField("Attachment", "rich_text")
	public attachment: string = "";
	@field
	@notionField("Content", "rich_text")
	public content: string = "";

	@field
	@notionField("Thread Id", "rich_text")
	public threadId: string = "";

	@field
	@notionField("Status", "select")
	public status: HistoryStatus = "ongoing";

	@field([pkType()])
	@notionField("Bounty Hunter", "relation")
	public bountyHunter: PK[] = [];
	@field([pkType()])
	@notionField("Task Detail", "relation")
	public task: PK[] = [];

	public static create(threadId: string, taskId: PK, accountId: PK) {
		const res = new History();
		res.id = `${taskId}-${accountId}`;
		res.threadId = threadId;
		res.bountyHunter.push(accountId);
		res.task.push(taskId);

		return res;
	}

	// region 界面相关

	public auditAction() {
		return new MessageActionRow()
			.addComponents([
				new MessageButton()
					.setLabel("pass!")
					.setCustomId(`pass_${this.id}`)
					.setStyle("PRIMARY"),
				new MessageButton()
					.setLabel("NO!!!")
					.setCustomId(`no_${this.id}`)
					.setStyle("SECONDARY")
			]);
	}

	// endregion
}

export function historyRepo() {
	return getRepository(HistoryRepo);
}

@repository
export class HistoryRepo extends BaseRepository<History> {

	get clazz(): Constructor<History> { return History; }

	// @ts-ignore
	public async getById(id: string): Promise<History> {}

	@filterKeys<History>("bountyHunter", "task") // @ts-ignore
	public async findOneByTaskTake(accountId: PK, taskId: PK): Promise<History> {}

	// @ts-ignore
	public async findByStatus(status: HistoryStatus): Promise<History[]> {}

}
