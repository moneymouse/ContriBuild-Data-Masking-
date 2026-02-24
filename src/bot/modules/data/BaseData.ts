import {Constructor} from "../../utils/SingletonUtils";
import {DataLoader} from "./DataLoader";

export function pkType() {
	return String;
}
export type PK = string;

/**
 * 需要序列化的字段
 */
export function field<T>(
	typeOrObj?: Constructor<T> | Constructor<T>[] | Object, nameOrKey?: string): any {

	// 根据参数判断是否本身就是一个修饰器
	const isDesc = !(typeOrObj instanceof Function) && !(typeOrObj instanceof Array);
	// 获取真实的type
	let type = isDesc ? typeOrObj[nameOrKey]?.constructor : typeOrObj;

	const process = (obj: any, key: string) => {
		const oType = obj.constructor;
		const setting = DataLoader.getSetting(oType);
		const name = isDesc ? key : (nameOrKey || key);
		setting.default = new oType();
		setting.properties[key] = {
			name, type, default: setting.default[key]
		}
	}
	if (isDesc) process(typeOrObj, nameOrKey);
	else return process;
}

/**
 * 见{@link occasion}
 */
export enum DataOccasion {
	Interface = 1,
	Database = 2,
	Cache = 4,
	Default = 8
}

/**
 * 写在标有field的属性上，代表这个属性在序列化或反序列化时需不需要被处理。<p>
 * 例如：<p>
 * | @field<p>
 * | @occasion(DataOccasion.CACHE)<p>
 * | public num: number;
 * 说明只有序列化到缓存里时num才会出现，序列化返回前端和存入数据库时都不会有num这个字段<p>
 * 注意：@occasion( )代表所有场合都不处理！不写occasion修饰器代表全部场合都处理。
 *
 * @param occasions
 */
export function occasion(...occasions: DataOccasion[]) {
	let mask = 0;
	for (let i = 0; i < occasions.length; i++) mask |= occasions[i];

	return (obj: any, key: string) => {
		const setting = DataLoader.getSetting(obj.constructor);
		setting.occasions[key] = mask;
	};
}

/**
 * 业务主键
 */
export function dataPK(obj: any, key: string) {
	const clazz = obj.constructor;
	const setting = DataLoader.getSetting(clazz);
	if (setting.dataPK)
		throw `${clazz.name}重复定义主键！！已有主键：${setting.dataPK}，第二次注明的主键：${key}`;
	setting.dataPK = key;
}

/**
 * 设置索引
 */
export function index(obj: any, key: string) {
	const clazz = obj.constructor;
	const setting = DataLoader.getSetting(clazz);
	setting.indices ||= [];
	setting.indices.push(key);
}

export class BaseData {

	public index?: number = null; // 下标（非必要）

	constructor(index?: number) {
		this.index = index;
	}

	public onCreated?() {}

	public toJSON() { return DataLoader.convert(DataOccasion.Default, this); }

	/**
	 * 克隆
	 */
	public clone(deep = false): this {
		// @ts-ignore
		const type: Constructor<any> = this.constructor;
		return deep ? DataLoader.load(type, DataLoader.convert(this)) :
			Object.assign(new type(), this);
	}
}

export class MainData extends BaseData {

	@field(pkType())
	public _id: PK; // 只读

	@field(Number)
	public createTime: number; // 只读
	@field(Number)
	public lastEditedTime: number; // 只读
	@field(Boolean)
	public archived: boolean; // 只读
	@field(String)
	public url: string; // 只读

	/**
	 * 业务主键
	 */
	public get dataId(): string | number {
		return this._id.toString();
	}

	/**
	 * 保存
	 */
	public save() { return notionMgr().save(this); }
}

import {notionMgr} from "../notion/NotionManager";
