
import {Client} from "twitter-api-sdk";

// @ts-ignore
(async () => {
    // const resp = await axios({
    //     method: "post",
    //     url: "https://api.twitter.com/oauth2/token?grant_type=client_credentials",
    //     headers: {
    //         "Authorization": "Basic empxeER4eWN6VkJBd0MxSHVwbTZJQ0hjSDpLQzc1MHJ3RzB0Y3ZZSXJqQ3pEZXQxSkZIMkRtdDQ2RXg5TlVYTGNpNHBNaWdhT2JLVw==",
    //         "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
    //     },
    // });
    //AAAAAAAAAAAAAAAAAAAAAEDDVAEAAAAA%2BqnEsMxbSSWlAzu5BJSmSQHsY1Q%3DUiQHLlq0XHQUe4fxojDvWdWaG8X9cPFtz5ir5kYFB1waVr53r1
    // console.log(resp);

    const client = new Client("AAAAAAAAAAAAAAAAAAAAAEDDVAEAAAAA%2BqnEsMxbSSWlAzu5BJSmSQHsY1Q%3DUiQHLlq0XHQUe4fxojDvWdWaG8X9cPFtz5ir5kYFB1waVr53r1");
    //
    //
    // let p =""
    //
    // while (true) {
    //     //推特点赞
    //     const resp: any  = await client.users.tweetsIdLikingUsers("1567195603460923393", {
    //         max_results: 100,
    //         pagination_token: p,
    //         "user.fields": [
    //             "id"
    //         ]
    //     })
    //
    //     resp.data.forEach(a => console.log(a.id))
    //     p = resp.meta.next_token
    //     if (resp.meta.result_count == 0){
    //         break
    //     }
    // }

    // // resp.includes.users.forEach(user => {
    // //     if(user.id == "789798789") { return true }
    // // })
    // resp.data


    //是否关注
    // const resp = await client.lists.userFollowedLists("1513729385433821184", {
    //     // "max_results": 100,
    //     // pagination_token: ""
    // });
    // console.log(resp)
    // pagination_token const count = resp.data[0].follower_count  //用户关注的数量，用于分页
    //  resp.includes.users.forEach(user => {
    //      if(user.id == targetTwitterId) { return true }
    //  })

    //quote
    // const resp = await client.tweets.findTweetsThatQuoteATweet("1567195603460923393", {
    //     expansions: ["author_id"],
    //     "tweet.fields": [
    //         "text",
    //         "author_id"]
    // })
    // return resp.data.some(tw => tw.text == txt && tw.author_id == verifyId)

    //retweet
    // const resp = await client.users.tweetsIdRetweetingUsers("1567195603460923393", {
    //     "max_results": 100,
    //     "user.fields": [
    //         "id"
    //     ]
    // });

    // name ——————> id
    // const resp = await client.users.findUserByUsername("UtsavTechie");
    // console.log(resp)
    // resp.data.id
    // return false

    // @ts-ignore
    // const authClient = new auth.OAuthClient({
    //     consumer_key: "zjqxDxyczVBAwC1Hupm6ICHcH",
    //     consumer_secret: "KC750rwG0tcvYIrjCzDet1JFH2Dmt46Ex9NUXLci4pMigaObKW",
    //     oauth_token: "1414588438414716928-K2qdz8vzsyMeKDrhYTc1nU15negQRe",
    //     oauth_token_secret: "9o7zwBVs9jqvmR09N4hZ2KKujQM0LxHjeH0MKtHL35Dq8"
    // });
    // const client = new Client(authClient);
    //
    // const response = await client.tweets.usersIdTimeline("1330738944787369984", {
    //     "since_id": "1565834476592107520",
    //     "expansions": [
    //         "referenced_tweets.id"
    //     ]
    // });
    //
    // console.log("response", JSON.stringify(response, null, 2));


    let p =""
    while (true) {
        //推特点赞
        const resp  = await client.users.usersIdFollowing("1563240438869286915", {
            max_results: 100,
            pagination_token: p
        })
        console.log(resp)
        if (!resp.data || resp.meta.result_count == 0)  break;
        if(resp.data.some(user => user.id == "89080")) {
            console.log(true, "找到")
            return
        }
        p = resp.meta.next_token;
    }
    console.log(false)

})()



