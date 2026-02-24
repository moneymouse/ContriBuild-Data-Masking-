import {get, post} from "./Core.router";
import {Router} from "express";
import {authMgr} from "../managers/AuthManager";
import {project, projectMgr} from "../managers/ProjectManager";
import {userMgr} from "../managers/UserManager";

const router = Router();

get(router, "/helloData")
  .do(async () => userMgr().signatureData);

post(router, "/login")
  // 可选参数：body：domain
  .middle(project(false))
  // TODO: 底层可以化简一下
  .body<string>("data", String)
  .body<string>("signature", String)
  .do(async ({data, signature, projectId}) => {

    const [user, created] = await userMgr().initUser(signature, data);
    const key = await authMgr().createKey(user);
    const userId = user.userId;

    const res = { key }
    if (projectId) {
      // 如果是created的，就不判断join直接返回false
      const isJoined = !created &&
        await projectMgr().isJoined(userId, projectId)
      res["project"] = {id: projectId, joined: isJoined}
    }

    return res;
  });

export default router;
