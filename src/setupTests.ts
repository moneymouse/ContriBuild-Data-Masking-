import UserCard from "./models/User.model";

jest.mock("./env");
jest.mock("./database");
import envConfig from "./env";
envConfig();

import Project from "./models/Project.model";
import {asyncDatabase,destroyDatabase} from "./script/database/utils";
import Task from "./models/Task.model";
import {sequelize} from "./__mocks__/database";

//initial database
beforeAll(async ()=>{
    // await asyncDatabase();
    // await Project.create({id:"1",domain:"saanhoi"});
    // await Task.create({projectId:"1"});
    // const user = new UserCard({address:"0x231242324"});
    // await user.save();

});

// //destroy database
afterAll(async ()=>{
    // await destroyDatabase();
})
