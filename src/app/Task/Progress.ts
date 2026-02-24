import Task from "../../models/Task.model";
import {AuditType, DetailType, TaskDetail, TaskType} from "../../models/JSONModel/ProjectModel";
import {BaseError, NotFoundError} from "../../routers/utils/ResponseFactory";
import UserCard from "../../models/User.model";
import Contribution from "../../models/Contribution.model";
import Sequelize, {Op} from "sequelize";
import {projectMgr} from "../../managers/ProjectManager";
import ProgressRecord from "../../models/Progress.model";
import {audit} from "./Audit";

/**
 * 根据任务Id，找到ProjectData，并根据ProjectData的审核方式，审核任务是否通过。
 * 若超时将会被判定为不通过。
 * @return {{
 * progressRecord: ProgressRecord<T>,
 * task: TaskType,
 * subTask: TaskDetail<T>
 *   }[]} - [是否为自动审核任务(若为自动审核任务，该项为任务data)，是否通过]
 **/
export async function getProgresses<T extends DetailType>(
  type: T, userId: string, includeFinished = false) {
  const where: any = {userId, type};
  if (!includeFinished) where.progress = {[Sequelize.Op.lt]: 1};

  const pRecords = await ProgressRecord<T>.findAll({
    where, include: [Task]
  })
  return pRecords.map(pr => {
    const task = projectMgr().getTask(pr.task);
    if (!task) return null
    // @ts-ignore
    const subTask = task.detail[pr.index] as TaskDetail<T>;
    return { progressRecord: pr, task, subTask }
  }).filter(r => !!r && r.progressRecord.type == r.subTask.type);
}
