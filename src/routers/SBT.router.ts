import {s3} from "../managers/FileUploadManager";
import fs from "fs"
import {Router, Request, Response} from "express";
import SBT from "../models/SBT.model";
import {NotFoundError, SuccessResponse} from "./utils/ResponseFactory";
import UserCard from "../models/User.model";
import Participant from "../models/Participant.model";
import Badge from "../models/Badge.model";
import {projectMgr} from "../managers/ProjectManager";
import {ProjectType} from "../models/JSONModel/ProjectModel";
import {get,post} from "./Core.router";
import {auth} from "../managers/AuthManager";
import {getSignData} from "../app/SBT/main";
import getBadge from "../utils/GetBadge";
import {deploy} from "../app/SBT/deploy";
import Project from "../models/Project.model";

const router = Router();

get(router,"/:projectId/signData")
    .middle(auth())
    .params("projectId",String)
    .do( async ({payload,projectId})=>{
        const sbt = await SBT.findOne({
            where: {
                projectId,
                address: payload.user.address
            }
        });
        if(sbt) return new SuccessResponse({data:""});
        else return new SuccessResponse({data:getSignData()});
    });

/**
 * warning: 一定要在editProject接口检查SBT表中合约地址address和project是否正确对应，否则将会被伪造合约产生严重安全隐患。
 * */
post(router,"/:projectId/deploy")
    .middle(auth())
    .params<string>("projectId",String)
    .body<string>("_symbol",String)
    .body<string>("_name",String)
    .do(async ({projectId,_symbol,_name})=>{
        const address = await deploy(projectId,_name,_symbol,process.env["NODE_ENV"]!=="production")
        const sbtInstance = await SBT.create({address});
        const project = await Project.findByPk(projectId);
        await sbtInstance.$set('project',project);
        return {address}
    });

router.get("/:projectId/:tokenId", async (req: Request, res: Response) => {
    try {
        const projectId = req.params["projectId"];
        const tokenId = req.params["tokenId"];

        const projectData = await projectMgr().getProjectData(projectId) as ProjectType;

        const sbt = await SBT.findOne({
            where: {
                projectId,
                tokenId
            }
        });

        if (!sbt || !sbt.address) {
            res.send(new NotFoundError("SBT"));
            return ;
        }

        const user = await UserCard.findOne({
            where: {
                address: sbt.address
            }
        });
        const {xp} = await Participant.findOne({
            where: {
                projectId,
                userId: user.userId
            }
        });
        const tempBadgeList = await user.$get("badges",{
            where:{
                projectId
            }
        });
        const levelList = [100, 200, 300, 500, 700, 1000, 1500, 2000];

        let level = 1;
        let sum = 0;

        for (let i = 0; i < levelList.length; i++) {
            if (sum + levelList[i] > xp) {
                level = i + 1;
                sum += levelList[i];
                break;
            }
            if (i === levelList.length - 1) {
                level = 9;
                sum = -1;
                break;
            }
            sum += levelList[i];
        }

        const length = sum === -1 ? 525 + 182 : (xp / sum) * 525 + 182;

        res.send({
            "attributes": [
                {
                    "trait_type": "EXP",
                    "value": xp,
                    "max_value": sum
                },
                {
                    "trait_type": "EXP",
                    "value": xp.toString()
                },
                {
                    "trait_type": "LEVEL",
                    "value": level.toString()
                }
            ],
            "description": projectData.Module.useMint.description,
            "image": `<svg width="900" height="1286" viewBox="0 0 900 1286" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><g filter="url(#filter0_d_6_2)"><rect x="100" y="143" width="700" height="1000" fill="#F5F5F5" /></g><image x="100" y="143" width="700" height="430" href="${(fs.readFileSync(projectData.Module.useMint?.background)).toString()}" /><rect x="182" y="877" width="530" height="34" fill="#D99BFF" /><rect x="184.5" y="879.5" width="525" height="29" stroke="#AD7DCC" stroke-width="5" /><style>.f{ font-family: "Helvetica"; padding-left:0px; margin:0px; border:0px;}</style><foreignObject x="182" y="643" width="536" height="400"><body xmlns="http://www.w3.org/1999/xhtml"><p class="f" style="font-size:40px;font-weight:700">${projectData.Module.useMint?.name}</p></body></foreignObject><foreignObject x="182" y="711" width="536" height="400"><body xmlns="http://www.w3.org/1999/xhtml"><p class="f" style="font-size:20px;font-weight:500">${projectData.Module.useMint?.description}</p></body></foreignObject><foreignObject x="182" y="791" width="250" height="300"><body xmlns="http://www.w3.org/1999/xhtml"><p class="f" style="font-size:35px;font-weight:700;color:#9647FF">Level: ${level}</p></body></foreignObject><foreignObject x="182" y="913" width="525" height="50"><body xmlns="http://www.w3.org/1999/xhtml"><p class="f" style="text-align:center;font-size:23px;font-weight:700;">${xp}/${sum}</p></body></foreignObject><path d="M186 882H${length}C${length + 2} 882 ${length + 4} 883.791 ${length + 4} 886V902C${length + 4} 904.209 ${length + 2} 906 ${length} 906H186V882Z" fill="#9647FF" />${tempBadgeList.length>0?`<image x="185" y="960" width="150" height="150" href="${await getBadge(tempBadgeList.pop())}" />`:"<image x=\"185\" y=\"960\" width=\"150\" height=\"150\" href=\"\" />"}${tempBadgeList.length>0?`<image x="375" y="960" width="150" height="150" href="${await getBadge(tempBadgeList.pop())}" />`:"<image x=\"375\" y=\"960\" width=\"150\" height=\"150\" href=\"\" />"}${tempBadgeList.length>0?`<image x="555" y="960" width="150" height="150" href="${await getBadge(tempBadgeList.pop())}" />`:"<image x=\"555\" y=\"960\" width=\"150\" height=\"150\" href=\"\" />"}<defs><filter id="filter0_d_6_2" x="85" y="138" width="750" height="1050" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix" /><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" /><feMorphology radius="5" operator="dilate" in="SourceAlpha" result="effect1_dropShadow_6_2" /><feOffset dx="10" dy="20" /><feGaussianBlur stdDeviation="10" /><feComposite in2="hardAlpha" operator="out" /><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" /><feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_6_2" /><feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_6_2" result="shape" /></filter><pattern id="pattern0" patternContentUnits="objectBoundingBox" width="1" height="1"></pattern></defs></svg>`,
            "name": projectData.Module.useMint.name
        });
    } catch (e) {
        console.log(e);
        res.send({
            code: 500,
            reason: "UNKNOWN ERROR",
            payload: {}
        });
    }
});

export default router;
