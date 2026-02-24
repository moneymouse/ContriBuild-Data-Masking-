// import axios from "axios";
//
// const discordApiENDPOINT = "https://discord.com/api/v10";
//
// export async function discordUtils(code: string): Promise<string> {
//     type AccessTokenResponse = {
//         access_token: string,
//         refresh_token: string,
//         scope: string,
//         token_type: string
//     }
//     const clientId = "1004323906351546449"; // 977054857800347688
//     const dataReq = `client_id=${clientId}&client_secret=${process.env["DISCORD"]}&grant_type=authorization_code&code=${code}&redirect_uri=${process.env["REDIRECT_DISCORD"]}`
//     const headers = {
//         'Content-Type': 'application/x-www-form-urlencoded'
//     };
//     let {data} = await axios.post<AccessTokenResponse>(`${discordApiENDPOINT}/oauth2/token`, dataReq, {headers});
//     return data.access_token;
// }
//
// type UserResponse = {
//     "id": string,
//     "username": string,
//     "email": string
//
// };
//
// /*
// * 获取用户信息
// * @return {UserResponse} - 用户信息
// * */
// export async function getUser(access: string): Promise<UserResponse> {
//     const {data} = await axios.get<UserResponse>(`${discordApiENDPOINT}/users/@me`, {headers: {Authorization: `Bearer ${access}`}});
//     return data;
// }
//
// /*
// * 验证是否加入Discord服务器
// * @param {string} access - 用户在discord的通证
// * @param {string} projectDiscordId - 项目discord的guild Id
// * @return {bool}
// * */
// export async function verifyJoinServer(projectDiscordId:string,access:string):Promise<boolean>{
//     type guild = {
//         id:string
//     }
//     const {data} = await axios.get<Array<guild>>(`${discordApiENDPOINT}/users/@me/guilds`,{
//         headers: {Authorization:`Bearer ${access}`}
//     });
//     const index = data.findIndex((e)=>{
//         return e.id === projectDiscordId;
//     });
//     return index !== -1;
// }
