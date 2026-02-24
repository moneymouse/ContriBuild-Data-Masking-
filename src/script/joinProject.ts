import Project from "../models/Project.model";
import UserCard from "../models/User.model";
import {userMgr} from "../managers/UserManager";

export async function joinProject(address: string){
    // const user = await UserCard.findOne({where: {address: address}});
    // if(!user){
    //     await UserCard.create({
    //         userId: uid.generate(),
    //         address: address
    //     })
    // }
    const [user, isCreated] = await userMgr().initUser(address)
    const projects = await Project.findAll();
    for (const project of projects) {
        await project.$add("user", user.userId);
    }
}
