import {auth} from "twitter-api-sdk";
import readline from "readline";

(async () => {
    const authClient = new auth.OAuth2User({
        client_id: "Ry1rLVJPb3hZc1lXbGZuSW9yY1I6MTpjaQ",
        client_secret: "XE5-x8mdFkQmXwEyTK5Z4uC6GTHgnAW_lpe44I3bPZqNGYd4rv",
        callback: "https://buidlers.community/app?action=twitter",
        scopes: ["tweet.read", "users.read", "offline.access", "follows.read", "follows.write"],
    });

    const url = authClient.generateAuthURL({
        state: "6956093466346524672",
        code_challenge_method: "plain",
        code_challenge: "123"
    });
    readline.createInterface({input: process.stdin, output: process.stdout})
        .question(`url: ${url}\n code:`, (code) => {
            authClient.requestAccessToken(code).then((e) => {
                console.log(e);
                authClient.refreshAccessToken().then((res)=>console.dir(res));
            })
                .catch(err => {
                    console.error(err);
                });
        })

})();