import {Constructor} from "../../utils/SingletonUtils";
import {getMetaData, isChildClassOf} from "../../utils/TypeUtils";

class DataLoaderError extends Error {
	protected data;
	protected key;
	protected value;
	protected type;

	constructor(type, value, key = null, data = null) {
		super();
		this.type = type;
		this.value = value;
		this.key = key;
		this.data = data;

		this.message = this.getMessage();
	}

	public getMessage() {
		return `数据读取错误：${this.value} 转化为 ${this.type} 时发生异常
		（附加信息：key = ${this.key}，oriData = ${this.data}）`;
	}
}

export type DataSettingProp = {
	name: string
	type: Constructor | Constructor[]
	default: any
};
export type DataSetting = {
	default: any,
	properties: {
		[K: string]: DataSettingProp
	},
	occasions: {[K: string]: number},
	dataPK: string,
	indices: string[]
}
const DataSettingKey = "DataSetting";

export class DataLoader {

	public static getSetting<T extends BaseData>(type: Constructor<T>) {
		return getMetaData<DataSetting>(
			type, DataSettingKey, {
				default: new type(),
				properties: {}, occasions: {},
				dataPK: undefined, indices: []
			});
	}

	public static getDefault<T extends BaseData>(type: Constructor<T>) {
		return this.getSetting(type).default;
	}
	public static getProperties<T extends BaseData>(type: Constructor<T>) {
		return this.getSetting(type).properties;
	}
	public static getDataPK<T extends BaseData>(type: Constructor<T>) {
		return this.getSetting(type).dataPK;
	}
	public static getIndices<T extends BaseData>(type: Constructor<T>) {
		return this.getSetting(type).indices;
	}

	// static getOrCreateCache<T extends BaseData>(
	// 	type: Constructor<T> | Object) {
	// 	if (typeof type !== 'function')
	// 		return this.getOrCreateCache(type.constructor);
	//
	// 	let cache = type[CACHE_KEY];
	// 	// 如果还没有cache 或者 cache的类型和当前类型不一致
	// 	if (!cache || cache.default.constructor !== type) {
	// 		cache = this.createCache(type, cache);
	// 		console.log("[Cache]", type, cache);
	// 	}
	//
	// 	return cache;
	// }

	// private static createCache(type, parentCache) {
	// 	const res = type[CACHE_KEY] = {
	// 		// @ts-ignore
	// 		default: new type(),
	// 		proto: {
	// 			properties: { /* 每个字段的定义 */},
	// 			assetFields: { /* 每个素材的定义 */},
	// 			occasions: { /* 数据序列化场合的定义 */},
	// 			subscriptions: [/*订阅集合，见EventBus.SubscriptionMethod*/]
	// 		}
	// 	};
	// 	if (parentCache) {
	// 		Object.assign(res.proto.properties, parentCache.proto.properties);
	// 		Object.assign(res.proto.assetFields, parentCache.proto.assetFields);
	// 		Object.assign(res.proto.occasions, parentCache.proto.occasions);
	// 		Object.assign(res.proto.subscriptions, parentCache.proto.subscriptions);
	// 	}
	// 	return res;
	// }

	// static getDefaultValue(obj, key) {
	// 	let res = obj[key];
	// 	if (res && res.clone) res = res.clone();
	// 	return res;
	// }

	// region 读取（反序列化）

	// public static load<T extends BaseData>(
	// 	currentOccasion: DataOccasion,
	// 	type: Constructor<T>, data = null,
	// 	index: number = null, parent: BaseData = null): T {
	// 	let res = new type(index, parent);
	//
	// 	if (data) {
	// 		const properties = this.getProperties(type);
	// 		for (const key in properties) if (key in data)
	// 			this.loadProp(res, key, properties[key], data[key], type, currentOccasion);
	// 	}
	//
	// 	res.onCreated();
	// 	return res;
	// }
	public static load<T extends BaseData>(
		occasionOrType: DataOccasion | Constructor<T>,
		typeOrData?: Constructor<T> | any,
		dataOrIndex?: any | number,
		indexOrParent?: number | BaseData,
		parent?: BaseData) : T {

		// region 解析参数
		let occasion = DataOccasion.Default,
			type: Constructor<T>,
			data: Partial<T>, index: number;

		if (typeof occasionOrType == 'function') {
			type = occasionOrType;
		} else if (occasionOrType) {
			occasion = occasionOrType;
		}
		if (typeof typeOrData == 'object') {
			data = typeOrData;
		} else if (typeOrData) {
			type = typeOrData;
		}
		if (typeof dataOrIndex == 'number') {
			index = dataOrIndex;
		} else if (dataOrIndex) {
			data = dataOrIndex;
		}
		if (typeof indexOrParent == 'object') {
			parent = indexOrParent;
		} else if (indexOrParent) {
			index = indexOrParent;
		}
		// endregion

		if (data == null) return null;

		let res = new type(index, parent);

		if (data) {
			const properties = this.getProperties(type);
			for (const key in properties) {
				const prop = properties[key];
				if (prop.name in data && this.matchOccasion(occasion, type, key))
					this.loadProp(occasion, res, key, prop, data[prop.name]);
			}
		}

		res.onCreated();
		return res;
	}

	public static loadAll<T extends BaseData>(
		occasionOrType: DataOccasion | Constructor<T>,
		typeOrDataList?: Constructor<T> | any[],
		dataList: any[] = []
	) {
		// 两个参数：type, dataList
		if (typeof occasionOrType == 'function' &&
			typeOrDataList instanceof Array)
			return typeOrDataList.map(d => this.load(
				occasionOrType, d));

		// 三个参数：occasion, type, dataList
		if (typeof occasionOrType == 'number' &&
			typeof typeOrDataList == 'function')
			return dataList.map(d => this.load(
				occasionOrType, typeOrDataList, d));

		throw `loadAll参数错误！${occasionOrType}, ${typeOrDataList}, ${dataList}`
	}

	private static loadProp(occasion: DataOccasion, res: BaseData, key: string, prop, data) {
		try {
			let pType = prop.type || prop.default?.constructor;

			res[key] = this.loadType(occasion, pType, data, res);
		} catch (e) {
			console.error(e, res, key, data, prop);
		}
	}

	private static loadType(occasion: DataOccasion, type, data, parent, index?) {
		if (data == null) return null;

		if (type instanceof Array) {
			this.ensureType(Array, data);

			const eType = type[0]; // 元素类型
			return data.map((d, idx) =>
				this.loadType(occasion, eType, d, parent, idx));
		}

		this.ensureType(type, data);
		return type == pkType() ? pkType()(data) :
			isChildClassOf(type, BaseData) ?
			this.load(occasion, type, data, index, parent) : data;
	}

	private static ensureType(type, data) {
		if (!type) return;
		if (type == pkType() && typeof data == "string") return;

		const isData = isChildClassOf(type, BaseData);
		if (isData && data.constructor != Object)
			throw new DataLoaderError(type, data);

		if (!isData && !isChildClassOf(data.constructor, type))
			throw new DataLoaderError(type, data);
	}

	// endregion

	// region 转化（序列化）

	// public static convert<T extends BaseData>(
	// 	currentOccasion: DataOccasion,
	// 	typeOrData: Constructor<T> | any, data?: any): Partial<T> {
	// 	let type: Constructor<T>;
	// 	if (typeOrData instanceof Function)
	// 		type = typeOrData;
	// 	else {
	// 		data = typeOrData;
	// 		if (typeOrData instanceof BaseData)
	// 			type = data.constructor as Constructor<T>;
	// 	}
	//
	// 	if (!data) return null;
	//
	// 	const res = {};
	// 	if (type) { // 赋值 type
	// 		const properties = this.getProperties(type);
	// 		for (const key in properties)
	// 			if (key in data)
	// 				this.convertProp(res, key, properties[key], data[key], type, currentOccasion);
	//
	// 	} else { // 没有赋值 type
	// 		const keys = Object.keys(data);
	// 		for (const key of keys)
	// 			this.convertProp(res, key, null, data[key], undefined, currentOccasion);
	// 	}
	//
	// 	return res;
	// }
	public static convert<T extends BaseData>(
		occasionOrTypeOrData: DataOccasion | Constructor<T> | any,
		typeOrData?: Constructor<T> | any,
		data?: any): Partial<T> {

		// region 解析参数
		let occasion = DataOccasion.Default,
			type: Constructor<T>;

		if (typeof occasionOrTypeOrData == 'function') {
			type = occasionOrTypeOrData;
		} else if (typeof occasionOrTypeOrData == 'object') {
			data = occasionOrTypeOrData;
			if (data instanceof BaseData)
				type = data.constructor as Constructor<T>;
		} else if (occasionOrTypeOrData) { // 传入Occasion的情况
			occasion = occasionOrTypeOrData;
			if (typeof typeOrData == 'function') {
				type = typeOrData;
			} else if (typeOrData) {
				data = typeOrData;
				if (data instanceof BaseData)
					type = data.constructor as Constructor<T>;
			}
		}
		// endregion

		if (!data) return null;

		const res = {};
		if (type) { // 赋值 type
			const properties = this.getProperties(type);
			for (const key in properties) {
				const prop = properties[key];
				if (key in data && this.matchOccasion(occasion, type, key))
					this.convertProp(occasion, res, prop.name, prop, data[key]);
			}

		} else { // 没有赋值 type
			const keys = Object.keys(data);
			for (const key of keys)
				this.convertProp(occasion, res, key, null, data[key]);
		}

		return res;
	}

	public static convertAll<T extends BaseData>(
		occasionOrTypeOrDataList: DataOccasion | Constructor<T> | any[],
		typeOrDataList?: Constructor<T> | any[],
		dataList: any[] = []
	) {
		// 一个参数：dataList
		if (occasionOrTypeOrDataList instanceof Array)
			return occasionOrTypeOrDataList.map(d => this.convert(d))

		// 两个参数：type, dataList
		if (typeof occasionOrTypeOrDataList == 'function' &&
			typeOrDataList instanceof Array)
			return typeOrDataList.map(d => this.convert(
				occasionOrTypeOrDataList, d));
		// 两个参数：occasion, dataList
		if (typeof occasionOrTypeOrDataList == 'number' &&
			typeOrDataList instanceof Array)
			return typeOrDataList.map(d => this.convert(
				occasionOrTypeOrDataList, d));

		// 三个参数
		if (typeof occasionOrTypeOrDataList == 'number' &&
			typeof typeOrDataList == 'function')
			return dataList.map(d => this.convert(
				occasionOrTypeOrDataList, typeOrDataList, d));

		throw `convertAll参数错误！${occasionOrTypeOrDataList}, ${typeOrDataList}, ${dataList}`
	}

	private static convertProp(occasion: DataOccasion,
														 res: object, key: string, prop, data) {
		try {
			let pType = prop?.type || prop?.default?.constructor || data?.constructor;

			res[key] = this.convertType(occasion, pType, data);
		} catch (e) {
			console.error(e, res, key, data, prop);
		}
	}

	private static convertType(occasion, type, data) {
		if (data == null) return null;

		if (type instanceof Array)
			// this.ensureType(Array, data); // Convert不需要保证类型
			return data.map(d => this.convertType(occasion, type[0], d));

		// this.ensureType(type, data); // Convert不需要保证类型
		return isChildClassOf(type, BaseData) ?
			this.convert(occasion, data) : data;
	}

	// endregion

	private static matchOccasion(occasion: DataOccasion,
															 type: Constructor, key: string) {
		const setting = this.getSetting(type);
		// 如果没有指定occasions，表示所有场合皆可序列化
		// 否则，判断指定场合是否匹配
		return !setting.occasions[key] ||
			(setting.occasions[key] & occasion) != 0;
	}

}
import {BaseData, DataOccasion, pkType} from "./BaseData";
