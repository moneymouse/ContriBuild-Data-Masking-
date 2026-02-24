import request from "supertest";
import app from "./app";

it("test app",async ()=>{
    const res = await request(app).get("/api/snowflake");
    console.log(res.body);
});
