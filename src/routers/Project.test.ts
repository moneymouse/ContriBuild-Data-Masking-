import request from "supertest";

import {getProject} from "../utils/ProjectUtil";
import app from "../app";



describe("Pass Test",() => {
    it("Test Domain",async ()=>{
        const response = await request(app).get("/api/project/saanhoi");
        const projectData = await getProject("1");
        expect(response.body.payload["result"]).toMatchObject(projectData);
    });
})

describe("Pass Test",() => {
    it("Test join",async ()=>{
        const projectId = 6956080700458012672;
        const response = await request(app).get("/api/project/join"+projectId);
        expect(response.body.payload["code"]).toMatchObject(200);
    });
})
