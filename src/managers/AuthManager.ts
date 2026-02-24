
import JWT, {JwtPayload} from "jsonwebtoken";

import Web3 from "web3";
import {BaseManager, getManager, manager} from "./ManagerContext";
import UserCard from "../models/User.model";
import fs from "fs";
import {cacheMgr} from "./CacheManager";
import {Request, Response} from "express";
import {BaseError} from "../routers/utils/ResponseFactory";
import {userMgr} from "./UserManager";
import {web3} from "../utils/web3";
import {asyncProjectData} from "../script/projectDataAsync";
import Admin from "../models/Admin.model";
import Project from "../models/Project.model";
import {findParam} from "../routers/Core.router";
import {projectMgr} from "./ProjectManager";
import PassCard, {QualityType} from "../models/PassCard.model";

export type PayloadOri = {
	signature: string
	data: string
	address?: string
}

export interface Payload extends JwtPayload {
	user: Partial<UserCard>

	// userId: number,
	// github?: string,
	// address?: string,
	// google?: string,
	// twitter?: {
	// 	twitterName: string | undefined,
	// 	twitterId: string | undefined
	// },
	// discord?: {
	// 	discordName: string | undefined,
	// 	discordId: string | undefined
	// }
}

// const KeyName = 't_key';
const JWTExpireTime = 60 * 60 * 24 * 3;
const CertKey = fs.readFileSync(".ssh/certKey");

export function auth(throw_ = true) {
	return async (req: Request): Promise<{payload: Payload}> => {
		const key = req.header('Authorization');
		try {
			return {payload: await authMgr().processKey(key)};
		} catch (e) {
			if (throw_) throw e;
			return {payload: null}
		}
	}
}

// export async function auth(req: Request) {
// 	const key = req.header('Authorization');
// 	return {payload: await authMgr().processKey(key)};
// }

export async function superAdmin(req: Request) {
	const adminKey = req.header('Authorization');
	await authMgr().verifyAdmin(adminKey);
	return {};
}

export async function banProd(req: Request) {
	console.log("banProd NODE_ENV", process.env["NODE_ENV"])
	if (process.env["NODE_ENV"] === "production"){
		throw new BaseError(403, "invalid request");
	}
	return {};
}

/**
 * admin judgment and get projectID
 * must bind with Middleware auth
 */
export async function adminp(res){
	const userid = res.custom.payload.user.userId;

	// 查看是否在白名单内
	const card = await PassCard.findOne({where: {
		address: res.custom.payload.user.address
	}})
	if (!card) throw new BaseError(403,
		"Permission denied", {type: "ContriPass"});

	const log = await Admin.findOne({where: {userid}});
	if (log === null) throw new BaseError(404, "Managing Project");

	return {projectId: log.projectId};
}

export function authMgr() {
	return getManager(AuthManager);
}

@manager
class AuthManager extends BaseManager {

	/**
	 * 根据签名获取地址
	 */
	public getAddress(signature: string, data: string) {
		if (data != userMgr().signatureData)
			throw new BaseError(403, "Incorrect Sign Data")
		return web3.eth.accounts.recover(data, signature);
	}

	/**
	 * 创建JWT
	 * @param user
	 */
	public async createKey(user: UserCard) {
		return this.generateKey({user});
	}

	/**
	 * Key签发
	 */
	private generateKey(payload: Payload){
		// TODO: 可以在这里离做自定义实现
		return JWT.sign(payload, CertKey, {expiresIn: JWTExpireTime});
	}

	/**
	 * Key校验
	 */
	public verifyKey(key) {
		// TODO: 可以在这里离做自定义实现
		let res: {
			success: false | true, errMsg?: string, payload?: Payload
		};
		JWT.verify(key, CertKey,
			(err, decoded) => {
				res = err ?
					{ success: false, errMsg: err.message } :
					{ success: true, payload: decoded  };
				if (!err) {
					delete decoded.iat;
					delete decoded.exp;
				}
			})
		return res;
	}

	public async processKey(key) {
		let res = this.verifyKey(key);
		// JWT异常
		if (!res.success)
			throw new BaseError(403, "Key Verify Error", res);

		// let oldToken = await this.getKey(res.payload.address);
		// if (!oldToken)
		// 	throw new BaseError(403, "Incorrect Login");
		// if (key !== oldToken)
		// 	throw new BaseError(403, "Invalid Key", res);

		return res.payload;
	}

	public async verifyAdmin(adminKey) {
		const secretKey = process.env["ADMIN_SECRET"];
		if(secretKey !== adminKey){
			throw new BaseError(403, "Admin Key Verify Error");
		}
	}
}

