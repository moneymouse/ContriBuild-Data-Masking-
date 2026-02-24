import {BaseData, field, MainData, PK} from "../../data/BaseData";
import {notionData, notionField} from "../../notion/NotionManager";
import {BaseRepository, filterKeys, getRepository, repository} from "../../../app/RepositoryContext";
import {Constructor} from "../../../utils/SingletonUtils";
import {accountMgr} from "../AccountManager";
import {ColorResolvable, MessageEmbed} from "discord.js";

@notionData("selfIntroduction")
export class Account extends MainData {

	@field
	@notionField("Address", "rich_text")
	public address: string = "";

	@field
	@notionField("Discord Name", "title")
	public discordName: string = "";
	@field
	@notionField("Discord Id", "rich_text")
	public discordId: string = "";

	@field
	@notionField("Score", "number")
	public score: number = 0;
	@field
	@notionField("Level", "number")
	public level: number = 0;

	@field
	@notionField("Introduction", "rich_text")
	public introduction: string = "";

	/**
	 * 添加积分
	 */
	public addScore(score: number) {
		this.score += score;
		this.level = accountMgr().getLevel(this.score);
	}

	public introEmbed(color: ColorResolvable = "#0099ff") {
		return new MessageEmbed({
			title: `Here is your introduction`,
			description: `\n \r${this.introduction} \n \r `,
			color
		})
	}

}

export function accountRepo() {
	return getRepository(AccountRepo);
}

@repository
export class AccountRepo extends BaseRepository<Account> {

	get clazz(): Constructor<Account> { return Account; }

	@filterKeys<Account>("discordId") // @ts-ignore
	public async getById(id: string): Promise<Account> {}
	@filterKeys<Account>("discordId") // @ts-ignore
	public async findOneById(id: string): Promise<Account> {}
}
