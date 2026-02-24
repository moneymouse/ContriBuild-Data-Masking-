import envConfig from "./env";
envConfig();
console.log(process.env["SECRET_KEY"])

import {asyncDatabase} from "./script/database/utils";
import {Sequelize} from "sequelize-typescript";
import {sequelize} from "./database";
import {asyncProjectData} from "./script/projectDataAsync";
import app from "./app";


if(process.env["NODE_ENV"]!=="production"){
    // asyncProjectData();
}

app.listen(process.env["PORT"],() => {
    // botApp().start();
    console.log(`⚡️[server]: Server is running at http://localhost:${process.env["PORT"]}`);
});
