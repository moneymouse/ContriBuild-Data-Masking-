import {BaseManager, getManager, manager} from "./ManagerContext";
import {AuditType, OnBoarding, ProjectType, RankScope, TaskType} from "../models/JSONModel/ProjectModel";
import fs from "fs";
import {AuthError, BaseError, NotFoundError} from "../routers/utils/ResponseFactory";
import Project from "../models/Project.model";
import {Request} from "express";
import {findParam} from "../routers/Core.router";
import {account, getContractOf, getTokenId, getTransaction, web3} from "../utils/web3";
import SBT from "../models/SBT.model";
import UserCard from "../models/User.model";
import {FromId} from "./FormManager";
import {md5_16} from "../utils/SecurityUtils";
import {cacheMgr} from "./CacheManager";
import {verifySignData} from "../app/SBT/main";
import Task from "../models/Task.model";
import {sequelize} from "../database";
import {Op, QueryTypes} from "sequelize";
import {conductCSVContent, downloadFileName} from "../utils/FileUtils";
import Participant from "../models/Participant.model";
import * as util from "util";
import {DayTime} from "../utils/DateUtils";

export function project(throw_ = true) {
	return async (req: Request): Promise<{ projectId: string, project: Project }> => {
		const domain = findParam(req, "domain") || req.header('Project-Domain');
		const projectId = findParam(req, "projectId") || await projectMgr().getProjectId(domain, throw_)

		return {projectId, project: await projectMgr().getProject(projectId)};
	}
}

const LevelTable = [
	0, 100, 300, 600, 1100, 1800, 2800, 3300, 5300
]

export function projectMgr() {
    return getManager(ProjectManager)
}

@manager
export class ProjectManager extends BaseManager {

    private projects: { [K: string]: ProjectType } = {};
    private domains: { [K: string]: string } = {};

    // region 数据获取

    /**
     * 根据Domain获取ID
     */
    public async getProjectId(domain: string, throw_ = true) {
		if (!domain) return;
        if (!this.domains[domain]) {
            const project = await Project.findOne({where: {domain}});
            if (!project && throw_) throw new NotFoundError("Project");
            this.domains[domain] = project?.id;
        }
        return this.domains[domain]
    }

	/**
	 * 根据Domain获取项目
	 */
	public async getProject(id: string, include = []) {
		if (!id) return;
		const res = await Project.findByPk(id, {include});
		if (!res) throw new NotFoundError("Project");
		return res;
	}

	/**
	 * 获取项目具体数据
	 */
	public getProjectData(id: string): ProjectType {
		if (!this.projects[id]) {
			try {
				const path = `${process.env["PROJECT_DIR"]}/${id}.json`;
				return JSON.parse(fs.readFileSync(path).toString());
				// this.projects[id] = JSON.parse(fs.readFileSync(path).toString());
			} catch (e) {
				throw new NotFoundError("Project Data");
			}
		}
		return this.projects[id];
	}

	/**
	 * 获取项目具体数据
	 */
	public getProjectOnBoarding(id: string, index: number): OnBoarding {
		const projectData = this.getProjectData(id);
		return projectData.OnBoarding[index];
	}

	/**
	 * 获取项目具体数据
	 */
	public getTask(task: Task): TaskType;
	public getTask(projectId: string, taskId: string): TaskType;
	public getTask(projectIdOrTask: string | Task, taskId?: string) {
		let projectId;
		if (typeof projectIdOrTask == "string")
			projectId = projectIdOrTask;
		else {
			projectId = projectIdOrTask.projectId
			taskId = projectIdOrTask.id
		}
		const data = this.getProjectData(projectId);
		return data.Tasks.find(t => t.id == taskId);
	}

	public async checkTaskRestriction(task: Task, user: UserCard, options?) {
		const participant = await Participant.findOne({
			where: {[Op.and]: {projectId: task.projectId, userId: user.userId}}
		})
		if (!participant) throw new NotFoundError("Participant");

		const taskData = this.getTask(task), now = Date.now()

		// 检查任务是否被隐藏
		// if (taskData.displayed == "off")  throw new NotFoundError("Task");

		if (taskData.startTime > now) throw new BaseError(603, "Task not started");
		if (taskData.endTime < now) throw new BaseError(604, "Task is over");

		// 判断用户的等级是否达到限制
		const level = this.calcLevel(participant.xp);
		const inLevelRange = (min: number, max: number) => level >= min && level <= max;
		if (!inLevelRange(taskData.restriction.levelMin, taskData.restriction.levelMax))
			throw new BaseError(601, "Level is not within the limit");

		const cnt = await task.$count("hunters", options);
		if (cnt >= taskData.limit)  throw new BaseError(602, "All Task Been Taken");
	}

	// public checkTaskRestriction(taskData: TaskType, xp: number) {
	// 	const level = this.calcLevel(xp)
	// 	//判断开始时间和结束时间
	// 	const now = Date.now()
	// 	if (taskData.startTime > now) return new BaseError(603, "Task not started");
	// 	if (taskData.endTime < now) return new BaseError(604, "Task is over");
	// 	//判断用户的等级是否达到限制
	// 	if (!inLevelRange(taskData.restriction.levelMin, taskData.restriction.levelMax))  throw new BaseError(601, "Level is not within the limit");
	// 	//检查任务是否被隐藏
	// 	if (taskData.displayed == "off")  throw new NotFoundError("Task");
	// }

	// endregion

	public templateTask(): TaskType {
		return {
			id: '',
			name: '',
			detail: [],
			auditType: AuditType.Admin,
			// complete: 10,
			limit: 100,
			startTime: Date.now(),
			endTime: Date.now() + 31 * DayTime,
			flexTime: 86400000,
			restriction: {
				levelMax: 9,
				levelMin: 1,
				// badge: ""
			},
			level: 0,
			submitFields: [],
			reward: {
				xp: 10
			},
			status: 'ongoing',
			displayed: 'on'
		}
	}

	// region 业务逻辑

	/**
	 * 判断是否加入
	 */
	public async isJoined(userId: string, projectId: string) {
		const project = await projectMgr()
			.getProject(projectId, [UserCard]);
		return !!await project.users.find(u => u.userId == userId)
	}

	/**
	 * 判断是否为合法域名
	 */
	public validDomain(domain: string): boolean {
		return /^[\da-zA-Z]+$/.test(domain);
	}

	/**
	 * 加入项目
	 */
	public async joinProject(user: Partial<UserCard>, projectId: string, txHash?: string, timestamp?: number, signature?:string) {
		if (await this.isJoined(user.userId, projectId)) return;
		const project = await this.getProject(projectId);
		const projectData = this.getProjectData(projectId);

		const mintSetting = projectData.Module.useMint;
		// useMint and mint by user
		if (mintSetting?.isUsed) {
			const sbtId_verify = await getTokenId(user.address, projectId);
			if (!txHash) {
				const contract = await getContractOf(project.id);
				if(contract){
					if(sbtId_verify==0 && mintSetting?.autoMint) {
						if(!verifySignData(timestamp,signature,user.address)) throw new AuthError({result:"Signed data wrong."})

						const addRewardTx = contract.methods.safeMint(user.address);

						const gasInNeed = await addRewardTx.estimateGas({from: account.address});
						const gasPrice = web3.utils.toBN(await web3.eth.getGasPrice());
						const signedTx = await account.signTransaction({
							gas: gasInNeed.toString(),
							data: addRewardTx.encodeABI(),
							to: contract.options.address,
							gasPrice: gasPrice.muln(1.5)
						});

						await web3.eth.sendSignedTransaction(signedTx.rawTransaction);
					}
				}
			}
			else{
				const transaction = await getTransaction(txHash);
				if (transaction.from !== user.address ||
					transaction.to !== mintSetting.contract)
					throw new BaseError(403, "Error TX Hash");
			}
			const sbtId = await getTokenId(user.address, projectId);
			if(sbtId!==0){
				await SBT.create({
					address: user.address,
					tokenId: Number(sbtId),
					projectId
				});
			}
			else {
				throw new NotFoundError("SBT");
			}

		}

		const formId = md5_16(user.address);
		const data = await cacheMgr().get(FromId, formId);
		if(data){
			//加入项目后需要将在redis中用于表单提交验证的数据删除 TODO:待审核
			await cacheMgr().delete(FromId, formId);
		}
		return await project.$add("user", user.userId);
	}

	/**
	 * 更新指定Project数据，缓存需要清掉
	 */
	public updateProject(id: string) {
		delete this.projects[id];
		for (const domain in this.domains)
			if (this.domains[domain] == id)
				delete this.domains[domain]
	}

	/**
	 * default project data
	 */
	public initProject(id: string, name: string, domain: string) {
		const projectData: ProjectType = {
			Basic: {
				id: id,
				name: name,
				domain: domain,
				detail: '',
				logo: '',
				avatar: '',
				background: '',
				introduction: ''
			},
			SM: {
				twitter: null,
				discord: null,
				medium: null,
				telegram: null,
				mirror: null,
				website: ''
			},
			Module: {
				useRank: {
					isUsed: true,
					scope: [RankScope.Daily]
				},
				useLevel: true,
				useMint: {
					isUsed: true,
					contract: '',
					background: '',
					description: '',
					name: '',
					autoMint: true
				},
				useBadge: true
			},
			OnBoarding: [],
			Tasks: []
		}
		return projectData
	}

	/**
	 * save Project data
	 */
	public saveProject(id: string, data: any){
		try {
			const path = `${process.env["PROJECT_DIR"]}/${id}.json`;
			fs.writeFileSync(path, JSON.stringify(data));
		} catch (e) {
			throw new BaseError(502,"cant save project data");
		}
		this.updateProject(id);
	}

	/**
	 * 获取某个项目的参与信息并生成csv文件
	 */
	public async partiInfoToCSV(projectId, taskId) {
		// select UserCard.address, TwitterCard.twitterName from UserCard, TwitterCard, Participant where UserCard.userId = Participant.userId and TwitterCard.userId = Participant.userId and Participant.projectId = "6963549941088129024";
		// 官网文档建议使用原始SQL进行多表联查减小IO开销，但是可维护性会降低...
		//TODO 字段名更新时请更新此处
		//完成onboarding数据的用户数据
		const users = await sequelize.query("SELECT `UserCard`.address, `TwitterCard`.twitterName,  `DiscordCard`.id, `Participant`.xp " +
			"FROM  `UserCard`, `TwitterCard`, `Participant`, `DiscordCard` " +
			"where UserCard.userId = Participant.userId and TwitterCard.userId = Participant.userId and TwitterCard.userId = DiscordCard.userId" +
			" and Participant.projectId = "  + projectId,
			{ type: QueryTypes.SELECT });
		const titles: string[] = ["address", "twitterName", "id", "xp"]
		let data = conductCSVContent(titles, users)
		data += "\nfor one task:\n"
		//完成某个特定任务的用户数据
		const usersOneTask = await sequelize.query("SELECT `UserCard`.address, `TwitterCard`.twitterName,  `DiscordCard`.id, `Participant`.xp " +
			"FROM  `UserCard`, `TwitterCard`, `Participant`, `DiscordCard`, `ProgressRecord` " +
			"where UserCard.userId = Participant.userId and TwitterCard.userId = Participant.userId and TwitterCard.userId = DiscordCard.userId and ProgressRecord.userId = Participant.userId " +
			" and ProgressRecord.progress = 1 and ProgressRecord.taskId = "  + taskId,
			{ type: QueryTypes.SELECT });
		const data2 = conductCSVContent(titles, usersOneTask)
		data += data2
		fs.writeFileSync( downloadFileName, data)
	}

	// endregion

	// region 公共函数

	/**
	 * 等级计算
	 */
	public calcLevel(xp: number) {
		if (!xp) return 1; // 避免undefined
		// TODO: 完善计算公式
		// return Math.floor(xp / 1000) + 1;
		const res = LevelTable.findIndex(_xp => xp < _xp);
		return res < 0 ? LevelTable.length : res;
	}
	public calcNext(xp: number) {
		// return this.calcLevel(xp) * 1000;
		const level = this.calcLevel(xp);
		if (level >= LevelTable.length) return "-";
		return LevelTable[level];
	}
	public calcPercent(xp: number) {
		const next = this.calcNext(xp);
		return next == "-" ? 100 : xp / next * 100;
		// return (xp - (this.calcLevel(xp) - 1) * 1000) * 100 / 1000;
	}

	// endregion
}
