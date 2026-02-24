import {Constructor} from "../utils/TypeUtils";
import {getSingleton, singleton, SingletonContext} from "../utils/SingletonUtils";

@singleton
export class ManagerContext extends SingletonContext<BaseManager> {

	get contentName(): string { return "Manager"; }
}

function managerContext() {
	return getSingleton(ManagerContext)
}

export function manager<T extends BaseManager>(
	clazz: Constructor<T>) {
	managerContext().create(clazz);
	return clazz;
}

export function getManager<T extends BaseManager>(
	clazz: Constructor<T>) {
	// console.error("[USE] ", clazz);
	return managerContext().instance(clazz);
}

export class BaseManager { }
