import {DetailType, OnBoardType} from "../../models/JSONModel/ProjectModel";
import {twitterMgr} from "../../managers/TwitterManager";
import {discordMgr} from "../../managers/DiscordManager";

import {audit, onBoarding} from "./Audit";
import {formMgr} from "../../managers/FormManager";

// region 子任务审核

audit.add(DetailType.Retweet, async ({data, user}) => {
  const {payload} = data;
  const {id, twitterToken} = await twitterMgr().findTwitter(user)
  return {
    result: await twitterMgr().verifyRetweetV2(payload.tweetId, id, twitterToken),
    args: [payload.tweetId, id, twitterToken]
  };
})
audit.add(DetailType.FollowTwitter, async ({data, user}) => {
  const {payload} = data;
  const {twitterToken, twitterSecret, id} = await twitterMgr().findTwitter(user)
  return {
    result: await twitterMgr().verifyFollowV2(id, payload.id, twitterToken),
    args: [id, payload.id, twitterToken]
  };
})
audit.add(DetailType.LikeTweet, async ({data, user}) => {
  const {payload} = data;
  const {twitterToken, twitterSecret, id} = await twitterMgr().findTwitter(user)
  // return {
  //   result: await twitterMgr().verifyComment(
  //     payload.tweetId, twitterName, twitterToken, twitterSecret),
  //   args: [payload.tweetId, twitterName, twitterToken, twitterSecret]
  // };
  return {
    // result: await twitterMgr().verifyLike(
    //   payload.tweetId, twitterToken, twitterSecret),
    result: await twitterMgr().verifyLikeV2(payload.tweetId, id , twitterToken),
    args: [payload.tweetId, id, twitterToken]
  };
})
audit.add(DetailType.CommentTweet, async ({data, user}) => {
  const {payload} = data;
  const {twitterToken, id, twitterName} = await twitterMgr().findTwitter(user)
  return {
    result: await twitterMgr().verifyCommentV2(id, payload.tweetId, twitterToken),
    args: [id, payload.tweetId, twitterToken]
  };
})
audit.add(DetailType.QuoteTweet, async ({data, user}) => {
  const {payload} = data;
  const {twitterToken, twitterSecret, id, twitterName} =  await twitterMgr().findTwitter(user)
  return {
    // result: await twitterMgr().verifyQuote(
    //   payload.tweetId, twitterName, payload.txt, twitterToken, twitterSecret),
    result: await twitterMgr().verifyQuoteV2(payload.tweetId, id, payload.txt, twitterToken),
    args: [payload.tweetId, id, payload.txt, twitterToken]
  };
})
audit.add(DetailType.JoinDiscord, async ({data, user}) => {
  const {payload} = data;
  const {discordToken} = await discordMgr().findDiscord(user)
  return {
    result: await discordMgr().verifyJoin(discordToken, payload.id),
    args: [payload.id, discordToken]
  };
})
audit.add(DetailType.ReactMessage, async ({data, user}) => {
  const {payload} = data;
  const {id, discordToken} = await discordMgr().findDiscord(user)
  return {
    result: await discordMgr().verifyReact(id, payload.channelId, payload.messageId),
    args: [payload.channelId, payload.messageId , discordToken]
  };
})
audit.add(DetailType.GainRole, async ({data, user}) => {
  const {payload} = data;
  const {discordToken} = await discordMgr().findDiscord(user)
  return {
    result: await discordMgr().verifyGainRole(discordToken, payload.guildId, payload.roleId),
    args: [payload.guildId, payload.roleId , discordToken]
  };
})
audit.add(DetailType.ActiveDiscord, async ({data, user, progress}) => {
  const {payload} = data;
  const {discordToken} = await discordMgr().findDiscord(user)
  return {
    result: progress?.progress || 0,
    args: [payload.guildId, discordToken]
  }
})
audit.add(DetailType.VoicePartiDiscord, async ({data, user, progress}) => {
  const {payload} = data;
  const {discordToken} = await discordMgr().findDiscord(user)
  return {
    result: progress?.progress || 0,
    args: [payload.guildId, discordToken]
  }
})

// addAudit(DetailType.Content, async () => ({result: true, args: []}));
// addAudit(DetailType.Retweet, async ({payload}, user) => {
//   const uTwitter = await user.$get("twitter");
//   return {
//     result: await twitterMgr().verifyRetweet(payload.tweetId, uTwitter.twitterToken, uTwitter.twitterSecret),
//     args: [payload.tweetId, uTwitter.twitterToken, uTwitter.twitterSecret]
//   };
// });
// addAudit(DetailType.FollowTwitter, async ({payload}, user) => {
//   const uTwitter = await user.$get("twitter");
//   return {
//     result: await twitterMgr().verifyFollow(uTwitter.twitterToken, uTwitter.twitterSecret, payload.id),
//     args: [uTwitter.twitterToken, uTwitter.twitterSecret, payload.id]
//   };
// });
// addAudit(DetailType.LikeTweet, async ({payload}, user) => {
//   const uTwitter = await user.$get("twitter");
//   return {
//     result: await twitterMgr().verifyLike(payload.tweetId, uTwitter.twitterToken, uTwitter.twitterSecret),
//     args: [payload.tweetId, uTwitter.twitterToken, uTwitter.twitterSecret]
//   };
// });
// addAudit(DetailType.CommentTweet, async ({payload}, user) => {
//   const uTwitter = await user.$get("twitter");
//   return {
//     result: await twitterMgr().verifyComment(payload.tweetId, uTwitter.twitterName, uTwitter.twitterToken, uTwitter.twitterSecret),
//     args: [payload.tweetId, uTwitter.twitterName, uTwitter.twitterToken, uTwitter.twitterSecret]
//   };
// });
// addAudit(DetailType.QuoteTweet, async ({payload}, user) => {
//     const uTwitter = await user.$get("twitter");
//     return {
//         result: await twitterMgr().verifyQuote(payload.tweetId, uTwitter.twitterName, payload.txt, uTwitter.twitterToken, uTwitter.twitterSecret),
//         args: [payload.tweetId, uTwitter.twitterName, payload.txt, uTwitter.twitterToken, uTwitter.twitterSecret]
//     };
// });
// addAudit(DetailType.JoinDiscord, async ({payload}, user) => {
//   const userDiscord = await user.$get("discord");
//   return {
//     result: await discordMgr().verifyJoin(userDiscord.discordToken, payload.id),
//     args: [payload.id, userDiscord.discordToken]
//   };
// });

// TODO: DetailType的其他几种

// endregion

// region OnBoarding任务审核

onBoarding.add(OnBoardType.Twitter,
  async ({data, user, project}) => {
    const {payload} = data;
    const {twitterToken, id} = await twitterMgr().findTwitter(user)
    return await twitterMgr().verifyFollowV2(id, payload.id,
      twitterToken)
  })
onBoarding.add(OnBoardType.Discord,
  async ({data, user, project}) => {
    const {payload} = data;
    const {discordToken} = await user.$get("discord");
    return await discordMgr().verifyJoin(discordToken,
      payload?.id || project.SM.discord.id)
  })
onBoarding.add(OnBoardType.Tally,
  async ({data, user, project}) => {
    const address = user.address;
    const projectId = project.Basic.id;
    const res = await formMgr().getFromStatusById(address + projectId);
    return res.submit;
  })

// addOnBoardingAudit(OnBoardType.Discord,
//   async ({payload}, user, projectData) => {
//     const userDiscord = await user.$get("discord");
//     return {
//       result: await discordMgr().verifyJoin(
//         userDiscord.discordToken,
//         payload?.id || projectData.SM.discord.id)
//     };
//   });
//
// addOnBoardingAudit(OnBoardType.Twitter,
//   async ({payload}, user, projectData) => {
//     const uTwitter = await user.$get("twitter");
//     return {
//       result: await twitterMgr().verifyFollow(
//         uTwitter.twitterToken, uTwitter.twitterSecret,
//         payload?.id || projectData.SM.twitter.id)
//     };
//   });
//
// addOnBoardingAudit(OnBoardType.Tally,
//   async ({payload}, user, projectData) => {
//     const address = user.address;
//     const projectId = projectData.Basic.id;
//     const res = await formMgr().getFromStatusById(address+projectId);
//     return {
//       result: res.submit
//     };
//   });

// endregion
