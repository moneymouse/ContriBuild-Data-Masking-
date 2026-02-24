import {del, get, post} from "./Core.router";
import {Router} from "express";
import {adminp, auth, banProd, superAdmin} from "../managers/AuthManager";
import {asyncProjectData} from "../script/projectDataAsync";
import {joinProject} from "../script/joinProject";
import {clearData} from "../script/clearData";
import {projectMgr} from "../managers/ProjectManager";
import {AuditType, ProjectType, TaskDisplayed, TaskType} from "../models/JSONModel/ProjectModel"
import {BaseError, BaseResponse, NotFoundError, SuccessResponse} from "./utils/ResponseFactory";
import snowflake from "../snowflake";
import Task from "../models/Task.model";
import Contribution from "../models/Contribution.model";
import {Op} from "sequelize";
import UserCard from "../models/User.model";
import Project from "../models/Project.model";
import {reward} from "../app/Task/Reward";
import Admin from "../models/Admin.model";
import PassCard, {QualityType} from "../models/PassCard.model";
import Badge from "../models/Badge.model";
import {userMgr} from "../managers/UserManager";
import {account, getContractOf, web3} from "../utils/web3";
import {Channels, pubSubMgr} from "../managers/PubSubManager";
import runOnlyPendingTimers = jest.runOnlyPendingTimers;

const router = Router();

// region 超级管理员接口

/**
 * 同步任务数据
 */
post(router, "/asyncProjectData")
  .middle(banProd)
  .middle(superAdmin)
  .do(async () => {
    await asyncProjectData();
  });

/**
 * 添加所有项目
 */
post(router, "/joinProject")
  .middle(banProd)
  .middle(superAdmin)
  .body<string[]>("addressList", Array)
  .do(async ({addressList}) => {
    for (const address of addressList)
      await joinProject(address);
  });

/**
 * 清除用户数据
 */
del(router, "/clear")
  .middle(banProd)
  .middle(superAdmin)
  .body<string[]>("addressList", Array)
  .do(async ({addressList}) => {
    await clearData(addressList);
  });

/**
 * 添加管理员接口
 */
post(router, "/add")
  .middle(banProd)
  .middle(superAdmin)
  .body("address", String)
  .body("domain", String)
  .do(async ({address, domain}) => {
    const [userCard, isCreated] = await userMgr().initUser(address.toString())
    const [project, isCreated2] = await Project.findOrCreate({where: {domain}});
    const projectId = project.id
    await Admin.findOrCreate({where: {userId: userCard.userId, projectId}});
  });

// /**
//  * 添加管理员接口
//  */
// post(router, "/add")
//   .middle(banProd)
//   .middle(superAdmin)
//   .body("address", String)
//   .body("project", Number)
//   .do(async ({address, project}) => {
//     const userCard = await UserCard.findOne({where: {address}});
//     await Admin.findOrCreate({where: {userid: userCard.userId, project}});
//   });

/**
 * Add a whitelist to an address
 */
post(router, "/addWhiteList")
  .middle(auth())
  .middle(superAdmin)
  .body("address", String)
  .do(async ({address}) => {
    await PassCard.findOrCreate({where: {address, quality:QualityType.Trial}})
  });

// endregion

// region 后台接口

/**
 * get project info by admin
 */
get(router, "/info")
  .middle(auth())
  .middle(adminp)
  .do(async ({payload, projectId}) => {
    const wallet = payload.user.address;
    let project = await projectMgr().getProjectData(projectId);

    const tmpTasks = await Task.findAll({
      where: {[Op.and]: {projectId}}
    })
    const Tasks: TaskType[] = tmpTasks.map(tt => ({
      ...project.Tasks.find(t => t.id == tt.id),
      displayed: tt.displayed ? "on" : "off"
    }));

    // return {
    //     ...project, Tasks, walletAddress: wallet
    // }

    return {
      project: {...project, Tasks},
      walletAddress: wallet
    };
  })

/**
 *  Create or modify a task
 */
post(router, "/task")
  .middle(auth())
  .middle(adminp)
  .do(async ({projectId}, req) => {
    const defaultTask = projectMgr().templateTask();
    const new_task = req.body;
    Object.assign(defaultTask, new_task)  //指定默认值，如果前端请求数据中存在就覆盖默认值

    let project: ProjectType = await projectMgr().getProjectData(projectId);
    if (defaultTask.id) {
      // modify
      for (let index in project.Tasks) {
        if (project.Tasks[index].id == defaultTask.id) {
          project.Tasks[index] = defaultTask;
        }
      }
    } else {
      // create
      const taskId = snowflake.generate();
      defaultTask.id = taskId;
      project.Tasks.push(defaultTask);
      await Task.create({
        id: taskId,
        projectId: projectId
      })
    }

    // save project data
    projectMgr().saveProject(projectId, project);

    // displayed info from task
    const tmpTasks = await Task.findAll({
          where: {[Op.and]: {projectId}}
      })
    const Tasks: TaskType[] = tmpTasks.map(tt => ({
          ...project.Tasks.find(t => t.id == tt.id),
          displayed: tt.displayed ? "on" : "off"
    }));
    return new BaseResponse({tasks: Tasks});
  });

/**
 *  get participant and detail
 */
post(router, "/taskinfo")
  .middle(auth()).middle(adminp)
  .body("id", String)
  .body<Record<string, any>>("filter")
  .body<number>("page", Number)
  .body<number>("page_size", Number)
  .do(async ({id, filter, page, page_size}) => {
    const startTime = timestampToTime(filter.submit_start_time);
    const endTime = timestampToTime(filter.submit_end_time);
    const where: Record<string, any> = {
      createdAt: {[Op.between]: [startTime, endTime]},
      taskId: id
    };

    switch (filter.quest_status) {
      case "pending":
        where.status = {[Op.or]: ["submitted", "processing"]};
        break;
      case "accepted":
        where.status = "succeed";
        break
      case "rejected":
        where.status = "failed";
        break
    }

    if (filter.wallet_address) {
      const log = await UserCard.findOne({where: {address: filter.wallet_address}})
      where.userId = log.userId;
    }
    const {rows} = await Contribution.findAndCountAll({
      where, offset: page_size * (page - 1), limit: page_size
    });
    return {
      participant: await Promise.all(rows.map(contributionData))
    };
  })

/**
 *  change display status
 */
post(router, "/display")
  .middle(auth())
  .middle(adminp)
  .body("taskId", String)
  .body<TaskDisplayed>("display", String)
  .do(async ({projectId, taskId, display}) => {
    // await Task.update({ displayed: display === "on" }, { where: { id: taskId }
    // });
    const project = projectMgr().getProjectData(projectId);

    const tmpTasks = await Task.findAll({
      where: {[Op.and]: {projectId}}
    })
    const task = tmpTasks.find(t => t.id == taskId);
    task.displayed = display == "on";
    await task.save();

    const tasks: TaskType[] = tmpTasks.map(tt => ({
      ...project.Tasks.find(t => t.id == tt.id),
      displayed: tt.displayed ? "on" : "off"
    }));
    return {tasks}
  })

/**
 *  submit feedback
 */
post(router, "/feedback")
  .middle(auth())
  .middle(adminp)
  .body<string>("id", String)
  .body("feedback", String)
  .body<"accepted" | "rejected">("decision", String)
  .do(async ({projectId, id, feedback, decision}) => {
    const log = await Contribution.findByPk(id);
    const user = await UserCard.findByPk(log.userId);
    const task = await Task.findByPk(log.taskId);
    const project = await Project.findByPk(projectId);
    const projectData = projectMgr().getProjectData(projectId);

    const taskData = projectData.Tasks.find(t => t.id == log.taskId)
    if (taskData.auditType === AuditType.Auto)
      throw new BaseError(505, "AUTO AUDIT");
    const {xp, badge} = taskData.reward;

    // reward会在一个事务中将status设置为"succeed"
    const status = (decision == "accepted" ? "succeed" : "failed");
    if (status === "succeed")
      await reward({project, xp, badgeId: badge}, user, task);

    await Contribution.update({
      status, feedBack: feedback, auditTime: Date.now()
    }, {where: {id}});
  });

/**
 *  创建项目
 *  @return {string} projectId
 *  */
post(router, "/create")
  .middle(auth())
  .body<string>("name", String)
  .body<string>("domain", String)
  .do(async ({name, domain, payload}) => {
    // 验证domain
    const valid = projectMgr().validDomain(domain)
    if (!valid) throw new BaseError(601, "Domain is invalid");

    const passCard = await PassCard.findOne({
      where: {address: payload.user.address},
      include: [Project]
    });
    /** 检查是否拥有Contri Pass Card */
    if (!passCard) throw new BaseError(403, "Without Contri Pass");
    /** 检查Contri Pass Card是否被使用 */
    if (passCard.projectId) throw new BaseError(403, "Contri Pass Used", {projectId: passCard.projectId});

    /** 检查项目域名是否被使用 */
    const projectRecord = await Project.findOne({where: {domain}});
    if (projectRecord) throw new BaseError(500, "Project Created", {projectId: projectRecord.id});

    /** 开始构建项目 */
    // 新建Project表记录
    const project = await Project.create({domain});
    // 新建Admin表记录
    await Admin.create({userId: payload.user.userId, projectId: project.id});

    /** 初始化projectData */
    const projectData = projectMgr().initProject(project.id, name, domain)
    projectMgr().saveProject(project.id, projectData);

    return new SuccessResponse({projectId: project.id});
  })

/**
 * 修改项目数据
 */
post(router, "/edit")
  .middle(auth())
  .middle(adminp)
  .body<object>("Basic")
  .body<object>("SM")
  .body<object>("Module")
  .body("OnBoarding", Array, false)
  // .body<string>("projectId")
  .do(async ({Basic, SM, OnBoarding, Module, projectId}) => {
    // TODO: 对project进行合法验证
    // 不覆盖Tasks
    let data = {
      Basic, SM, Module, OnBoarding,
      Tasks: projectMgr().getProjectData(projectId).Tasks
    };
    await projectMgr().saveProject(projectId, data)
    return {}
  })

/**
 * create badge
 */
post(router, "/badge")
  .middle(auth())
  .middle(adminp)
  .body("name", String)
  .body("description", String)
  .body("url", String)
  .do(async ({name, description, url, projectId}) => {
    const contract = await getContractOf(projectId);
    if(!contract) throw new NotFoundError("Contract");
    const badge = await Badge.create({
      name,
      description,
      url: process.env["ENABLE_S3"] === "false" ? `${process.env["STATIC_PATH"]}/${url}` : url,
      projectId
    });

    const badgeCreate = contract.methods.createBadge(web3.utils.toBN(badge.id),`/api/badge/${badge.id}/detail`);
    const gasInNeed = await badgeCreate.estimateGas({from:account.address})
    const signedTx = await account.signTransaction({
      gas: gasInNeed.toString(),
      data: badgeCreate.encodeABI(),
      to: contract.options.address
    });
    web3.eth.sendSignedTransaction(signedTx.rawTransaction);
    return new BaseResponse({id: badge.id})
  })

/**
 * 缓存Discord消息
 */
post(router, "/cacheMessage")
  // .middle(auth())
  // .middle(adminp)
  .body<string>("messageId", String)
  .body<string>("channelId", String)
  .body<string>("guildId", String)
  .do(async ({messageId, channelId, guildId}) => {
    await pubSubMgr().publish(Channels.BuilderBotChannel, {
      messageId: messageId,
      channelId: channelId,
      guildId: guildId
    })
  })

async function contributionData(contri: Contribution) {
  return {
    id: contri.id,
    wallet_address: (await UserCard.findByPk(contri.userId)).address,
    submit_time: contri.submitTime,
    quest_status: trans(contri.status),
    content: contri.content,
    feed_back: contri.feedBack || ""
  }
}

function timestampToTime(timestamp) {

  let date = new Date(timestamp);

  let Y = date.getFullYear() + '-';

  let M = (date.getMonth() + 1 < 10 ? '0' + (date.getMonth() + 1) : date.getMonth() + 1) + '-';

  let D = date.getDate() + ' ';

  let h = date.getHours() + ':';

  let m = date.getMinutes() + ':';

  let s = date.getSeconds();

  return Y + M + D + h + m + s;

}

function trans(status: string) {
  if (status == null) return "unknown";
  let res;
  if (status == "processing") return "started"
  if (status == "submitted") res = "pending";
  else res = (status == "succeed" ? "accepted" : "rejected");
  return res;
}

// endregion

export default router;
