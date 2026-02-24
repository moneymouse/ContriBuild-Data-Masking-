import fs from "fs";
import Project from "../models/Project.model";
import Task from "../models/Task.model";
import {BaseError} from "../routers/utils/ResponseFactory";


export async function asyncProjectData() {
    try {
        const ids: string[] = await findDBProjectsIds();
        const dataDirPath = process.env['PROJECT_DIR']
        const dir = fs.readdirSync(dataDirPath);
        for (const file of dir) {
            const filePath = dataDirPath + "/" + file;
            const stringData = fs.readFileSync(filePath, 'utf-8');
            const jsonData = JSON.parse(stringData);
            const pId = jsonData.Basic.id;
            if(!ids.includes(pId)){
                //项目为新建的，数据库中尚未存在
                await Project.create({
                    id: pId,
                    domain: jsonData.Basic.domain
                });
                //同时对其任务进行数据库Task同步
                for (const task of jsonData.Tasks) {
                    await asyncCreateTask(pId, task.id);
                }
            }else{
                //项目已经存在，更新新添加的Task
               if(jsonData.Tasks.length !== 0){
                   const tasksFromDB = await findDBTaskIdsForProject(pId);
                   const taskIdsFromDB: string[] = [];
                   for (const task of tasksFromDB) {
                       taskIdsFromDB.push((task.id));
                   }
                   //如果数据库中不存在而文件中存在，将文件中的task数据存入数据库
                   for (const taskFromFile of jsonData.Tasks) {
                       if(!taskIdsFromDB.includes((taskFromFile.id))){
                          await asyncCreateTask(pId, taskFromFile.id);
                       }
                   }
               }
            }
            // //更新Json文件
            // const data: string = JSON.stringify(jsonData);
            // fs.writeFileSync(file,data);
        }
    } catch (err) {
        console.log(`[ProjectData Async Error] ${err}`);
        throw new BaseError(400, "ProjectData Async Error");
    }
}

async function findDBProjectsIds(){
    const projectsFromDB = await Project.findAll();
    const res: string[] = [];
    for (const project of projectsFromDB) {
        res.push(project.id);
    }
    return res;
}

async function findDBTaskIdsForProject(projectId: string){
    return await Task.findAll({
        where: {
            projectId: projectId
        }
    });
}

//将一个项目对应的Task存入数据库，返回存入记录的id
async function asyncCreateTask(pId: string, taskId: string){
    await Task.create({
        id: taskId,
        projectId: pId
    })
}
