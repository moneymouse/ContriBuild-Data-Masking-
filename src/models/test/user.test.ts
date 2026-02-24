import UserCard from "../User.model";
import Task from "../Task.model";
import snowflake from "../../snowflake";
import BotGuildRecord from "../BotGuildRecord.model";
import dotenv from "dotenv";
import {Sequelize} from "sequelize";

/*
* Detail about using CURD of sequelize-typescript see:https://github.com/sequelize/sequelize-typescript#usage
* */
it("test has association", async () => {
    const user = new UserCard();
    await Task.create();
    const task = await Task.findOne({where: {id: 1}});
    if (!task) {
        return;
    }
    const flag = await user.$has("tasks", task);
    expect(flag).toBe(false);
    expect(task.id).toBe("1");
});

it("test some thing", async () => {
    const user = new UserCard({address: "0x12312"});
    await user.save();
    console.log(user.userId);
});
it("user.findOrCreate", async () => {
    try {
        console.log((await UserCard.findOne({where:{address:"0x231242324"}})).userId);
        const [user, isCreated] = await UserCard.findOrCreate({where: {address: "0x1233423414124124"}});
        expect(isCreated).toBe(true);
        console.log(user.userId);

    } catch (e) {
        console.error(e);
    }
})
