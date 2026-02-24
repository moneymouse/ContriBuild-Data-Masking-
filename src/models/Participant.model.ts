import {
    Model,
    Table,
    Column,
    PrimaryKey,
    ForeignKey,
    AutoIncrement,
    Default,
    AllowNull,
    DataType, BeforeCreate
} from "sequelize-typescript";
import Project from "./Project.model";
import UserCard from "./User.model";
import snowflake from "../snowflake";

@Table({freezeTableName:true,modelName:"Participant"})
export default class Participant extends Model {
    @PrimaryKey
    @AutoIncrement
    @Column
    id!: number;

    @Default(true)
    @Column
        // Whether user follow this project. Leave project will not delete participant record.
    status?: boolean;

    @Default(0)
    @Column
    xp?: number;

    @ForeignKey(() => UserCard)
    @Column(DataType.BIGINT)
    userId?: string;

    @ForeignKey(() => Project)
    @Column(DataType.BIGINT)
    projectId?: string
}