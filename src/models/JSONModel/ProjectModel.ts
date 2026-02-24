
/**
 * Type of onBoarding tasks
 */
import {DataWithPayload, Payload} from "../../app/BaseRegister";

// region OnBoarding模块

/**
 * Type of onBoarding tasks
 */
export enum OnBoardType {
    Twitter, Discord,
    Email, Google, GitHub, // 可能没用
    Telegram,
    OAuth, // 可能没用
    Tally
}

type OnBoardPayloads = {
    [OnBoardType.Twitter]: { id: string, url: string, name: string }
    [OnBoardType.Discord]: { id: string, url: string, name: string }
    [OnBoardType.Tally]: { url: string }
}

/**
 * OnBoarding字段
 */
export type OnBoarding<T extends OnBoardType = OnBoardType>
  = DataWithPayload<T, OnBoardPayloads, {
    // type: T
    // payload?: Payload<T, SubmitFieldPayloads>
}>;

// export enum OnBoardType {
//     Twitter,
//     Discord,
//     Email,
//     Google,
//     GitHub,
//     Telegram,
//     OAuth,
//     Tally
// }
// type OnBoardingPayloads = {
//     [OnBoardType.Twitter]: {id: string}
//     [OnBoardType.Discord]: {id: string}
//     [OnBoardType.Tally]: {url: string}
// }
// export type OnBoardingPayload<D extends OnBoardType> =
//   D extends keyof OnBoardingPayloads ? OnBoardingPayloads[D] : null;
//
// export type OnBoarding<D extends OnBoardType = OnBoardType> = {
//     type: D,
//     // Reserved field, required payload wen onboard check.
//     payload?: OnBoardingPayload<D>;
// }

// endregion

// region 任务模块

// region 任务提交

export enum SubmitFieldType {
    Text, MarkDown, Link, Image
}

type SubmitFieldPayloads = {
    [SubmitFieldType.Text]: { maxLength?: string }
    [SubmitFieldType.MarkDown]: { }
    [SubmitFieldType.Link]: { }
    [SubmitFieldType.Image]: { maxCount?: number }
}

/**
 * 提交字段
 **/
export type SubmitField<T extends SubmitFieldType = SubmitFieldType>
  = DataWithPayload<T, SubmitFieldPayloads, {
    // type: T
    // payload?: Payload<T, SubmitFieldPayloads>
    name: string // 作为submission的键
    displayName: string // 显示字段
    placeholder?: string // 提示文本
    optional?: boolean // 是否可选
}>;

/**
 * name - identify this SubmitInput
 * displayName - display to user
 * placeholder - the tips in Text Input
 **/
// export type SubmitField = {
//     name: string,
//     displayName: string,
//     placeholder: string,
//     type: SubmitFieldType
// }

// endregion

// region 子任务模块

/**
 * 子任务类型
 */
export enum DetailType {
    Content, // 普通文本
    AMA,

    Retweet, // 转发推特
    FollowTwitter, // 关注推特
    LikeTweet, // 点赞推特
    CommentTweet, // 评论推特

    JoinDiscord, // 加入Discord
    ReactMessage, // 对指定消息进行React
    GainRole, // 获得指定Role
    ActiveDiscord, // 连续活跃指定天数
    VoicePartiDiscord, //参与语音

    // 第二期
    QuoteTweet, //Quote推文
}
type DetailPayloads = {
    [DetailType.Retweet]: {tweetId: string}
    [DetailType.FollowTwitter]: {id: string}
    [DetailType.LikeTweet]: {tweetId: string}
    [DetailType.CommentTweet]: {tweetId: string}
    [DetailType.JoinDiscord]: {id: string}
    [DetailType.ReactMessage]: {channelId: string, messageId: string}
    [DetailType.GainRole]: {guildId: string, roleId: string}

    [DetailType.ActiveDiscord]: {
        guildId: string, channelIds: string[],
        dayCount: number, messageCount: number
    }
    [DetailType.VoicePartiDiscord]: {
        guildId: string, channelIds: string[],
        totalSeconds: number
    }

    [DetailType.QuoteTweet]: {
        tweetId: string, txt: string
    }
}

/**
 * 子任务详情
 **/
export type TaskDetail<T extends DetailType = DetailType>
  = DataWithPayload<T, DetailPayloads, {
    // type: T
    // payload?: Payload<T, SubmitFieldPayloads>
    content: string, // 显示内容
}>;

// export type DetailPayload<D extends DetailType> =
//   D extends keyof DetailPayloads ? DetailPayloads[D] : null;
//
// /**
//  * Task detail component.
//  * content - a rich text content(in Markdown)
//  * payload - some necessary params are used to verify this task
//  * type - Type of this component.
//  **/
// export type TaskDetail<D extends DetailType = DetailType> = {
//     type: D,
//     content: string,
//     payload?: DetailPayload<D>,
// }

type ProgressPayloads = {
    [DetailType.ActiveDiscord]: {
        messageCount: number, lastTime: number
    }
    [DetailType.VoicePartiDiscord]: {
        lastTime: number // 记录上一次状态变化的时间
        lastOn: boolean // 上一次是开启语音还是关闭语音
    }
}

export type ProgressPayload<D extends DetailType>
  = Payload<D, ProgressPayloads>;

/**
 * 子任务进度
 **/
export type SubTaskProgress<T extends DetailType = DetailType>
  = DataWithPayload<T, ProgressPayloads, {
    // type: T
    // payload?: Payload<T, SubmitFieldPayloads>
    progress: number
}>;
//
// /**
//  * 任务进度
//  */
// export type SubTaskProgress<D extends DetailType = DetailType> = {
//     type: D,
//     state: boolean,
//     payload?: ProgressPayload<D>,
// }

// endregion

// endregion

// region 奖励与限制

export type Restriction = {
    levelMax: number,
    levelMin: number,
    badge?: string
}

export type RewardType = {
    badge?: string
    xp: number
}

// endregion

// region 杂项

export type TaskStatus = "ongoing" | "ended" | "unstarted";
export type TaskDisplayed = "on" | "off";

export enum AuditType {
    Auto,
    Admin
}

export type Media = {
    //twitter id or guild id.
    id?: string,
    handleName: string,
    inviteLink: string,
    link: string
};

// The Date Scope of Rank
export enum RankScope {
    Daily,
    Monthly,
    Yearly,
    Totally
}

// endregion

/**
 * The struct of the task in ProjectType.
 */
export interface TaskType {
    id: string,
    name: string,
    detail: TaskDetail[],

    // point: number,
    auditType: AuditType,

    // The people limit
    limit: number,
    // complete: number,

    status: TaskStatus, // ongoing || ended || unstarted
    displayed: TaskDisplayed, // on || off

    startTime: number,
    endTime: number,
    // 若endTime为截至日期，则设置flexTime为0，否则设置flexTime为自领取日期起的弹性时间
    flexTime: number,

    // threshold for taking this tasks (record in xp e.g.700) where can take this task.
    restriction: Restriction,

    // 兼容旧版本，先做等级限制
    level: number,

    submitFields: SubmitField[],
    reward: RewardType
}

/**
 * The struct of the project store in Redis (or Disk);
 * @member: Basic.id {number} - The project's id, generate by database function.
 **/
export interface ProjectType {
    Basic: {
        id: string,
        // generate and set by backend.
        name: string,
        domain: string,
        detail?: string,
        logo?: string,
        avatar?: string,
        background?: string,
        introduction?: string
    },
    // social media.
    SM?: {
        twitter?: Media,
        discord?: Media,
        medium?: Media,
        telegram?: Media,
        mirror?: Media
        website?: string,
    },
    Module?: {
        useRank: {
            isUsed: boolean,
            // the rank's type(scope).
            scope: RankScope[]
        },
        useLevel: boolean,
        // use SBT or not.
        useMint: {
            isUsed: boolean,
            contract: string,
            background: string,
            description: string,
            name: string,
            autoMint: boolean
        },
        useBadge: boolean
    },
    OnBoarding?: OnBoarding[],
    Tasks?: TaskType[]
}
