import {discordMgr} from "../DiscordManager";

test("discord connect", async () => {
    try{
        const res = await discordMgr().getAccessToken("jf2awOkkgO7Jhbv64N7PqhNgVffVJC");
        console.log(res);
    }
    catch (e){
        console.error(e);
    }
})
