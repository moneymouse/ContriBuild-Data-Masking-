import oauth from "oauth";
import dotenv from "dotenv";
import {BaseManager, getManager, manager} from "./ManagerContext";
import {cacheMgr} from "./CacheManager";
import {BaseError, ExistError, NotFoundError, TwitterExpired} from "../routers/utils/ResponseFactory";
import TwitterCard from "../models/Twitter.model";
import UserCard from "../models/User.model";
import {limitRequestMgr, LimitType} from "./RedisManager";
import {auth, Client} from "twitter-api-sdk";
import {UnPromise} from "../utils/PromiseUtils";


dotenv.config();

const TwitterConsumerKey = process.env["CONSUMER_KEY"];
const TwitterCallback = process.env["REDIRECT_TWITTER"];
const TwitterConsumerSecret = process.env["CONSUMER_SECRET"];

const consumer = new oauth.OAuth(
  "https://twitter.com/oauth/request_token",
  "https://twitter.com/oauth/access_token",
  TwitterConsumerKey, TwitterConsumerSecret,
  "1.0A", TwitterCallback, "HMAC-SHA1");

const RequestSecretKey = "twitter_secret"

class TwitterError extends BaseError {
  constructor(payload: any) {
    super(403, "Twitter Error", payload);
  }
}

class TwitterLimitError extends BaseError {
  constructor(payload: any) {
    super(429, "Twitter Request Too Many", payload);
  }
}


class TwitterMissingError extends BaseError {
  constructor() {
    super(700, "Twitter Missing Error");
  }
}



/*
class TwitterResponseError extends Error {
    constructor(status, statusText, headers, error) {
        super();
        this.status = status;
        this.statusText = statusText;
        this.headers = Object.fromEntries(headers);
        this.error = error;
    }
}
 */

async function TryCatchDecorator(f: Function) {
  try {
    await f()
  } catch (e) {
    // @ts-ignore
    if (e.error && e.status == 429){
      throw new TwitterLimitError("")
    }
  }
}


export function twitterMgr() {
  return getManager(TwitterManager)
}

const BearToken = "AAAAAAAAAAAAAAAAAAAAAEDDVAEAAAAA%2BqnEsMxbSSWlAzu5BJSmSQHsY1Q%3DUiQHLlq0XHQUe4fxojDvWdWaG8X9cPFtz5ir5kYFB1waVr53r1"

@manager
export class TwitterManager extends BaseManager {

  private twitterClient: Client = new Client(BearToken);

  // region AuthClient

  private authClients: {[T: string]: auth.OAuth2User} = {};

  public authClient(userId: string, destroy = false) {
    if (!this.authClients[userId]) {
      if (destroy) {
        TwitterCard.destroy({where: {userId}}).then();
        throw new TwitterExpired({userId});
      } else
        throw new NotFoundError("Auth Client");
    }
    return this.authClients[userId];
  }
  private createAuthClient(userId: string) {
    return this.authClients[userId] = new auth.OAuth2User({
      client_id: process.env.CLIENT_ID as string,
      client_secret: process.env.CLIENT_SECRET as string,
      callback: process.env["REDIRECT_TWITTER"] as string,
      scopes: [
        "tweet.read", "tweet.write", "tweet.moderate.write", "users.read",
        "follows.read", "follows.write", "offline.access",
        "space.read", "mute.read", "mute.write", "like.read",
        "like.write", "list.read", "list.write", "block.read",
        "block.write", "bookmark.read", "bookmark.write"
      ]
    });
  }

  // endregion

  // region Token部分

  /**
   * 获取RequestToken
   */
  public getRequestToken(address: string) {
    return new Promise<string[]>((resolve, reject) => {
      consumer.getOAuthRequestToken(
        async (err: any, token: string, secret: string) => {
          if (err) reject(new TwitterError(err));
          else {
            await cacheMgr().set(RequestSecretKey, address, secret);
            resolve([token, secret]);
          }
        })
    })
  }

  /**
   * V2 特性，直接generate authorized url
   * 将userId作为state传递
   * 回调时query中的state值为userId。
   * */
  public getRequestURL(userId: string) {
    const client = this.createAuthClient(userId);
    return client.generateAuthURL({
      state: userId,
      code_challenge_method: "s256"
    });
  }

  /**
   * 获取AccessToken
   */
  public getAccessToken(token: string, verifier: string, secret: string) {
    return new Promise<string[]>((resolve, reject) => {
      consumer.getOAuthAccessToken(token, secret, verifier,
        (err: string, accessToken: string, accessSecret: string) => {
          if (err) reject(new TwitterError(err));
          else resolve([accessToken, accessSecret])
        });
    })
  }

  // endregion

  // region 推特数据获取

  /**
   * 获取推特
   */
  public async getTwitter(user: Partial<UserCard>, throw_ = true) {
    const res = await TwitterCard.findOne({where: {userId: user.userId}})
    if (!res && throw_) throw new NotFoundError("Twitter");
    return res;
  }

  /**
   * 获取推特，如果没有获取到就抛出700异常
   */
  public async findTwitter(user: Partial<UserCard>): Promise<TwitterCard> {
    const res = await TwitterCard.findOne({where: {userId: user.userId}})
    if (!res) throw new TwitterMissingError();
    return res;
  }

  /**
   * 通过ID获取推特
   */
  public async getTwitterById(id: string, throw_ = true) {
    const res = await TwitterCard.findByPk(id)
    if (!res && throw_) throw new NotFoundError("Twitter");
    return res;
  }

  /**
   * 获取推特用户数据（使用AccessToken）
   */
  public getInfo(token: string, secret: string) {
    return new Promise<[string, string]>((resolve, reject) => {
      consumer.get('https://api.twitter.com/1.1/account/verify_credentials.json',
        token, secret, (err: string, response: string) => {
          if (err) reject(new TwitterError(err));
          else {
            type ResData = {
              screen_name: string, id_str: string
            }
            console.log(response);
            const res: ResData = JSON.parse(response);
            resolve([res.id_str, res.screen_name]);
          }
        });
    })
  }

  public async getInfoV2(token: string) {
    const client = new Client(token);
    let myself;
    await TryCatchDecorator(async function () {
      myself = await client.users.findMyUser()
    })
    return myself.data;
  }

  /**
   * 检查是否关注指定推特
   */
  public async verifyFollow(token: string, secret: string, targetTwitterId: string) {
    return await limitRequestMgr().limitRequest<boolean>(LimitType.TwitterFollowRequest, token, 5, async () => {
      const url = `https://api.twitter.com/1.1/friends/list.json?count=200`;

      return new Promise<boolean>((resolve, reject) => {
        consumer.get(url, token, secret, (err: any, rawData: any) => {
          if (err) reject(new TwitterError(err));
          else {
            const data: any = JSON.parse(rawData);
            // targetTwitterId appear to user's friends list.
            resolve(data.users.findIndex((e) => {
              return e.id_str === targetTwitterId
            }) !== -1);
          }
        })
      })
    })
  }

  /**
   * 检查是否关注指定推特
   */
  public async verifyFollowV2(verifyId: string, targetTwitterId: string, token: string) {
    const c = new Client(token)
    return await limitRequestMgr().limitRequest<boolean>(LimitType.TwitterFollowRequest, verifyId + targetTwitterId, 5, async () => {
      let p = ""
      while (true) {
        let resp;
        await TryCatchDecorator(async function () {
          resp = await c.users.usersIdFollowing(verifyId, {
            "max_results": 100,
            "pagination_token": p
          })
          console.log("verifyFollowV2 resp", resp);
        })
        if (!resp.data || resp.meta.result_count == 0) break;
        if (resp.data.some(user => user.id == targetTwitterId)) return true;
        p = resp.meta.next_token;
      }
      return false
    })
  }

  /**
   * 检查是否点赞特定推文
   */
  public verifyLike(tweetId: string, token: string, secret: string) {
    return new Promise<boolean>((resolve, reject) => {
      const url = `https://api.twitter.com/1.1/statuses/show.json?id=${tweetId}&include_my_retweet=true`
      consumer.get(url, token, secret, (err: any, rawData: any, response: any) => {
        if (err) reject(new TwitterError(err));
        else {
          const data: any = JSON.parse(rawData);
          resolve(data.favorited)
        }
      })
    })
  }

  /**
   * 检查是否点赞特定推文
   */
  // 已测试
  public async verifyLikeV2(tweetId: string, verifyId: string, token: string) {
    const c = new Client(token)
    let p = ""
    while (true) {
      //推特点赞
      let resp;
      await TryCatchDecorator(async function () {
        resp = await c.users.tweetsIdLikingUsers(tweetId, {
          max_results: 100,
          "pagination_token": p,
          "user.fields": [
            "id"
          ]
        })
      })
      if (!resp.data || resp.meta.result_count == 0) break;
      if (resp.data.some(user => user.id == verifyId)) return true;
      p = resp.meta.next_token;
    }
    return false
  }

  /**
   * 检查是否转发特定推文
   */
  public verifyRetweet(tweetId: string, token: string, secret: string) {
    return new Promise<boolean>((resolve, reject) => {
      const url = `https://api.twitter.com/1.1/statuses/show.json?id=${tweetId}&include_my_retweet=true`
      consumer.get(url, token, secret, (err: any, rawData: any, response: any) => {
        if (err) reject(new TwitterError(err));
        else {
          const data: any = JSON.parse(rawData);
          resolve(data.retweeted)
        }
      })
    })
  }

  // 已测试
  // 用户bearer_token可以通过
  public async verifyRetweetV2(tweetId: string, verifyId: string, token: string) {
    const c = new Client(token)
    let p = ""
    while (true) {
      let resp;
      await TryCatchDecorator(async function () {
        resp = await c.users.tweetsIdRetweetingUsers(tweetId, {
          "max_results": 100,
          "pagination_token": p,
          "user.fields": [
            "id"
          ]
        });
      })
      if (!resp.data || resp.meta.result_count == 0) break;
      if (resp.data.some(user => user.id == verifyId)) return true;
      p = resp.meta.next_token;
    }
    return false;
  }

  /**
   * 检查是否评论特定推文
   */
  public verifyComment(tweetId: string, twitterName: string, token: string, secret: string) {
    return new Promise<boolean>((resolve, reject) => {
      const url = `https://api.twitter.com/1.1/statuses/user_timeline.json?screen_name=${twitterName}&since_id=${tweetId}`
      consumer.get(url, token, secret, (err: any, rawData: any, response: any) => {
        if (err) reject(new TwitterError(err));
        else {
          const data: any[] = JSON.parse(rawData);
          resolve(data.some(log =>
            log.in_reply_to_status_id_str == tweetId))
          // for (let log of rawData) {
          //   if (log.in_reply_to_status_id_str == tweetId) {
          //     resolve(true);
          //   }
          // }
        }
      })
    })
  }

  /**
   *
   * @param verifyId 需要verify的用户的id
   * @param tweetId 指定的comment的推文id
   * @param bearerToken 用户的token
   */
  public async verifyCommentV2(verifyId: string, tweetId: string, bearerToken: string) {
    const c = new Client(bearerToken)
    let p = ""
    while (true) {
      let resp;
      await TryCatchDecorator(async function () {
        resp = await c.tweets.usersIdTimeline(verifyId, {
          "max_results": 100,
          "pagination_token": p,
          "since_id": tweetId,
          "expansions": [
            "referenced_tweets.id"
          ]
        })
      })
      //推特点赞
      if (!resp.data || resp.meta.result_count == 0) break;
      if (resp.data.some(log =>
        log.referenced_tweets
        && log.referenced_tweets.length >= 1
        && log.referenced_tweets.some(tweet => tweet.id == tweetId && tweet.type == "replied_to"))) {
        return true;
      }
      p = resp.meta.next_token;
    }
    return false

  }

  /**
   *  txt: special text
   */
  public verifyQuote(tweetId: string, twitterName: string, txt: string, token: string, secret: string) {
    return new Promise<boolean>((resolve, reject) => {
      const url = `https://api.twitter.com/1.1/statuses/retweets/${tweetId}.json?trim_user=1`
      consumer.get(url, token, secret, (err: any, rawData: any, response: any) => {
        if (err) reject(new TwitterError(err));
        else {
          const data: any[] = JSON.parse(rawData);
          resolve(data.some(log => log.txt == txt
            && log.is_quote_status == true
            && log.user.name == twitterName))
          // for (let log of data) {
          //   if (log.txt == txt
          //     && log.is_quote_status == true
          //     && log.user.name == twitterName) {
          //     return true;
          //   }
          // }
          // return false;
        }
      })
    })
  }

  // 已测试
  // 两种client都可以
  public async verifyQuoteV2(tweetId: string, verifyId: string, txt: string, token: string) {
    const c = new Client(token)
    let resp;
    await TryCatchDecorator(async function () {
      resp = await c.tweets.findTweetsThatQuoteATweet(tweetId, {
        expansions: ["author_id"],
        "tweet.fields": [ "text", "author_id" ]
      })
    })
    // if (!resp.data || resp.meta.result_count == 0) break;
    return !!resp.data.some(tw => tw.text.includes(txt) && tw.author_id == verifyId);

    // let p = ""
    // while (true) {
    //     const resp = await c.tweets.findTweetsThatQuoteATweet(tweetId, {
    //         expansions: ["author_id"],
    //         "tweet.fields": [ "text", "author_id" ]
    //     })
    //     if (!resp.data || resp.meta.result_count == 0) break;
    //     if (resp.data.some(tw => tw.text == txt && tw.author_id == verifyId)) return true;
    //     p = resp.meta.next_token;
    // }
    // return false;
  }

  /**
   * 通过screenName获取userId
   */
  public async getTwitterIdByScreenName(screenName: string, token: string, secret: string) {
    return await limitRequestMgr().limitRequest<boolean>(LimitType.TwitterFollowRequest,
      `screenName:${screenName}`, 1, async () => {
        const url = `https://api.twitter.com/1.1/users/lookup.json?screen_name=${screenName}`;
        return new Promise<boolean>((resolve, reject) => {
          consumer.get(url, token, secret, (err: any, rawData: any) => {
            if (err) reject(new TwitterError(err));
            else {
              const data: any[] = JSON.parse(rawData);
              resolve(data[0].id_str);
            }
          })
        })
      })
  }

  /**
   * 通过screenName获取userId
   * v2
   */
  //已测试
  public async getTwitterIdByScreenNameV2(screenName: string): Promise<string> {
    const resp = await this.twitterClient.users.findUserByUsername(screenName);
    if ((resp.errors) && (resp.errors.length != 0)) {
      throw new TwitterError(resp.errors)
    }
    return resp.data.id
  }

  // endregion

  // region 业务操作

  /**
   * 设置用户推特
   */
  public async setTwitter(user: Partial<UserCard>, token: string, verifier: string) {
    // 检查用户是否已经绑定过推特
    let twitter = await this.getTwitter(user, false);
    if (twitter) throw new ExistError("User Twitter");


    const secret = await cacheMgr().get(RequestSecretKey, user.address);
    const [aToken, aSecret] = await this.getAccessToken(token, verifier, secret);
    const [id, username] = await this.getInfo(aToken, aSecret);

    const twitterObj = {
      twitterName: username,
      twitterToken: aToken,
      twitterSecret: aSecret,
      userId: user.userId
    }

    // 检查当前推特是否被其他用户绑定
    twitter = await this.getTwitterById(id, false);
    if (twitter) {
      const tUser = await UserCard.findByPk(twitter.userId);
      if (tUser) throw new ExistError("Twitter", {address: tUser.address});
      Object.assign(twitter, twitterObj);
      await twitter.save();
    } else
      twitter = await TwitterCard.create({
        id, ...twitterObj
      })
    await cacheMgr().delete(RequestSecretKey, user.address);

    return twitter;
  }

  /**
   * 设置用户推特V2
   */
  public async setTwitterV2(userId: string, code: string) {
    // 检查用户是否已经绑定过推特
    let twitter = await this.getTwitter({userId}, false);
    if (twitter) throw new ExistError("User Twitter");

    const client = this.authClient(userId);
    const token = await client.requestAccessToken(code);

    return await this.setupTwitterToken(userId, token);

    // const {name, id} = await this.getInfoV2(token.access_token);
    //
    // const twitterObj = {
    //   twitterName: name,
    //   twitterToken: token.access_token,
    //   expireTime: token.expires_at.getTime(),
    //   userId
    // }
    //
    // // 检查当前推特是否被其他用户绑定
    // twitter = await this.getTwitterById(id, false);
    // if (twitter) {
    //   const tUser = await UserCard.findByPk(twitter.userId);
    //   if (tUser) throw new ExistError("Twitter", {address: tUser.address});
    //   Object.assign(twitter, twitterObj);
    //   await twitter.save();
    // } else
    //   twitter = await TwitterCard.create({
    //     id, ...twitterObj
    //   })
    //
    // return twitter;
  }

  /**
   * 删除推特
   */
  public async deleteTwitter(user: Partial<UserCard>) {
    const twitter = await this.getTwitter(user);
    await twitter.destroy();
  }

  /**
   * 刷新推特Token
   */
  public async refreshTwitterToken(twitter: TwitterCard) {
    const authClient = this.authClient(twitter.userId, true);
    const token = await authClient.refreshAccessToken();
    return await this.setupTwitterToken(twitter, token);
  }

  /**
   * 设置推特Token
   */
  private async setupTwitterToken(twitterOrUserId: TwitterCard | string,
                                  {token}: UnPromise<ReturnType<auth.OAuth2User["refreshAccessToken"]>>) {
    const flag = twitterOrUserId instanceof TwitterCard;
    let res = flag && twitterOrUserId;
    let userId = flag ? res.userId : twitterOrUserId;

    const twitterObj: Partial<TwitterCard> = {
      twitterToken: token.access_token,
      expireTime: token.expires_at.getTime(),
      userId
    }

    if (!flag) { // 没有传入Twitter对象
      const {name, id} = await this.getInfoV2(token.access_token);
      res = await this.getTwitterById(id, false); // 尝试获取
      twitterObj.twitterName = name;
      twitterObj.id = id;
    }

    if (res) { // 有则更新
      if (res.userId != userId) { // 如果推特的UserId和当前UserId不一致
        const tUser = await UserCard.findByPk(res.userId);
        if (tUser) throw new ExistError("Twitter", {address: tUser.address});
      }

      Object.assign(res, twitterObj);
      await res.save();
    } else // 无则创建
      res = await TwitterCard.create(twitterObj)

    return res;
  }

  // endregion

}
