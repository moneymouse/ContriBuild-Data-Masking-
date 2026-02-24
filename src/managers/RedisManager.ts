import {BaseManager, getManager, manager} from "./ManagerContext";
import {createClient, RedisClientType} from "redis";
import {cacheMgr} from "./CacheManager";
import axios from "axios";
import {prepareArgs} from "sequelize-typescript";
import {PromiseUtils} from "../utils/PromiseUtils";
import {Mutex} from "async-mutex";

export function redisMgr() {
	return getManager(RedisManager);
}

@manager
class RedisManager extends BaseManager {
	private client: RedisClientType<any, any>;

	constructor() {
		super();
		this.connect().then();
	}

	public async connect() {
		const host = process.env.REDIS_HOST
		const port = process.env.REDIS_PORT
		const password = process.env.REDIS_PASSWORD

		if (!host) return;
		this.client = createClient({
			url: this.getConnectStr({ host, port, password })
		})
		this.client.on('error', console.error)
		await this.client.connect()
		this.onConnected();
	}
	private getConnectStr(config) {
		return `redis://:${config.password}@${config.host}:${config.port}/`
	}
	private onConnected() {
		cacheMgr().setFunc = this.setData.bind(this);
		cacheMgr().getFunc = this.getData.bind(this);
		cacheMgr().deleteFunc = this.delete.bind(this);
		cacheMgr().setExpireTimeFunc = this.setExpireTime.bind(this);
	}

	public getClient() {
		return this.client;
	}

	/**
	 * 设置数据
	 */
	public setString(key: string, field: string, value: string) {
		return this.client?.hSet(key, field, value);
	}
	public async setData<T>(key: string, field: string, data: T) {
		const value = JSON.stringify(data);
		await this.setString(key, field, value);
		return data;
	}

	/**
	 * 获取数据（type不填则为string）
	 */
	public getString(key: string, field: string) {
		return this.client?.hGet(key, field);
	}
	public async getData<T>(key: string, field: string){
		const str = await this.getString(key, field);
		return JSON.parse(str) as T;
	}

	public setExpireTime(key: string, seconds: number){
		this.client.expire(key, seconds);
	}



	// /**
	//  * 获取所有数据
	//  */
	// public async getAllData<T extends BaseData>(
	// 	type: Constructor<T>, key?: string):Promise<T[]>{
	// 	key ||= type.name;
	// 	let res = [];
	// 	for await (let obj of this.client.hScanIterator(key)){
	// 		res.push(DataLoader.load(DataOccasion.Cache, type, JSON.parse(obj.value)));
	// 	}
	// 	return res;
	// }

	/**
	 * 删除某个表所有数据
	 */
	public async removeAllData(key){
		await this.client?.del(key);
	}

	/**
	 * 删除
	 */
	public delete(key, field) {
		return this.client?.hDel(key, field);
	}
}

export function limitRequestMgr() {
	return getManager(LimitRequestManager);
}

export enum LimitType {  //为什么不能换位置
	DiscordVerifyJoinRequest = "DiscordVerifyJoinRequest",

	DiscordVerifyGainRole = "DiscordVerifyGainRole",
	TwitterFollowRequest = "TwitterMemberRequest"
}

@manager
class LimitRequestManager extends BaseManager{
	//互斥锁
	//为减小锁的粒度
	private mutexMap: Map<string, Mutex> = new Map<string, Mutex>();

	constructor() {
		super();
		for (const type in LimitType) {
			this.mutexMap.set(LimitType[type], new Mutex())  //编译后是否成功？ TODO
		}
	}

//limitType, 标识请求资源的枚举
	//userFlag, 用户标识，userId或者社交媒体的token均可
	public async  getLimit<T>(limitType: LimitType, userFlag: string): Promise<FrequencyLimit<T>> {
		//首先验证是否需要拦截
		const r = await cacheMgr().get(`limitType:${userFlag}`, limitType) as T;
		const frequencyLimit = new FrequencyLimit<T>(limitType, userFlag);
		if(r) { //可以找到，尚未过期
			//可以直接使用数据
			frequencyLimit.resources = r
			return frequencyLimit
		}
		return frequencyLimit;
	}

	public async limitRequest<T>(limitType: LimitType, userFlag: string, limitSecond: number,  requestFunc: () => Promise<T>){
		let limit;
		let requestsResult: T;
		const release = await this.mutexMap.get(limitType).acquire();
		try {
			limit = await this.getLimit<T>(limitType, userFlag);
			if(limit.resources){
				requestsResult = limit.resources
			}else {
				requestsResult =  await requestFunc();  //TODO: 待review
				limit.resources = requestsResult;
			}
		} finally {
			release();
		}
		limit.keepLimits(requestsResult, limitSecond)
		return requestsResult
	}
}



class FrequencyLimit<T>{
	public limitType: LimitType  //请求资源的类型的标识
	public userFlag: string;  //用户的标识，采用userId或者社交媒体的token均可，用于标识发起请求的用户
	public resources: T; //请求的到资源

	constructor(limitType: LimitType, userFlag: string) {
		this.limitType = limitType;
		this.userFlag = userFlag;
	}

	public keepLimits(resources: T, limitSecond: number){
		cacheMgr().set(`limitType:${this.userFlag}`, this.limitType, resources);
		cacheMgr().setExpireTime(`limitType:${this.userFlag}`, this.limitType, limitSecond);
	}
}
