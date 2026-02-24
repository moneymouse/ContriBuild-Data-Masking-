import envConfig from "../../env";
envConfig();
import {botApp} from "./BotApp";

(async ()=>{
    console.log("starting bot...");
    await botApp().start();
    console.log("running...");
})();
