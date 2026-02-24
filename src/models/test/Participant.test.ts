import UserCard from "../User.model";
import Project from "../Project.model";

it("test participant",async ()=>{
    const user = await UserCard.findOne({where:{address:"0x231242324"}});
    const project = await Project.findOne({where:{domain:"saanhoi"}});
    await user.$set("projects",[project]);
    const u = await project.$get("users",{attributes: ["address"]});
    expect(u).toBeInstanceOf(Array);
    expect(u[0].Participant).toHaveProperty("xp")
});