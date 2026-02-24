import {Router} from "express";
import {get, post} from "./Core.router";
import {auth} from "../managers/AuthManager";
import {project, projectMgr} from "../managers/ProjectManager";
import {formMgr} from "../managers/FormManager";
import {SuccessResponse} from "./utils/ResponseFactory";

const router: Router = Router();

/**
 * 接收来自Tally的hook的表单数据
 */
post(router, "/receive")
    .body<object>("data", Object, false)
    .do(async ({data}) => {
        await formMgr().processReceiveData(data);
    })


get(router, "/verify")
    .middle(auth())
    .middle(project(true))
    .do(async ({ payload,projectId}) => {
      // return {submit: true}
      return formMgr().getFromStatusById(payload.user.address + projectId);
    })

get(router, "/generate")
    .middle(auth())
    .middle(project(true))
    .do(async ({projectId, payload}) => {
        //根据address + projectId，使用md5加密算法生成formId，并取16位
        const s = formMgr().generateFormId(payload.user.address+projectId);
        return { formId: s};
    })
export default router;
