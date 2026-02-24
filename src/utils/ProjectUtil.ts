import fs from "fs";
import {ProjectType} from "../models/JSONModel/ProjectModel";

export function addProject(project:ProjectType):boolean{
    // add a project in mysql,get project id,set project id in projectType.
    return true;
}

export function setProject(projectId:number,project:ProjectType):boolean{
    return true;
}

export async function getProject(projectId:string):Promise<ProjectType | null>{
    try{
        return JSON.parse(fs.readFileSync(`${process.env["PROJECT_DIR"]}/${projectId}.json`).toString());
    }
    catch (e){
        console.error(e);
        return null;
    }
}
