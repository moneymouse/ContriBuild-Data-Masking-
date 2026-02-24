import {BaseContext} from "./BaseContext";
import {Constructor} from "../utils/SingletonUtils";
import {isChildClassOf} from "../utils/TypeUtils";
import {MainData, PK} from "../modules/data/BaseData";
import {repositoryContext} from "./BotApp";
import {F, notionMgr, S, U} from "../modules/notion/NotionManager";
import {DataLoader} from "../modules/data/DataLoader";

const REPO_KEY = "__exermonRepo__";

const FilterKey = "defaultKeys";
const FromCacheKey = "fromCache";
const ThrowKey = "throwFuncs";

// region 定义

declare type IdRequest = string | string;
declare type EmptyObject = Record<string, never>;

declare type ExistencePropertyFilter = {
	is_empty: true;
} | {
	is_not_empty: true;
};
declare type TextPropertyFilter = {
	equals: string;
} | {
	does_not_equal: string;
} | {
	contains: string;
} | {
	does_not_contain: string;
} | {
	starts_with: string;
} | {
	ends_with: string;
} | ExistencePropertyFilter;
declare type NumberPropertyFilter = {
	equals: number;
} | {
	does_not_equal: number;
} | {
	greater_than: number;
} | {
	less_than: number;
} | {
	greater_than_or_equal_to: number;
} | {
	less_than_or_equal_to: number;
} | ExistencePropertyFilter;
declare type CheckboxPropertyFilter = {
	equals: boolean;
} | {
	does_not_equal: boolean;
};
declare type SelectPropertyFilter = {
	equals: string;
} | {
	does_not_equal: string;
} | ExistencePropertyFilter;
declare type MultiSelectPropertyFilter = {
	contains: string;
} | {
	does_not_contain: string;
} | ExistencePropertyFilter;
declare type DatePropertyFilter = {
	equals: string;
} | {
	before: string;
} | {
	after: string;
} | {
	on_or_before: string;
} | {
	on_or_after: string;
} | {
	past_week: EmptyObject;
} | {
	past_month: EmptyObject;
} | {
	past_year: EmptyObject;
} | {
	next_week: EmptyObject;
} | {
	next_month: EmptyObject;
} | {
	next_year: EmptyObject;
} | ExistencePropertyFilter;
declare type PeoplePropertyFilter = {
	contains: IdRequest;
} | {
	does_not_contain: IdRequest;
} | ExistencePropertyFilter;
declare type RelationPropertyFilter = {
	contains: IdRequest;
} | {
	does_not_contain: IdRequest;
} | ExistencePropertyFilter;
declare type FormulaPropertyFilter = {
	string: TextPropertyFilter;
} | {
	checkbox: CheckboxPropertyFilter;
} | {
	number: NumberPropertyFilter;
} | {
	date: DatePropertyFilter;
};
declare type RollupSubfilterPropertyFilter = {
	rich_text: TextPropertyFilter;
} | {
	number: NumberPropertyFilter;
} | {
	checkbox: CheckboxPropertyFilter;
} | {
	select: SelectPropertyFilter;
} | {
	multi_select: MultiSelectPropertyFilter;
} | {
	relation: RelationPropertyFilter;
} | {
	date: DatePropertyFilter;
} | {
	people: PeoplePropertyFilter;
} | {
	files: ExistencePropertyFilter;
};
declare type RollupPropertyFilter = {
	any: RollupSubfilterPropertyFilter;
} | {
	none: RollupSubfilterPropertyFilter;
} | {
	every: RollupSubfilterPropertyFilter;
} | {
	date: DatePropertyFilter;
} | {
	number: NumberPropertyFilter;
};

declare type PropertyFilter = {
	title: TextPropertyFilter;
	property: string;
	type?: "title";
} | {
	rich_text: TextPropertyFilter;
	property: string;
	type?: "rich_text";
} | {
	number: NumberPropertyFilter;
	property: string;
	type?: "number";
} | {
	checkbox: CheckboxPropertyFilter;
	property: string;
	type?: "checkbox";
} | {
	select: SelectPropertyFilter;
	property: string;
	type?: "select";
} | {
	multi_select: MultiSelectPropertyFilter;
	property: string;
	type?: "multi_select";
} | {
	date: DatePropertyFilter;
	property: string;
	type?: "date";
} | {
	people: PeoplePropertyFilter;
	property: string;
	type?: "people";
} | {
	files: ExistencePropertyFilter;
	property: string;
	type?: "files";
} | {
	url: TextPropertyFilter;
	property: string;
	type?: "url";
} | {
	email: TextPropertyFilter;
	property: string;
	type?: "email";
} | {
	phone_number: TextPropertyFilter;
	property: string;
	type?: "phone_number";
} | {
	relation: RelationPropertyFilter;
	property: string;
	type?: "relation";
} | {
	created_by: PeoplePropertyFilter;
	property: string;
	type?: "created_by";
} | {
	created_time: DatePropertyFilter;
	property: string;
	type?: "created_time";
} | {
	last_edited_by: PeoplePropertyFilter;
	property: string;
	type?: "last_edited_by";
} | {
	last_edited_time: DatePropertyFilter;
	property: string;
	type?: "last_edited_time";
} | {
	formula: FormulaPropertyFilter;
	property: string;
	type?: "formula";
} | {
	rollup: RollupPropertyFilter;
	property: string;
	type?: "rollup";
};

// declare type NotionSortSetting = {
// 	property: string;
// 	direction: "ascending" | "descending";
// } | {
// 	timestamp: "created_time" | "last_edited_time";
// 	direction: "ascending" | "descending";
// }

// endregion

export class RepositoryContext extends BaseContext<BaseRepository<any>> {

	get contentName(): string { return "Repository"; }

	public async initialize() {
		for (const repo of this.list) await repo.initialize();
		console.log(`[Repo Initialized]`);
	}

	public async redisSync() {
		for (const repo of this.list) await repo.redisSync();
		console.log(`[Repo RedisSynced]`);
	}

	public async dbSync() {
		for (const repo of this.list) await repo.dbSync();
		console.log(`[Repo DbSynced]`);
	}

}

export function repository<T extends BaseRepository<any>>(
	clazz: Constructor<T>) {
	const instance = repositoryContext().create(clazz);
	instance.clazz[REPO_KEY] = {clazz, instance};
	return clazz;
}

export function getRepository
<T extends BaseRepository<D>, D extends MainData>(
	clazz: Constructor<T> | Constructor<D> | string): T {
	return isChildClassOf(clazz, MainData) ? clazz[REPO_KEY].instance :
		repositoryContext().instance(clazz as Constructor<T>);
}

export function fromCache(obj, key, desc) {
	const clazz = obj.constructor;
	clazz[FromCacheKey] ||= {};

	clazz[FromCacheKey][key] = true;

	// const oriFunc = desc.value;
	// desc.value = function(...p) {
	// 	try {
	// 		this.cacheOnly = true;
	// 		return oriFunc.apply(this, p);
	// 	} finally {
	// 		this.cacheOnly = false;
	// 	}
	// }
}

export function filterKeys<T = any>(...keys: (keyof T)[]) {
	return (obj, key, desc) => {
		const clazz = obj.constructor;
		clazz[FilterKey] ||= {};

		clazz[FilterKey][key] = keys;
	}
}

export function throwMessage(
	throwFuncOrErrMsg: Function | string, detail?: string) {
	return (obj, key, desc) => {
		const clazz = obj.constructor;
		clazz[ThrowKey] ||= {};

		clazz[ThrowKey][key] = () => {
			if (typeof throwFuncOrErrMsg == "string")
				throw throwFuncOrErrMsg;
			else
				throwFuncOrErrMsg(detail);
		}
	}
}

export type AutoMatchType = "find" | "findOne" |
	"get" | "getOne" | "exist" | "count" | "ensure" | "ensureNot" |
	"deleteOne" | "deleteMany" | "delete";

export const DefaultThrowFunc = (data) => {
	console.error(data);
	throw "Ensure/Get Error!"
};

export abstract class BaseRepository<T extends MainData> {

	public abstract get clazz(): Constructor<T>;

	public constructor() {
		this.processFuncs();
	}

	/**
	 * 数据库实例
	 */
	public get db() {
		return notionMgr().notion.databases;
	}

	/**
	 * 业务主键名称
	 */
	protected get dataPK() {
		return DataLoader.getDataPK(this.clazz);
	}

	// region 初始化

	/**
	 * 初始化
	 */
	public async initialize() {}

	/**
	 * 缓存同步
	 */
	public async redisSync() {}

	/**
	 * 数据库同步
	 */
	public async dbSync() {}

	// endregion

	// region 工厂函数

	/**
	 * 创建实例（自动插入）
	 */
	public create(...p) {
		const res = this.tempCreate(...p);
		const ins = this.insertOne(res);
		return ins instanceof Promise ? ins.then(() => res) : res;
	}

	/**
	 * 创建实例（临时）
	 */
	public tempCreate(...p) {
		const createFunc = this.clazz.create;
		if (createFunc) return createFunc(...p);
		return new this.clazz();
	}

	// endregion

	// region 缓存系统

	/**
	 * 缓存
	 */
	protected cache: {[K: string]: T} & {[K: number]: T} = {}

	/**
	 * 只获取缓存
	 */
	private _cacheOnly: boolean = false;

	/**
	 * 是否启用缓存
	 */
	public get cacheEnable() { return false; }

	/**
	 * 当前filter是否使用缓存
	 */
	protected cacheOnly(filter: F<T> = {}) {
		return this.cacheEnable && (
			this._cacheOnly || !!this.getDataIfPK(filter))
	}

	/**
	 * 清空缓存
	 */
	public clearCache() {}

	/**
	 * 缓存列表
	 */
	public get cacheList(): T[] { return Object.values(this.cache); }

	/**
	 * 缓存数据（重复的不会覆盖）
	 */
	public saveOneToCache(data: T, force = false) {
		if (!this.cacheEnable) return data;

		return data && (force ?
			this.cache[data.dataId] = data :
			this.cache[data.dataId] ||= data);
	}

	/**
	 * 缓存列表（如果有重复的，不会覆盖）
	 */
	public saveToCache(list: T[], force = false) {
		if (!this.cacheEnable) return list;

		for (let i = 0; i < list.length; i++)
			list[i] = this.saveOneToCache(list[i], force);
		return list;
	}

	/**
	 * 查找缓存列表
	 */
	public findFromCache(filter: F<T> = {}, sorts: S<T> = {}) {
		if (!this.cacheEnable) return [];

		const data = this.getDataIfPK(filter);
		if (data) // 如果查询条件中包含业务主键，且有缓存
			// 如果有缓存，则判断其他条件是否符合，如果符合，则数组形式返回，否则返回空数组
			return this.filterFunc(filter)(data) ? [data] : [];

		const res = Object.keys(filter).length <= 0 ? this.cacheList.slice()
			: this.cacheList.filter(this.filterFunc(filter));

		const sKeys = Object.keys(sorts);
		return sKeys.length <= 0 ? res :
			res.sort((a, b) =>
				// 对每一项排序项进行规约
				sKeys.reduce((res, key) =>
					res == 0 ?  // 上一项相等，比较下一项
						// 基本比较
						(a[key] > b[key] ? 1 : a[key] == b[key] ? 0 : -1)
						* // 乘以 升序/降序 系数
						(sorts[key] == "descending" ? -1 : 1)
					: res // 上一项不相等，不用继续比较了
				, 0)
			);
	}

	/**
	 * 查找单个缓存
	 */
	public findOneFromCache(filter: F<T> = {}, sorts: S<T> = {}) {
		return this.findFromCache(filter, sorts)[0];
	}

	/**
	 * 删除多个缓存
	 */
	public deleteFromCache(filter: F<T> = {}) {
		if (!this.cacheEnable) return;

		const items = this.cacheList.filter(this.filterFunc(filter));
		// TODO: 置为null的是已删除的项，同步时需要注意
		items.forEach(data => this.cache[data.dataId] = null);
	}

	/**
	 * 删除单个缓存
	 */
	public deleteOneFromCache(filter: F<T> = {}) {
		if (!this.cacheEnable) return false;

		const item = this.cacheList.find(this.filterFunc(filter));
		// TODO: 置为null的是已删除的项，同步时需要注意
		item && (this.cache[item.dataId] = null);
		return !!item // 表示是否有删除到
	}

	/**
	 * 移除多个缓存（移除只是从缓存中移除，不会留下删除标记）
	 */
	public removeFromCache(filter: F<T> = {}) {
		if (!this.cacheEnable) return;

		const items = this.cacheList.filter(this.filterFunc(filter));
		items.forEach(data => delete this.cache[data.dataId]);
	}

	/**
	 * 移除单个缓存（移除只是从缓存中移除，不会留下删除标记）
	 */
	public removeOneFromCache(filter: F<T> = {}) {
		if (!this.cacheEnable) return false;

		const item = this.cacheList.find(this.filterFunc(filter));
		item && (delete this.cache[item.dataId]);
		return !!item // 表示是否有移除到
	}

	/**
	 * 工具函数
	 */
	private getDataIfPK(filter: F<T> = {}): T {
		return this.cacheEnable && this.cache[filter[this.dataPK]];
	}

	/**
	 * 过滤函数
	 */
	protected filterFunc(filter: F<T> = {}) {
		return item => Object.keys(filter)
			.every(key => item && item[key] == filter[key])
	}

	// endregion

	// region 数据库操作

	/**
	 * 从数据库中查询
	 */
	public findFromDB(filter?: F<T>, sorts?: S<T>, force = false) {
		return notionMgr().find(this.clazz, filter, sorts)
			.then(res => this.saveToCache(res, force));
	}

	/**
	 * 从数据库中查询单个
	 */
	public findOneFromDB(filter: F<T> = {}, sorts?: S<T>) {
		return this.findFromDB(filter, sorts)
			.then(res => this.saveOneToCache(res[0]));
	}

	/**
	 * 从数据库中计数
	 */
	public countFromDB(filter: F<T> = {}) {
		return this.findFromDB(filter).then(res => res.length);
	}

	/**
	 * 从数据库中插入多个数据
	 */
	public insertManyToDB(docs: T[]) {
		return Promise.all(docs.map(data => this.insertOneToDB(data)));
	}

	/**
	 * 从数据库中插入单个数据
	 */
	public insertOneToDB(data: T) {
		return notionMgr().insert(data);
	}

	/**
	 * 保存当前修改
	 */
	public update(id: PK, updater: U<T>) {
		return notionMgr().edit(this.clazz, id, updater);
	}

	// endregion

	// region 预设函数

	/**
	 * 获取指定数据库主键数据
	 */
	public doc(id: PK) {
		const res = this.cacheList.find(val => val._id == id);
		return res || this.cacheOnly() ? res :
			notionMgr().retrieve(this.clazz, id).then(res => this.saveOneToCache(res));
	}

	/**
	 * 查询多个数据
	 */
	public find(filter: F<T> = {}, sorts?: S<T>) {
		// 获取多个数据，首先先查询缓存
		const cacheRes = this.findFromCache(filter);
		if (this.cacheOnly(filter)) return cacheRes; // 如果只用缓存数据

		// 否则，正常获取数据库数据
		return this.findFromDB(filter, sorts)
			.then(res => { // 将获取到的结果与缓存获取的结果合并
				cacheRes.forEach(d => !res.includes(d) && res.push(d));
				return res;
			})

		// return this.db.find(filter).toArray()
		// 	.then(res => this.saveToCache(res));
	}

	/**
	 * 查询单个数据
	 */
	public findOne(filter: F<T> = {}, sorts?: S<T>) {
		// 如果缓存中有满足条件的，直接获取，否则获取数据库
		const cacheRes = this.findOneFromCache(filter, sorts);
		if (this.cacheOnly(filter)) return cacheRes; // 如果只用缓存数据

		return this.findOneFromDB(filter, sorts);

		// return this.findOneFromCache(filter) ||
		// 	this.findOneFromDB(filter);

		// return this.db.findOne(filter)
		// 	.then(res => this.saveOneToCache(res));
	}

	/**
	 * 查询单个数据，找不到会报错
	 */
	public getOne(filter: F<T> = {}, sorts: S<T> = {},
								throwFunc: Function = DefaultThrowFunc) {
		const res = this.findOne(filter, sorts)
		const process = (res): T => res || throwFunc({repo: this, filter});

		return res instanceof Promise ?
			res.then(process) : process(res);
	}

	/**
	 * 查询个数
	 */
	public count(filter: F<T> = {}) {
		if (!this.cacheEnable) // 如果不能用缓存，直接数据库查询
			return this.countFromDB(filter);

		const list = this.find(filter);
		const process = (list): number => list.length;

		return list instanceof Promise ?
			list.then(process) : process(list);
	}

	/**
	 * 查询是否存在
	 */
	public exist(filter: F<T> = {}) {
		const cnt = this.count(filter);
		const process = (cnt): boolean => cnt > 0;

		return cnt instanceof Promise ?
			cnt.then(process) : process(cnt);
	}

	/**
	 * 确保存在
	 */
	public ensure(filter: F<T> = {},
								throwFunc: Function = DefaultThrowFunc) {
		const res = this.findOne(filter);
		const process = res => !res && throwFunc({repo: this, filter});

		return res instanceof Promise ?
			res.then(process) : process(res);

		// if (res instanceof Promise)
		// 	// !res && throwFunc(): 如果res为空，执行throwFunc
		// 	return res.then(res => !res && throwFunc());
		// else
		// 	return !res && throwFunc();

		// if (!await this.findOne(filter)) throwFunc();
	}

	/**
	 * 确保不存在
	 */
	public ensureNot(filter: F<T> = {},
									 throwFunc: Function = DefaultThrowFunc) {
		const res = this.findOne(filter);
		const process = res => res && throwFunc({repo: this, filter});

		return res instanceof Promise ?
			res.then(process) : process(res);

		// const res = this.findOne(filter);
		// if (res instanceof Promise)
		// 	// res && throwFunc(): 如果res为空，执行throwFunc
		// 	return res.then(res => res && throwFunc());
		// else
		// 	return res && throwFunc();

		// if (await this.findOne(filter)) throwFunc();
	}

	/**
	 * 插入多个数据
	 */
	public insertMany(docs: T[]) {
		docs = this.saveToCache(docs)
		// 如果是使用缓存，则不需要存到数据库里（自动同步机制）
		if (this.cacheEnable) return;
		return this.insertManyToDB(docs);
	}

	/**
	 * 插入单个数据
	 */
	public insertOne(data: T) {
		data = this.saveOneToCache(data)
		// 如果是使用缓存，则不需要存到数据库里（自动同步机制）
		if (this.cacheEnable) return;
		return this.insertOneToDB(data);
	}

	// endregion

	private processFuncs() {
		const proto = this.constructor.prototype;
		const fNames = Object.getOwnPropertyNames(proto);

		fNames.forEach(fName => this.processFunc(fName));
	}

	/**
	 * 处理函数
	 */
	private processFunc(name: string) {
		const newFunc = this.getNewFunc(name);
		newFunc && (this[name] = newFunc);
	}

	private getNewFunc(name: string) {
		// 获取需要查询的键
		const keys = this.getKeysFromName(name);
		let process: Function = null;

		// 根据指定条件查询
		if (name.startsWith("findOne")) // 查找一个
			process = this.getFindOneFunc(name, keys);
		else if (name.startsWith("find")) // 查找多个
			process = this.getFindFunc(name, keys);
		else if (name.startsWith("get")) // 查找一个，查不到会报错
			process = this.getGetOneFunc(name, keys);

		else if (name.startsWith("count")) // 计数
			process = this.getCountFunc(name, keys);
		else if (name.startsWith("exist")) // 是否存在
			process = this.getExistFunc(name, keys);

		else if (name.startsWith("ensureNot")) // 确保不存在，不存在会报错
			process = this.getEnsureNotFunc(name, keys);
		else if (name.startsWith("ensure")) // 确保存在，不存在会报错
			process = this.getEnsureFunc(name, keys);

		const res = process && ((...p) => {
			const fromCache = this.isFromCache(name);
			try {
				if (fromCache) this._cacheOnly = true;
				return process.apply(this, p);
			} finally {
				if (fromCache) this._cacheOnly = false;
			}
		})

		return res;
	}

	private isFromCache(name) {
		const fc = this.constructor[FromCacheKey];
		return fc && !!fc[name];
	}
	private getKeysFromName(name) {
		const keys = this.constructor[FilterKey];
		const res = keys ? keys[name] : null;
		return res || this.analyseByClause(name);
	}
	private analyseByClause(name: string) {
		const strs = name.split("By");
		const res = strs[1]?.split("And") || [];
		return res.map(key => this.convertKey(key));
	}
	private makeFilter(keys: string[], ...p) {
		const res = {};
		keys.forEach((key, i) => res[key] = p[i]);
		return res as F<T>;
	}
	private convertKey(key) {
		return key.charAt(0).toLowerCase() + key.slice(1);
	}

	private getFindFunc(name, keys) {
		return (...p) => this.find(this.makeFilter(keys, ...p));
	}
	private getFindOneFunc(name, keys) {
		return (...p) => this.findOne(this.makeFilter(keys, ...p));
	}
	private getGetOneFunc(name, keys) {
		const throwFunc = this.getThrowFunc(name);
		return (...p) => this.getOne(
			this.makeFilter(keys, ...p), {}, throwFunc);
	}

	private getCountFunc(name, keys) {
		return (...p) => this.count(this.makeFilter(keys, ...p));
	}
	private getExistFunc(name, keys) {
		return (...p) => this.exist(this.makeFilter(keys, ...p));
	}

	private getEnsureFunc(name, keys) {
		const throwFunc = this.getThrowFunc(name);
		return (...p) => this.ensure(
			this.makeFilter(keys, ...p), throwFunc);
	}
	private getEnsureNotFunc(name, keys) {
		const throwFunc = this.getThrowFunc(name);
		return (...p) => this.ensureNot(
			this.makeFilter(keys, ...p), throwFunc);
	}

	private getThrowFunc(name): Function {
		const funcs = this.constructor[ThrowKey];
		const res = funcs ? funcs[name] : null;
		return res || DefaultThrowFunc;
	}
}
