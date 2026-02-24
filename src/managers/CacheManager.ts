import {BaseManager, getManager, manager} from "./ManagerContext";
import {noRawAttributes} from "sequelize/types/utils/deprecations";

export function cacheMgr() {
	return getManager(CacheManager)
}

@manager
export class CacheManager extends BaseManager {

	public cache: {[G: string]: {[K: string]: any}} = {};

	public setFunc: <T>(group: string, key: string, val: T) => Promise<T>;
	public getFunc: <T>(group: string, key: string) => Promise<T>;
	public deleteFunc: (group: string, key: string) => Promise<any>;
	public setExpireTimeFunc: (key: string, seconds: number) => void;

	public async set(group: string, key: string, val: any) {
		if (this.setFunc)
			return this.setFunc(group, key, val);
		this.cache[group] ||= {};
		return this.cache[group][key] = val;
	}
	public async get(group: string, key: string) {
		return this.getFunc?.(group, key) || this.cache[group]?.[key];
	}
	public async delete(group: string, key: string) {
		if (this.deleteFunc) return this.deleteFunc(group, key);
		delete this.cache[group]?.[key];
	}

	/**
	 * 定时删除一个组下所有缓存
	 */
	public setExpireTime(group: string, key: string, seconds: number) {
		// if (this.setExpireTimeFunc)
		// 	return this.setExpireTimeFunc(group, seconds);
		setTimeout(() => this.delete(group, key), seconds * 1000)
	}
}
