import {Constructor} from "./TypeUtils";

class SingletonUtils {

	static singletons = {}

	public static instance<T>(clazz: Constructor<T> | string) : T {
		if (!clazz) return null;

		const res = typeof clazz == 'string' ?
			this.singletons[clazz] : this.instance(clazz.name);

		if (!res) console.error("[Singleton GET MISS] ", {clazz, res, this: this});

		return res;

		// if (typeof clazz == 'string')
		// 	return this.singletons[clazz];
		// return this.instance(clazz.name);
	}

	public static add<T>(clazz: Constructor<T>, value: T) {
		this.singletons[clazz.name] = value;

		console.log("[Singleton ADD] ", {clazz, this: this});
	}
	public static remove<T>(clazz: Constructor<T>) {
		this.singletons[clazz.name] = null;

		console.log("[Singleton REMOVE] ", {clazz, this: this});
	}
}

export abstract class SingletonContext<T> {

	public contents = [];

	public abstract get contentName() : string;

	public create<T2 extends T>(clazz: Constructor<T2>, value?: T2) {
		value ||= new clazz();
		const ori = this.find(clazz);
		if (!ori) this.contents.push({clazz, value});
		else ori.value = value;

		console.log(`[${this.contentName} ADD]`, {clazz, value});
	}
	public remove<T2 extends T>(clazz: Constructor<T2>) {
		const ori = this.find(clazz);
		if (ori) ori.value = null;

		console.log(`[${this.contentName} REMOVE]`, {clazz});
	}
	public instance<T2 extends T>(clazz: Constructor<T2>) : T2 {
		if (!clazz) return null;

		const res = this.find(clazz)?.value;
		if (!res) console.error(`[${this.contentName} GET MISS]`, {clazz, res});

		return res;
	}

	private find<T2 extends T>(clazz: Constructor<T2>):
		{clazz: Constructor<T2>, value: T2} {
		return this.contents.find(s => s.clazz == clazz);
	}

	// public create<T2 extends T>(
	// 	clazz: Constructor<T2>) {
	// 	console.log("[" + this.contentName + " CREATE] ", {clazz, this: this});
	// 	return this.contents[clazz.name] = new clazz();
	// }
	//
	// public instance<T2 extends T>(
	// 	clazz: Constructor<T2> | string) : T2 {
	// 	if (!clazz) return null;
	//
	// 	const res: T2 = (typeof clazz == 'string' ?
	// 		this.contents[clazz]: this.instance(clazz.name)) as T2;
	//
	// 	if (!res) // 如果找不到
	// 		console.error("[" + this.contentName + " GET MISS] ",
	// 			{clazz, res, this: this});
	//
	// 	return res;
	// }
}

export function singleton<T>(clazz: Constructor<T>) {
	SingletonUtils.add(clazz, new clazz());
}

export function getSingleton<T>(clazz: Constructor<T>) {
	return SingletonUtils.instance(clazz);
}
