import {authMgr} from "./AuthManager";
import UserCard from "../models/User.model";
import {BaseManager, getManager, manager} from "./ManagerContext";
import {NotFoundError} from "../routers/utils/ResponseFactory";
import {Constructor} from "../utils/TypeUtils";
import DiscordCard from "../models/Discord.model";

export function userMgr() {
  return getManager(UserManager)
}

@manager
export class UserManager extends BaseManager {

  public get signatureData() {
    return "Please sign this word to authenticate you're the owner."
  }

  public initUser(signature: string, data: string): Promise<[UserCard, boolean]>
  public initUser(address: string): Promise<[UserCard, boolean]>
  public async initUser(signatureOrAddress: string, data?: string) {
    const address = data ?
        authMgr().getAddress(signatureOrAddress, data) :
        signatureOrAddress
    return await UserCard.findOrCreate({where: {address}});
  }

  // public getUser(userId: string): Promise<UserCard>
  // public getUser(user: Partial<UserCard>): Promise<UserCard>
  public getUser(userId: string, include?: Constructor[]): Promise<UserCard>
  public getUser(user: Partial<UserCard>, include?: Constructor[]): Promise<UserCard>
  public async getUser(userOrId: Partial<UserCard> | string, include = []) {
    const userId = typeof userOrId == "string" ?
        userOrId : userOrId.userId;
    const user = await UserCard.findByPk(userId, {include});
    if (!user) throw new NotFoundError("User");
    return user;
  }

  public async getUserIdByDiscord(discordId: string): Promise<string>{
    if (!discordId) return
    const discordCard = await DiscordCard.findOne({where: {id: discordId}});
    return discordCard?.userId
  }
}
