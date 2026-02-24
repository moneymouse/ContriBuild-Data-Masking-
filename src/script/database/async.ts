import {asyncDatabase} from "./utils";
import {sequelize} from "../../database";

(async ()=>{
    await asyncDatabase({alter:true});
    await sequelize.close();
})()