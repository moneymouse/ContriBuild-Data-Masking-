import Task from "../../models/Task.model";
import {
  AuditType,
  DetailType,
  OnBoarding,
  OnBoardType,
  ProjectType, SubTaskProgress,
  TaskDetail,
  TaskType
} from "../../models/JSONModel/ProjectModel";
import {AuthError, BaseError, NotFoundError} from "../../routers/utils/ResponseFactory";
import UserCard from "../../models/User.model";
import Contribution from "../../models/Contribution.model";
import {Op} from "sequelize";
import {projectMgr} from "../../managers/ProjectManager";
import ProgressRecord from "../../models/Progress.model";
import crypto from "crypto";
import {DataPayloadFuncRegister, PayloadFunc} from "../BaseRegister";

// region 构造

// type AuditFunc<D extends DetailType = any> =
//     (detail: TaskDetail<D>, user: UserCard)
//         => Promise<{result: boolean | number, args?: any[]}>;
// const AuditFuncs = new Map<DetailType, AuditFunc>();

export type AuditParams<T extends DetailType = DetailType> = {
  data: TaskDetail<T>
  user: UserCard
  index?: number
  taskId?: string
  progress?: ProgressRecord<T>
}
export type AuditResult = Promise<{result: boolean | number, args?: any[]}>

class AuditRegister extends DataPayloadFuncRegister<
  DetailType, AuditParams, AuditResult> {

  // @ts-ignore
  protected wrapper<T extends DetailType>(
    func: (params: AuditParams<T>) => AuditResult, type: T) {
    return async ({data, user, index, taskId}: AuditParams<T>): Promise<SubTaskProgress<T>> => {

      let progress: number, payload
      if (!func) progress = 1; // 没有则不计入内
      else {
        if (taskId) { // 如果没有taskId，就是测试代码
          const {userId} = user;
          let pRecord = await ProgressRecord<T>.findOne({
            where: { userId, taskId, index }
          })
          // 防止重复判断，可能要去掉
          if (pRecord?.progress >= 1) progress = 1;
          else {
            pRecord = await this.doAudit(
              func, data, user, index, taskId, pRecord);
            progress = pRecord.progress;
            payload = pRecord.payload;
          }
        } else {
          const {result} = await func({ data, user });
          progress = typeof result == "number" ? result : (result ? 1 : 0);
        }
      }
      return { type: data.type, progress, payload };
    };
  }
  private async doAudit<T extends DetailType>(
    func: (params: AuditParams<T>) => AuditResult,
    data: TaskDetail<T>, user: UserCard, index: number,
    taskId: string, pRecord: ProgressRecord<T>) {

    const {userId} = user, {type} = data;
    const {result, args} = await func({
      data, user, index, taskId, progress: pRecord
    });
    const progress = typeof result == "number" ? result : (result ? 1 : 0);

    // 使用args，构造签名，来校验是否重复audit
    args.unshift(taskId, index); // 加上taskId和index
    const signature = args.reduce(
      (pre, cur) => crypto.createHash("sha256")
        .update(pre + "," + cur).digest("hex"), ""
    );

    // 仅用于检测签名的progress
    const tmpRecord = await ProgressRecord<T>
      .findOne({where: {signature}});
    if (tmpRecord && tmpRecord.userId !== userId)
      // 签名（由社交账号的任务唯一确定）找到的进度的userId 与 当前用户操作的id不一致
      // 用户换了一个address钱包来验证同一个社交账号的任务
      throw new AuthError({
        error: "Illegal operation: use same social media account to verify different address."
      })

    // 构建progress（如果没有则创建）
    pRecord ||= await ProgressRecord<T>.create({
      userId, taskId, index, type
    })
    pRecord.progress = progress;
    pRecord.signature = signature; // 换绑之后，将signature进行更新

    await pRecord.save();

    return pRecord;
  }
}
export const audit = new AuditRegister();

// export function addAudit<D extends DetailType>(
//     type: D, func: AuditFunc<D>) {
//   AuditFuncs.set(type, func);
// }
//
// export function audit<D extends DetailType>(
//     type: D, index?: number, taskId?: string) {
//   return async (payload: TaskDetail<D>, user: UserCard) => {
//     const auditFunc = AuditFuncs.get(type);
//     if (!auditFunc) return 1; // 没有则不计入内
//
//     const {result, args} = await auditFunc(payload, user);
//     const progress = typeof result == "number" ? result : (result ? 1 : 0);
//
//     if (taskId) { // 如果没有taskId，就是测试代码
//       // 使用args来校验是否重复audit
//       args.unshift(taskId);
//       args.unshift(index); //加上index
//       const signature = args.reduce(
//           (pre, cur) => crypto.createHash("sha256")
//               .update(pre + "," + cur).digest("hex"), ""
//       );
//       // const [aRecord, created] = await AuditRecord.findOrCreate({
//       //   where: { signature }
//       // });
//       // await ProgressRecord.findOne({ where: { signature }})
//       //
//       //
//       // // 换绑了钱包，违规操作
//       // if (!created && aRecord.userId !== user.userId)
//       //   throw new AuthError({error: "Illegal operation: use same social media account to verify different address."})
//       //
//       // aRecord.userId = user.userId;
//       const progressRecord = await ProgressRecord.findOne(
//         { where: { signature }});
//       if (progressRecord && progressRecord.userId !== user.userId) {
//         //签名（由社交账号的任务唯一确定）找到的进度的userId 与 当前用户操作的id不一致
//         //用户换了一个address钱包来验证同一个社交账号的任务
//         throw new AuthError({error: "Illegal operation: use same social media account to verify different address."})
//       }
//
//       //如果换绑社交帐号，progressRecord记录会为空
//
//       // 构建progress
//       const [pRecord, _] = await ProgressRecord.findOrCreate({
//         where: { userId: user.userId, taskId, index  }
//       })
//       pRecord.progress = progress;
//       pRecord.signature = signature; //换绑之后，将signature进行更新
//       // await aRecord.save();
//       await pRecord.save();
//     }
//     return progress;
//   };
// }

/**
 * 根据任务Id，找到ProjectData，并根据ProjectData的审核方式，审核任务是否通过。
 * 若超时将会被判定为不通过。
 * @return [TaskType,bool,bool] - [是否为自动审核任务(若为自动审核任务，该项为任务data)，是否通过]
 **/
export async function autoAudit(
  task: Task, user: UserCard, contribution?: Contribution):
  Promise<[TaskType, boolean, SubTaskProgress[], Contribution]> {
  if (!task) throw new NotFoundError("Task");

  const taskData = projectMgr().getTask(task);
  if (!taskData) throw new NotFoundError("Task");

  // 检查重复
  contribution ||= await Contribution.findOne({
    where: { [Op.and]: { userId: user.userId, taskId: task.id } }
  });
  if (!taskData)
    throw new NotFoundError("Contribution");
  if (contribution.status === "succeed")
    throw new BaseError(500, "Task Submitted");

  // 检查时间
  // flexTime是弹性时间，createdAt是领取时间，flexTime + createdAt是截止日期
  if (taskData.flexTime &&
    contribution.createdAt + taskData.flexTime < Date.now())
    throw new BaseError(604, "Task is over");

  // 检查审核类型
  // if (taskData.auditType != AuditType.Auto)
  //   return [taskData, false, [true]];

  const isAutoAudit = taskData.auditType == AuditType.Auto;

  const detail = taskData.detail.filter(d => d.type != DetailType.Content);
  // const progresses = isAutoAudit ? [] : detail.map(() => 0);
  // if (isAutoAudit)
  //   for (let i = 0; i < detail.length; i++) {
  //     const data = detail[i];
  //     progresses.push(await audit.do(data.type, {
  //       data, user, index: i, taskId: task.id
  //     }))
  //   }

  const progresses = isAutoAudit ? await Promise.all(
    // 迭代对每一项子任务进行检查
    detail.map(async (subTask, i) =>
      audit.do(subTask.type, {
        data: subTask, user, index: i, taskId: task.id
      }) as Promise<SubTaskProgress>
    )
  ) : detail.map(d => ({
    type: d.type, progress: 0
  } as SubTaskProgress));

  // 递归统计子任务审核情况
  return [taskData, isAutoAudit, progresses, contribution];
}

// endregion

// region 审核OnBoarding

export type OnBoardParams<T extends OnBoardType = OnBoardType> = {
  data: OnBoarding<T>
  user: UserCard
  project: ProjectType
}

class OnBoardingRegister extends DataPayloadFuncRegister<
  OnBoardType, OnBoardParams, Promise<boolean>> {}
export const onBoarding = new OnBoardingRegister();
//
// export function addOnBoardingAudit<D extends OnBoardType>(
//     type: D , func: AuditOnBoardingFunc<D>) {
//   AuditOnBoardingFuncs.set(type, func);
// }
//
// export function auditOnBoarding<D extends OnBoardType>(type: D) {
//   return async (payload: OnBoarding<D>, user: UserCard, projectData?: ProjectType) => {
//     const auditFunc = AuditOnBoardingFuncs.get(type);
//     if (!auditFunc) return true; // 没有默认为通过
//     const {result} = await auditFunc(payload, user, projectData);
//     return typeof result == "boolean" ? result : false;
//   }
// }

// region

import "./SubTaskAudits"
