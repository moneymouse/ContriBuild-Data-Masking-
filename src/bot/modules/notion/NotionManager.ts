import {BaseManager, getManager, manager} from "../../app/ManagerContext";
import {Constructor} from "../../utils/SingletonUtils";
import {getMetaData} from "../../utils/TypeUtils";
import {DataLoader, DataSettingProp} from "../data/DataLoader";
import {Config} from "../../configs/Config";
import {CreatePageParameters, GetPageResponse, QueryDatabaseParameters} from "@notionhq/client/build/src/api-endpoints";
import {Client} from "@notionhq/client";

export type NotionType = "title" | "rich_text" | "number" |
	"url" | "select" | "multi_select" | "people" | "email" |
	"phone_number" | "date" | "checkbox" | "relation" | "files";
const MultValueTypes: NotionType[] = ["relation"];

export function notionData(databaseKey) {
	return clazz => {
		const setting = notionMgr().getSetting(clazz);
		setting.databaseId = Config.notion.databaseId[databaseKey];
	}
}
export function notionField(name, type: NotionType) {
	return (obj, key) => {
		const clazz = obj.constructor;
		const setting = notionMgr().getSetting(clazz);
		setting.properties[key] = { name, type };
	}
}
export function notionGetter(name, type: NotionType) {
	return (obj, key) => {
		const clazz = obj.constructor;
		const setting = notionMgr().getSetting(clazz);
		setting.getters[key] = { name, type };
	}
}

export function notionMgr() {
	return getManager(NotionManager)
}

type NotionDataSettingProp = {
	name: string
	type: NotionType
};
type NotionDataSetting = {
	databaseId: string
	properties: {
		[K: string]: NotionDataSettingProp
	},
	getters: {
		[K: string]: NotionDataSettingProp
	}
}
const NotionDataSettingKey = "NotionDataSetting";

export type F<T extends MainData> = Partial<T>;
export type U<T extends MainData> = Partial<T>;
export type S<T extends MainData> = {
	[K in keyof T]?: "ascending" | "descending"
}

@manager
class NotionManager extends BaseManager {

	public notion: Client;

	constructor() {
		super();
		this.setupNotion();
	}

	private setupNotion() {
		this.notion = new Client({auth: Config.notion.access});
	}

	// region 元数据

	public getSetting<T extends BaseData>(type: Constructor<T>) {
		return getMetaData<NotionDataSetting>(
			type, NotionDataSettingKey, {
				databaseId: "", properties: {}, getters: {}
			});
	}

	public getDatabaseId<T extends BaseData>(type: Constructor<T>) {
		return this.getSetting(type).databaseId;
	}
	public getProperties<T extends BaseData>(type: Constructor<T>) {
		return this.getSetting(type).properties;
	}
	public getGetters<T extends BaseData>(type: Constructor<T>) {
		return this.getSetting(type).getters;
	}

	public getNotionName<T extends BaseData>(type: Constructor<T>, key) {
		return this.getProperties(type)[key].name;
	}
	public getNotionType<T extends BaseData>(type: Constructor<T>, key) {
		return this.getProperties(type)[key].type;
	}

	// endregion

	// region 数据转化

	/**
	 * 读取
	 */
	public load<T extends MainData>(clazz: Constructor<T>,
																	data: GetPageResponse): T {
		// const rawDataProps = DataLoader.getProperties(clazz);
		const dataProps = this.getProperties(clazz);
		const res = {
			_id: data.id,
			createTime: new Date(data["create_time"]).getTime(),
			lastEditedTime: new Date(data["last_edited_time"]).getTime(),
			archived: data["archived"],
			url: data["url"]
		}

		for (const key in dataProps) {
			const prop = dataProps[key];
			res[key] = this.loadProp(key, prop, data);
		}
		return DataLoader.load(clazz, res);
	}
	private loadProp(key, prop: NotionDataSettingProp,
									 data: GetPageResponse) {
		let res;
		// @ts-ignore
		const val = data.properties[prop.name]?.[prop.type];
		switch (prop.type) {
			case "title": case "rich_text":
				res = val?.[0]?.plain_text; break;
			case "number": res = val; break;
			case "date": res = new Date(val?.start).getTime(); break;
			case "relation": res = val?.map(i => i.id); break;
			case "select": res = val?.name; break;
			// TODO: 其他数据类型待完善
			// TODO: 需要保证类型一致，否则DataLoader.load会报错（或者添加转化代码）
		}
		return res;
	}

	/**
	 * 转化
	 */
	public convert<T extends MainData>(clazzOrData: Constructor<T> | T,
																		 data?: Partial<T>): CreatePageParameters {
		const isData = clazzOrData instanceof MainData;
		if (isData) data = clazzOrData as T;
		const clazz = (isData ? data.constructor : clazzOrData) as Constructor<T>;

		const databaseId = this.getDatabaseId(clazz);
		const dataProps = this.getProperties(clazz);
		const dataGetters = this.getGetters(clazz);

		const properties = {};
		for (const propKey in dataProps) {
			const prop = dataProps[propKey], key = prop.name;
			properties[key] = this.convertProp(propKey, prop, data);
		}
		for (const getterKey in dataGetters) {
			const prop = dataGetters[getterKey], key = prop.name;
			properties[key] = this.convertProp(getterKey, prop, data);
		}
		return {
			parent: { database_id: databaseId }, properties
		}
	}
	private convertProp(key, prop: NotionDataSettingProp, data) {
		let resVal;
		const val = data[key];
		switch (prop.type) {
			case "title": case "rich_text":
				resVal = [{text: {content: val}}]; break;
			case "number": resVal = Number(val); break;
			case "date": resVal = {start: val && new Date(val).toISOString()}; break;
			case "relation": resVal = val?.map(i => ({id: i})); break;
			case "select": resVal = {name: val}; break;
			// TODO: 其他数据类型待完善
		}
		return { [prop.type]: resVal };
	}

	// endregion

	// region 数据库操作

	/**
	 * 查询
	 */
	public async retrieve<T extends MainData>(clazz: Constructor<T>, id: PK) {
		return this.load(clazz, await this.notion.pages.retrieve({page_id: id}));
	}

	/**
	 * 查询
	 */
	public async query<T extends MainData>(clazz: Constructor<T>,
																				 args: Partial<QueryDatabaseParameters> = {}) {
		args.database_id = this.getDatabaseId(clazz);
		// @ts-ignore
		const res = await this.notion.databases.query(args);
		return res.results.map(result => this.load(clazz, result))
	}

	/**
	 * 查找（经过封装）
	 */
	public async find<T extends MainData>(clazz: Constructor<T>,
																				_filter: F<T> = {}, _sorts: S<T> = {}) {
		let filter, sorts;
		const fKeys = Object.keys(_filter);
		const sKeys = Object.keys(_sorts);

		if (fKeys.length == 1)
			filter = this.makePropertyFilter(clazz, fKeys[0], _filter[fKeys[0]])
		else if (fKeys.length > 1)
			filter = { and: fKeys.map(key => this.makePropertyFilter(clazz, key, _filter[key])) }

		if (sKeys.length > 0)
			sorts = sKeys.map(key => this.makePropertySorter(clazz, key, _sorts[key]))

		return this.query(clazz, {filter, sorts});
	}
	private makePropertyFilter(clazz, key, val) {
		const name = this.getNotionName(clazz, key);
		const type = this.getNotionType(clazz, key);
		const cpKey = MultValueTypes.includes(type) ? "contains" : "equals";
		// TODO: 待优化，提供更多条件查询功能
		return { property: name, [type]: { [cpKey]: val } }
	}
	private makePropertySorter(clazz, key, val) {
		const name = this.getNotionName(clazz, key);
		return {property: name, direction: val};
	}

	/**
	 * 插入
	 */
	public async insert<T extends MainData>(data: T) {
		const clazz = data.constructor as Constructor<T>;
		const createRes = await this.notion.pages.create(this.convert(data));
		return this.load(clazz, createRes);
	}

	/**
	 * 更新（使用edit是因为update冲突了）
	 */
	public async edit<T extends MainData>(clazz: Constructor<T>,
																				id: PK, _updater: U<T> = {}) {
		const updater = this.convert(clazz, _updater);
		return this.notion.pages.update({
			// @ts-ignore
			page_id: id, properties: updater.properties
		})
	}

	/**
	 * 插入
	 */
	public async save<T extends MainData>(data: T) {
		if (data._id) {
			const clazz = data.constructor as Constructor<T>;
			return this.edit(clazz, data._id, data);
		} else return this.insert(data);
	}

	// endregion

}
import {BaseData, MainData, PK} from "../data/BaseData";
