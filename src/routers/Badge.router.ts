import {Router} from "express";
import {get} from "./Core.router";
import Badge from "../models/Badge.model";
import {SuccessResponse} from "./utils/ResponseFactory";
import getBadge from "../utils/GetBadge";
import fs from "fs";

const router = Router();

get(router,"/:badgeId/imageResource")
    .params<string>("badgeId",String)
    .do(async ({badgeId},req,res)=>{
        const badge = await Badge.findByPk(badgeId);
        return new SuccessResponse({
            imageResource: await getBadge(badge)
        });
    })

get(router,"/:badgeId/detail")
    .params<string>("badgeId",String)
    .do(async ({badgeId})=>{
        const badge = await Badge.findByPk(badgeId);
        delete badge.project;
        delete badge.users;
        return new SuccessResponse({
            result: {...badge.toJSON(), imageResource: await getBadge(badge)}
        });
    })

export default router;
