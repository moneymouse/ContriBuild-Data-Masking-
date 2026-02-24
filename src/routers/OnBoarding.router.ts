//region OnBoarding
import {get} from "./Core.router";
import {auth} from "../managers/AuthManager";
import {project, projectMgr} from "../managers/ProjectManager";
import {Router} from "express";
import {onBoarding} from "../app/Task/Audit";
import UserCard from "../models/User.model";

export const onBoardingRouter = Router();

// region onBoarding

get(onBoardingRouter, "/verify/:projectId")
  .middle(auth())
  .middle(project())
  .query<number>("index", Number)
  .do(async ({payload, projectId, index}) => {
    const projectData = projectMgr().getProjectData(projectId);
    if (!projectData) return { result: false }

    const data = projectData.OnBoarding[index];
    const user = await UserCard.findByPk(payload?.user?.userId);
    const result = await onBoarding.do(data.type, {
      data, user, project: projectData
    });

    // const type = onBoarding.type;
    // if (!onBoarding.payload) {
    //   //默认采用SM中数据
    //   let pl :OnBoardingPayload<typeof type>;
    //   switch (type){
    //     case OnBoardType.Discord: pl = {id: projectData.SM.discord.id}; break;
    //     case OnBoardType.Twitter: pl = {id: projectData.SM.twitter.id}; break;
    //   }
    //   onBoarding.payload = pl
    // }
    // const onBoardingFuc = auditOnBoarding(onBoarding.type);
    // const result = await onBoardingFuc(onBoarding, user, projectData);

    return {result}
  })

//endregion
