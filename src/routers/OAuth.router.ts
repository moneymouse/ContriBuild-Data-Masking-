import {del, get, post, put} from "./Core.router";
import {Router} from "express";
import {auth, authMgr} from "../managers/AuthManager";
import {project, projectMgr} from "../managers/ProjectManager";
import {userMgr} from "../managers/UserManager";
import {twitterMgr} from "../managers/TwitterManager";
import {discordMgr} from "../managers/DiscordManager";
import TwitterCard from "../models/Twitter.model";
import DiscordCard from "../models/Discord.model";

export const twitterRouter = Router();
export const discordRouter = Router();

// region 推特

/**
 * 获取推特数据
 */
get(twitterRouter, "/@me")
    .middle(auth())
    .do(async ({payload}) => {
        const user = await userMgr().getUser(payload.user, [TwitterCard]);
        return user.twitter ? {
            twitterId: user.twitter.id,
            twitterName: user.twitter.twitterName
        } : {};
    })

/**
 * 请求推特RequestToken
 * @deprecated 使用login
 */
get(twitterRouter, "/requestToken")
    .middle(auth())
    .do(async ({payload}) => {
        const user = await userMgr().getUser(payload.user);
        const [token,] = await twitterMgr().getRequestToken(user.address);
        return {token}
    })

/**
 * V2 指定接口 - 代替 requestToken
 * 返回跳转链接。
 * */
get(twitterRouter, "/login")
    .middle(auth())
    .do(async ({payload}) => {
      return {
        redirectURL: twitterMgr().getRequestURL(payload.user.userId)
      };
    })

/**
 * 设置用户推特
 * query中 state = userId
 */
put(twitterRouter, "/:token")
    .middle(auth())
    .params<string>("token", String)
    .do(async ({payload, token}) => {
        const twitter = await twitterMgr().setTwitterV2(payload.user.userId, token);
        return twitter ? {
            twitterId: twitter.id,
            twitterName: twitter.twitterName
        } : {};
    })
/**
 * 断开推特链接
 */
del(twitterRouter, "/disconnect")
    .middle(auth())
    .do(async ({payload}) => {
        await twitterMgr().deleteTwitter(payload.user);
    })

/**
 * 检查是否关注某项目推特
 */
get(twitterRouter, "/followStatus/:projectId")
    .middle(auth())
    .middle(project())
    .do(async ({payload, projectId}) => {
        const uTwitter = await twitterMgr().getTwitter(payload.user);

        // TODO: 获取Project的推特相关数据
        const project = projectMgr().getProjectData(projectId);
        const tTwitterId = project.SM.twitter.id;

        // return {result: true};

        return {
            result: await twitterMgr().verifyFollow(uTwitter.twitterToken, uTwitter.twitterSecret, tTwitterId)
        }
    })

/**
 * 通过screen_name获取id_str
 */
get(twitterRouter, "/idStr/:screenName")
    .middle(auth())
    .params<string>("screenName", String)
    .do(async ({payload, screenName}) => {
        // const uTwitter = await twitterMgr().getTwitter(payload.user);
        // TODO: 使用官方Twitter Secret
        return {
            result: await twitterMgr().getTwitterIdByScreenNameV2(screenName)
        }
    })

// endregion

// region Discord

/**
 * 获取Discord数据
 */
get(discordRouter, "/@me")
    .middle(auth())
    .do(async ({payload}) => {
        const user = await userMgr().getUser(payload.user, [DiscordCard]);
        return user.discord ? {
            discordId: user.discord.id,
            discordName: user.discord.discordName
        } : {};
    })

/**
 * 设置用户Discord
 */
put(discordRouter, "/:code")
    .middle(auth())
    .params<string>("code", String)
    .do(async ({payload, code}) => {
        const discord = await discordMgr().setDiscord(payload.user, code);
        return discord ? {
            discordId: discord.id,
            discordName: discord.discordName
        } : {};
    })

/**
 * 断开Discord链接
 */
del(discordRouter, "/disconnect")
    .middle(auth())
    .do(async ({payload}) => {
        await discordMgr().deleteDiscord(payload.user);
    })

/**
 * 检查是否关注某项目Discord
 */
get(discordRouter, "/joinStatus/:projectId")
    .middle(auth())
    .middle(project())
    .do(async ({payload, projectId}) => {
        const uDiscord = await discordMgr().getDiscord(payload.user);

        // TODO: 获取Project的Discord相关数据
        const project = projectMgr().getProjectData(projectId);
        const tDiscordId = project.SM.discord.id;

        // return {result: true};

        return {
            result: await discordMgr().verifyJoin(uDiscord.discordToken, tDiscordId)
        }
    })

/**
 * 通过邀请码获得guildId
 */
get(discordRouter, "/guild/:inviteCode")
    .middle(auth())
    .params<string>("inviteCode", String)
    .do(async ({payload, inviteCode}) => {
        return await discordMgr().getGuildInfoByInviteCode(inviteCode)
    })


// endregion
