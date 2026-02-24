import {get, post} from "./Core.router";
import {Router} from "express";
import {project, projectMgr} from "../managers/ProjectManager";
import {auth, authMgr} from "../managers/AuthManager";
import {AuthError, BaseError} from "./utils/ResponseFactory";
import Task from "../models/Task.model";
import {Op} from "sequelize";
import {downloadFileName} from "../utils/FileUtils";
import app from "../app";
import Project from "../models/Project.model";

const router = Router();

/**
 * 获取项目详细数据
 */
get(router, "/:domain")
  .middle(auth(false))
  .middle(project())
  // 进入的页面类型
  .query<"app" | "public" | "personal">("page", String, true, "app")
  .do(async ({page, payload, projectId}) => {
    const rawRes = projectMgr().getProjectData(projectId);

    const userId = payload?.user?.userId;
    const isJoined = userId && await projectMgr().isJoined(userId, projectId);

    const tmpTasks = await Task.findAll({ where: {
        [Op.and]: { projectId, displayed: true }
      }})
    const Tasks = tmpTasks
      .map(tt => rawRes.Tasks.find(t => t.id == tt.id))
      .filter(tt => !!tt); // 除去空项

    // 如果已经Join了，返回全量数据
    if (isJoined) return {result: {...rawRes, Tasks}}

    // 如果没登录，不返回Task
    if (!userId) return {result: {...rawRes, Tasks: []}}

    // 如果登陆了但没有Join，而且当前处于app页面，不返回Task
    if (page == "app") return {result: {...rawRes, Tasks: []}}

    // 如果没有Join，而且当前不处于app页面，报错重定向
    throw new BaseError(403, "Project not joined", {redirect: "app"})
  })

/**
 * 判断是否加入指定项目
 */
get(router, "/join/:projectId")
  .middle(auth())
  .middle(project())
  .do(async ({payload, projectId}) => {
    const userId = payload.user.userId;
    return {
      result: await projectMgr().isJoined(userId, projectId)
    }
  })

/**
 * 加入指定项目
 */
post(router, "/join/:projectId")
  .middle(auth())
  .middle(project())
  .body<string>("txHash", String, true)
  .body<number>("timestamp", Number, true)
  .body<string>("signature", String, true)
  .do(async ({payload, projectId, txHash, timestamp, signature}) => {
    await projectMgr().joinProject(payload.user, projectId, txHash, timestamp, signature)
  })

/**
 * 判断是否为有效域名
 */
get(router, "/validate/:domain")
  .params<string>("domain", String)
  .do(async ({ domain }) => {
    // 判断是否重复
    const projectRecord = await Project.findOne({where: {domain}});
    return { result: !projectRecord }  // 未重复
  })

export default router;
