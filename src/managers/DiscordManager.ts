import dotenv from "dotenv";
import axios from "axios";
import {BaseManager, getManager, manager} from "./ManagerContext";
import {BaseError, ExistError, NotFoundError} from "../routers/utils/ResponseFactory";
import UserCard from "../models/User.model";
import DiscordCard from "../models/Discord.model";
import {limitRequestMgr, LimitType} from "./RedisManager";
import BotMessageReactRecord from "../models/BotMessageReactRecord";

dotenv.config();

const DiscordAPI = "https://discord.com/api/v10";

export function discordMgr() {
  return getManager(DiscordManager)
}

class DiscordMissingError extends BaseError {
  constructor() {
    super(800, "Discord Missing Error");
  }
}


@manager
export class DiscordManager extends BaseManager {

  // region Token部分

  /**
   * 获取AccessToken
   */
  public async getAccessToken(code: string) {
    type ResData = {
      access_token: string,
      refresh_token: string,
      scope: string,
      token_type: string,
      expires_in: number
    }
    // TODO: 提取一部分到ENV？
    const clientId = "977054857800347688"; // 977054857800347688
    const clientSecret = process.env["DISCORD"];
    const redirectUrl = process.env["REDIRECT_DISCORD"];
    const url = `${DiscordAPI}/oauth2/token`;
    const dataReq = `client_id=${clientId}&client_secret=${clientSecret}&grant_type=authorization_code&code=${code}&redirect_uri=${redirectUrl}`
    const {data} = await axios.post<ResData>(url, dataReq, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    return data;
  }

  /**
   * 刷新AccessToken
   * */
  public async refreshAccessToken(discord: DiscordCard) {
    type ResData = {
      access_token: string,
      refresh_token: string,
      scope: string,
      token_type: string,
      expires_in: number
    }
    const clientId = "977054857800347688"; // 977054857800347688
    const clientSecret = process.env["DISCORD"];
    const url = `${DiscordAPI}/oauth2/token`;
    const dataReq = `client_id=${clientId}&client_secret=${clientSecret}&refresh_token=${discord.refresh}&grant_type=refresh_token}`
    const {data} = await axios.post<ResData>(url, dataReq, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    return data;
  }

  /**
   * 获取AccessToken
   */
  // public async getAccess(code: string) {
  //   type ResData = {
  //     access_token: string,
  //     refresh_token: string,
  //     scope: string,
  //     token_type: string
  //   }
  //   // TODO: 提取一部分到ENV？
  //   const clientId = "977054857800347688"; // 977054857800347688
  //   const clientSecret = process.env["DISCORD"];
  //   const redirectUrl = process.env["REDIRECT_DISCORD"];
  //   const url = `${DiscordAPI}/oauth2/token`;
  //   const dataReq = `client_id=${clientId}&client_secret=${clientSecret}&grant_type=authorization_code&code=${code}&redirect_uri=${redirectUrl}`
  //   const {data} = await axios.post<ResData>(url, dataReq, {
  //     headers: {
  //       'Content-Type': 'application/x-www-form-urlencoded'
  //     }
  //   });
  //   return data;
  // }

  // endregion

  // region Discord数据获取

  /**
   * 获取Discord
   */
  public async getDiscord(user: Partial<UserCard>, throw_ = true) {
    const res = await DiscordCard.findOne({where: {userId: user.userId}})
    if (!res && throw_) throw new NotFoundError("Discord");
    return res;
  }


  /**
   * 获取Discord，如果没有找到，抛出800错误
   */
  public async findDiscord(user: Partial<UserCard>) {
    const res = await DiscordCard.findOne({where: {userId: user.userId}})
    if (!res) throw new DiscordMissingError();
    return res;
  }

  /**
   * 通过ID获取Discord
   */
  public async getDiscordById(id: string, throw_ = true) {
    const res = await DiscordCard.findByPk(id);
    if (!res && throw_) throw new NotFoundError("Discord");
    return res;
  }

  /**
   * 获取Discord用户数据（使用AccessToken）
   */
  public async getInfo(access: string) {
    type ResData = {
      id: string
      username: string
      email: string
    };
    const url = `${DiscordAPI}/users/@me`;
    const {data} = await axios.get<ResData>(url, {
      headers: {Authorization: `Bearer ${access}`}
    })
    return data;
  }

  /**
   * 检查是否关注指定Discord
   */
  public async verifyJoin(access: string, targetDiscordId: string) {
    type ResData = { id: string }[]
    const lists  = await limitRequestMgr().limitRequest<ResData>(
        LimitType.DiscordVerifyJoinRequest, access, 5,
        async () => {
          const url = `${DiscordAPI}/users/@me/guilds`;
          const {data} = await axios.get<ResData>(url, {
            headers: {Authorization: `Bearer ${access}`}
          });
          return data
        });
    const index = lists.findIndex((e) => {
      return e.id === targetDiscordId.toString();
    });
    return index !== -1;
  }

  /**
   * 判断用户是否获得特定的Role（身份组）
   */
  public async verifyGainRole(access: string, guildId: string, roleId: string) {
    type ResData = { roles: string[] }
    const res  = await limitRequestMgr().limitRequest<ResData>(
        LimitType.DiscordVerifyGainRole, access, 5,
        async () => {
          const url = `${DiscordAPI}/users/@me/guilds/${guildId}/member`;
          const {data} = await axios.get<ResData>(url, {
            headers: {Authorization: `Bearer ${access}`}
          });
          return data
        }
    )
    return res.roles.includes(roleId);
  }

  /**
   * 判断用户是否在指定频道的指定消息上React表情
   */
  public async verifyReact(discordId: string, channelId: string, messageId: string) {
    // type reaction = { me: boolean }
    // type ResData = { reactions: reaction[] }
    // const url = `${DiscordAPI}/channels/${channelId}/messages/${messageId}`;
    // const {data} = await axios.get<ResData>(url, {
    //   headers: {Authorization: `Bearer ${access}`}
    // });
    // for (const reaction of data.reactions) {
    //   if (reaction.me) {
    //     return true;
    //   }
    // }
    // return false;
    // const uId = (await this.getInfo(access)).id
    const res = await BotMessageReactRecord.findAll({
      where: { messageId, channelId, discordId}
    })
    return res?.length > 0
    // const res= await BotMessageReactRecord.findAll({where:  { messageId, channelId: channelId, discordUserId: uId}})
    // return !(res == undefined || res.length == 0);
  }

  /**
   * 根据invite_code获取guild_id
   * @returns {id: guild id, name: guild name}
   */
  public async getGuildInfoByInviteCode(inviteCode: string){
    type ResData = {
      guild: { id: string, name: string }
    }
    const url = `${DiscordAPI}/invites/${inviteCode}`;
    const {data} = await axios.get<ResData>(url, {});
    return data.guild;
  }
  // endregion

  // region 业务操作

  /**
   * 设置用户推特
   */
  public async setDiscord(user: Partial<UserCard>, code: string) {
    // 检查用户是否已经绑定过Discord
    let discord = await this.getDiscord(user, false);
    if (discord) throw new ExistError("User Discord");

    const access = await this.getAccessToken(code);
    const {id, username} = await this.getInfo(access.access_token);

    const discordObj = {
      discordName: username,
      discordToken: access.access_token,
      userId: user.userId,
      refresh: access.refresh_token,
      expireTime: access.expires_in * 1000 + Date.now()
    }

    // 检查当前Discord是否被其他用户绑定
    discord = await this.getDiscordById(id, false);
    if (discord) {
      const dUser = await UserCard.findByPk(discord.userId);
      if (dUser) throw new ExistError("Discord", {address: dUser.address});
      Object.assign(discord, discordObj);
      await discord.save();
    } else
      discord = await DiscordCard.create({
        id, ...discordObj
      })

    return discord
  }

  /**
   * 删除推特
   */
  public async deleteDiscord(user: Partial<UserCard>) {
    const discord = await this.getDiscord(user);
    await discord.destroy();
  }

  // endregion

}
