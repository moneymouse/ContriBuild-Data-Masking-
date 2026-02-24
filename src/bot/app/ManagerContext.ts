import {Constructor} from "../utils/SingletonUtils";
import {BaseContext} from "./BaseContext";
import {managerContext} from "./BotApp";

export class ManagerContext extends BaseContext<BaseManager> {

	get contentName(): string { return "Manager"; }

	public update(dt: number) {
		this.list.forEach(c => c?.update(dt));
	}
}

export function manager<T extends BaseManager>(
	clazz: Constructor<T>) {
	managerContext().create(clazz);
	return clazz;
}

export function getManager<T extends BaseManager>(
	clazz: Constructor<T> | string) {
	return managerContext().instance(clazz);
}

export class BaseManager {

	protected deltaTime = -1;

	public update(dt: number) {
		this.deltaTime = dt;
	}

}
