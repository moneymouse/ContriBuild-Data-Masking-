import express, {Express} from "express";
import projectRouter from "./routers/Project.router";
import UserRouter from "./routers/User.router";
import TaskRouter from "./routers/Task.router";
import uid from "./snowflake";
import {discordRouter, twitterRouter} from "./routers/OAuth.router";
import {uploadRouter} from "./routers/Upload.router";
import formRouter from "./routers/Form.router";
import SBTRouter from "./routers/SBT.router";
import adminRouter from "./routers/Admin.router";
import {onBoardingRouter} from "./routers/OnBoarding.router";
import badgeRouter from "./routers/Badge.router";
import {authMgr} from "./managers/AuthManager";
import {projectMgr} from "./managers/ProjectManager";
import {downloadFileName} from "./utils/FileUtils";

const app: Express = express();

app.use(express.json());

/**
 * 全局雪花生成接口
 * */
app.get("/api/snowflake", (req, res) => {
    res.send(uid.generate())
});

/**
 * 用户项目参与信息文件下载
 * */
app.get("/api/admin/getProjectUsers", async (req, res) => {
    const adminKey = req.header('Authorization');
    await authMgr().verifyAdmin(adminKey);
    const taskId = req.query.taskId
    const projectId = req.query.projectId
    await projectMgr().partiInfoToCSV(projectId, taskId)
    res.download(downloadFileName)
});


app.use("/api/project", projectRouter);
app.use("/api/auth", UserRouter);
app.use("/api/task", TaskRouter);

// OA routers
app.use("/api/discord", discordRouter);
app.use("/api/twitter", twitterRouter);

app.use("/api/form", formRouter);
app.use("/api/SBT", SBTRouter);
app.use("/api", uploadRouter);
app.use("/api/admin", adminRouter);
app.use("/api/onboarding", onBoardingRouter);
app.use("/api/badge", badgeRouter);

export default app;
