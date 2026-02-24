import UserCard from "../models/User.model";
import Project from "../models/Project.model";
import request from "supertest";
import app from "../app";
import Task from "../models/Task.model";


describe("PASS Test", () => {
    it("Get contributions without submit any task", async () => {
        const user = await UserCard.findOne({where: {address: "0x231242324"}});
        const project = await Project.findOne({where: {domain: "saanhoi"}});
        await user.$set("projects", [project]);

        const {body} = await request(app).post("/api/auth/login").send({
            data: "Please sign this word to authenticate you're the owner.",
            signature: "0xd222462c9e591c46cc353cf7c28655297a40ff145a53d0ac092211f8efe9201024944be620796c38dd7681938768b423892acde26e4573e683932bcb6e1ba2e51b"
        });
        const response = await request(app).get("/api/task/1/contributions").set("Authorization", body.payload.key);
        expect(response.body.payload.result).toHaveProperty("contributions");
    });

    it("Flow test", async () => {
        const {body} = await request(app).post("/api/auth/login").send({
            data: "Please sign this word to authenticate you're the owner.",
            signature: "0xd222462c9e591c46cc353cf7c28655297a40ff145a53d0ac092211f8efe9201024944be620796c38dd7681938768b423892acde26e4573e683932bcb6e1ba2e51b"
        });
        const user = await UserCard.findOne({where: {address: "0x40e0B51C77c57C3fAB1cdF734557bFBFFc1996E1"}});
        const project = await Project.findOne({where: {domain: "saanhoi"}});

        await user.$set("projects", [project]);

        const task = await Task.findOne({
            where: {
                projectId: project.id
            }
        });
        const response = await request(app).put(`/api/task/${task.id}/took`).set("Authorization", body.payload.key);
        console.log(response.body);
        const res = await request(app).put(`/api/task/${task.id}/submit`).set("Authorization", body.payload.key).send({
            content: {a:"as"}
        });
        console.log(res.body);
    })
})
