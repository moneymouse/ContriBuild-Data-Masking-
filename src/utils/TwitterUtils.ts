// // @ts-ignore
// import oauth from "oauth";
// import dotenv from "dotenv";
// import axios from "axios";
//
// dotenv.config();
//
// const TwitterConsumerKey = process.env["CONSUMER_KEY"];
// const TwitterCallback = process.env["REDIRECT_TWITTER"];
// const TwitterConsumerSecret = process.env["CONSUMER_SECRET"];
//
// // twitter oauth.Oauth instance
// const consumer = new oauth.OAuth("https://twitter.com/oauth/request_token", "https://twitter.com/oauth/access_token",
//     TwitterConsumerKey, TwitterConsumerSecret, "1.0A", TwitterCallback, "HMAC-SHA1");
//
// /*
// * 验证用户关注推特状态
// * @param {string} twitterId - 用户推特ID
// * @param {string} targetTwitterId - 被关注推特ID
// * @return {bool}
// * */
// export async function verifyFollow(twitterId:string,targetTwitterId:string):Promise<boolean>{
//     type resDataStruct = {
//         users:Array<{id_str:string}>
//     }
//     const {data} = await axios.get<resDataStruct>(`https://api.twitter.com/1.1/friends/list.json?user_id=${twitterId}&count=200`,{
//         headers:{
//             'Authorization':"Bearer AAAAAAAAAAAAAAAAAAAAAF9JTAEAAAAAp%2FvcFpAP38DW4dpR9yjYXSH4qn0%3DlLBihL76CcldSClDHcgaYgho6i04K8wGpLAbJEkF5Hh6aDPvzi"
//         }
//     });
//     return data.users.findIndex((e)=> {
//         return e.id_str === targetTwitterId
//     }) !== -1;
// }
//
// // @return [oauthToken,oauthTokenSecret]
// export function getTwitterRequestToken(): Promise<string[]> {
//     return new Promise<string[]>((resolve, reject) => {
//         consumer.getOAuthRequestToken(function (error: any, oauthToken: string, oauthTokenSecret: string) {
//             if (error) {
//                 reject(error)
//             } else {
//                 resolve([oauthToken, oauthTokenSecret]);
//             }
//         })
//     })
// }
//
// export function getTwitterAccess(oauthToken: string, oauthVerifier: string, oauthSecret: string): Promise<string[]> {
//     return new Promise<string[]>((resolve, reject) => {
//         consumer.getOAuthAccessToken(oauthToken, oauthSecret,
//             oauthVerifier,
//             (error: string, oauthAccessToken: string,
//              oauthAccessTokenSecret: string) => {
//                 if (error) reject(error);
//                 resolve([oauthAccessToken, oauthAccessTokenSecret])
//             });
//     })
//
// }
//
// export function getTwitterUserInfo(oauthAccessToken: string, oauthAccessTokenSecret: string) {
//     return new Promise<[string,string]>((resolve, reject) => {
// 		consumer.get('https://api.twitter.com/1.1/account/verify_credentials.json',
// 			oauthAccessToken,
// 			oauthAccessTokenSecret,
// 			function (error: string, twitterResponseData: string) {
// 				if (error) {
// 					console.log(error)
// 					reject(error);
// 				}
//                 type resData = {
//                     screen_name:string,
//                     id_str:string
//                 }
//                 try{
//                     const res:resData = JSON.parse(twitterResponseData);
//                     console.log(twitterResponseData);
//                     resolve([res.id_str,res.screen_name]);
//                 }catch (parseError) {
//                     reject(parseError);
//                 }
// 			});
// 	})
// }
