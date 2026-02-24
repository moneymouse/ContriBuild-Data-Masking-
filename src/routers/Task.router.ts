import {Router} from "express";
import {get, put} from "./Core.router";
import {auth} from "../managers/AuthManager";
import {project, projectMgr} from "../managers/ProjectManager";
import Task from "../models/Task.model";
import {getProject} from "../utils/ProjectUtil";
import {Op} from "sequelize";
import Participant from "../models/Participant.model";
import {BaseError, NotFoundError, RequireError, SuccessResponse} from "./utils/ResponseFactory";
import UserCard from "../models/User.model";
import Contribution from "../models/Contribution.model";
import {sequelize} from "../database";
import {Transaction} from "sequelize";
import Project from "../models/Project.model";
import {ProjectType, TaskType} from "../models/JSONModel/ProjectModel";
import {autoAudit} from "../app/Task/Audit";
import {reward} from "../app/Task/Reward";
import Badge from "../models/Badge.model";

const router: Router = Router();

/**
 *  Get All data about contributions: xp, rank and contribution records.
 *  @param {string} projectId - project id in snowflake.
 *  @param {string} JWT - jwt in header Authorization.
 *  @return {xp,rank,contributions}
 */
get(router, "/:projectId/contributions")
  .middle(auth())
  .middle(project(true))
  .do(async ({project, projectId, payload}) => {
    type TaskCounter = {
      id: string,
      count: number
    }
    const result: {
      xp?: number,
      rank?: {
        daily?: Array<{ address: string, xp: number }>,
      },
      badges?: string[],
      contributions?: Array<TaskCounter>
    } = {};

    // project data
    const projectData = await getProject(projectId);

    if (projectData?.Module.useLevel) {
      const participant = await Participant.findOne({
        where: {
          [Op.and]: {
            userId: payload.user.userId,
            projectId: projectId
          }
        }
      });
      const badges = await Badge.findAll({
        where:{
          projectId
        }
      })
      result.xp = participant?.xp;
      result.badges = badges.map(b=>b.id);
    }

    if (projectData?.Module.useRank.isUsed) {
      const participantsList = (await project.$get("users", {
        attributes: ["address"]
      }));

      const participantsListFormat = participantsList.map((e) => {
        return {xp: e.Participant.xp, address: e.address};
      });
      result.rank = {daily: participantsListFormat};
    }

    // Get tasks list, through Project instance.
    const tasks: Array<Task> = await project.$get("tasks");

    // Count took times of each task in this project
    result.contributions = [];
    await Promise.all(tasks.map(async (task) => {
      const count = await task.$count("hunters");
      result.contributions.push({
        id: task.id,
        count
      });
    }));
    return new SuccessResponse({result});
  });

/**
 *  The list of tasks the user take
 *  @returns Object
 */
get(router, "/:projectId/list")
  .middle(auth())
  .params("projectId", String)
  .do(async ({payload, projectId}) => {
    const user = await UserCard.findByPk(payload.user.userId);

    if (!user) throw new NotFoundError("User");

    const taskList = await user.$get("tasks", {where: {projectId}});

    const result = taskList.map((task) =>
      task.Contribution.getReturnData());

    return {result};
  });

/**
 *  Get Contributions Record By Task id
 *  @param {string} taskId - task id
 *  @param {string} key - JWT for auth()orization
 */
get(router, "/:taskId")
  .middle(auth())
  .params("taskId", String)
  .do(async ({payload, taskId}) => {
    const contribution = await Contribution.findOne({
      where: {taskId, userId: payload.user.userId}
    });

    if (!contribution) return {};

    // const submitted: boolean = contribution.status === "submitted";

    return contribution.getReturnData(true)
  });

/**
 *  Take task.
 *  @param {string} taskId - task id
 *  @param {string} key - JWT for auth()orization
 */
put(router, "/:taskId/took")
  .middle(auth())
  .params<string>("taskId", String)
  .require(async ({taskId}) => {
    const task = await Task.findByPk(taskId);
    if (!task.displayed) throw new NotFoundError("Task")
    return true;
  })
  .do(async ({taskId, payload}) => {
    const user = await UserCard.findByPk(payload.user.userId);

    const task = await Task.findByPk(taskId);
    if (!task) throw new NotFoundError("Task");

    if (await task.$has("hunters", user))
      throw new BaseError(500, "TASK HAS BEEN TAKEN.");

    await sequelize.transaction({
      isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE
    }, async (t) => {
      // 检查基本信息
      await projectMgr().checkTaskRestriction(
        task, user, {transaction: t});
      await Contribution.findOrCreate({
        where: {userId: user.userId, taskId: task.id},
        transaction: t
      })
    });
  });

/**
 *  提交任务.
 *  @param {string} taskId - task id
 *  @param {string} key - JWT for auth()orization
 *  @param {Object} content - submit content
 */
put(router, "/:taskId/submit")
  .middle(auth())
  .params<string>("taskId", String)
  .body("content", Object, true, {})
  .require(async ({taskId}) => {
    const task = await Task.findByPk(taskId);
    if (!task.displayed) throw new NotFoundError("Task")
    return true;
  }).do(async ({taskId, payload, content}) => {

  const user = await UserCard.findByPk(payload.user.userId);

  const task = await Task.findByPk(taskId as string);
  if (!task) throw new NotFoundError("Task");

  // 检查约束（开始时间结束时间、是否展示、等级限制）
  await projectMgr().checkTaskRestriction(task, user);

  const contribution = await Contribution.findOne({
    where: {[Op.and]: {userId: user.userId, taskId: task.id}}
  });
  contribution.submitTime = Date.now();
  contribution.content = content;
  contribution.status = "submitted";

  const [taskData, isAutoAudit, progresses] = await autoAudit(task, user, contribution);

  await contribution.save()

  if (isAutoAudit) {
    const passState = progresses.map(p => p.progress);
    // reduce to check all task pass or not;
    if (!passState.reduce((res, cur) => res && (cur >= 1), true))
      throw new BaseError(401, "Audit Not Pass", {passState});

    const project = await task.$get("project");
    await reward({
      project,
      xp: (taskData as TaskType).reward.xp,
      badgeId: (taskData as TaskType).reward.badge
    }, user, task);
  }
});

/**
 *  检测任务.
 *  @param {string} taskId - task id
 *  @param {string} key - JWT for auth()
 */

get(router, "/:taskId/check")
  .middle(auth())
  .params("taskId", String)
  .do(async ({taskId, payload}) => {
    const user = await UserCard.findByPk(payload.user.userId);

    const task = await Task.findByPk(taskId as string);
    if (!task) throw new NotFoundError("Task");

    // 检查约束（开始时间结束时间、是否展示、等级限制）
    await projectMgr().checkTaskRestriction(task, user);

    const [_, isAutoAudit, progresses] = await autoAudit(task, user);
    const passState = progresses.map(p => p.progress);

    return isAutoAudit ? {passState, progresses} : {};
  });

export default router;
