import {
    AutoIncrement,
    Model,
    Table,
    Column,
    PrimaryKey,
    BelongsToMany,
    ForeignKey,
    DataType, BelongsTo, Default, BeforeCreate, HasMany
} from "sequelize-typescript";
import UserCard from "./User.model";
import Contribution from "./Contribution.model";
import Project from "./Project.model";
import uid from "../snowflake";
import snowflake from "../snowflake";

type Option<Model> = {
    through?: Partial<Model>
}

@Table({
    freezeTableName:true,
    timestamps:false,
    modelName:"Task",
})
/*
*   Task id store in mysql.Task's detail store in `project.id`.json
*   `Task` ManyToMany `UserCard` through `Contribution` by `Hunters`
**/
export default class Task extends Model {

    @PrimaryKey
    @Column(DataType.BIGINT)
    id!: string;

    @BeforeCreate
    static setSnowflake(instance:Task){
        instance.id = snowflake.generate();
    }

    @BelongsToMany(()=>UserCard,()=>Contribution)
    // The User who take this task
    hunters?: Array<UserCard & { Contribution: Contribution }>;

    @BelongsTo(()=>Project)
    project: Project;

    @ForeignKey(()=>Project)
    @Column(DataType.BIGINT)
    projectId?: string

    @Default(true)
    @Column(DataType.BOOLEAN)
    displayed?:boolean
}
