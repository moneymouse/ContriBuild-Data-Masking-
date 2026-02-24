import {BaseManager, getManager, manager} from "./ManagerContext";
import {md5_16} from "../utils/SecurityUtils";
import {cacheMgr} from "./CacheManager";


export const FromId = "form_id"

export function formMgr() {
    return getManager(FormManager)
}

@manager
export class FormManager extends BaseManager {
    /**
     * 处理从Tally接到的表单数据
     */
    public async processReceiveData(data: object){
        // 从表单数据中获取FormId
        // @ts-ignore
        const fromId: string = data.fields[0].value;
        // 存入缓存
        await cacheMgr().set(FromId, fromId, Date.now());
    }

    /**
     * 判断表单是否已经提交
     */
    public async getFromStatusById( addressAndProjectId: string) {
        // formId是加密后的address
        const formId = md5_16(addressAndProjectId);
        const resFromCache = await cacheMgr().get(FromId, formId);
        return { submit: !!resFromCache };
    }

    /**
     * md5算法生成表单id(16位)
     */
    public generateFormId(addressAndProjectId: string){
        return md5_16(addressAndProjectId);
    }
}


/**
 * 接收到的数据的JSON示例
 * {
 *     "eventId": "bd659476-d22d-4919-ae80-9d3e5bfbb60d",
 *     "eventType": "FORM_RESPONSE",
 *     "createdAt": "2022-07-27T02:04:40.872Z",
 *     "data": {
 *         "responseId": "NpLrLB",
 *         "submissionId": "NpLrLB",
 *         "respondentId": "nWWNVN",
 *         "formId": "3lbVEk",
 *         "formName": "this is a test",
 *         "createdAt": "2022-07-27T02:04:40.000Z",
 *         "fields": [
 *             {
 *                 "key": "question_wooKP5",
 *                 "label": "this is form ID",
 *                 "type": "INPUT_TEXT",
 *                 "value": "4324"
 *             },
 *             {
 *                 "key": "question_nGLXGQ",
 */
