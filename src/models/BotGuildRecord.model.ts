import {
    AllowNull,
    BeforeCreate,
    Column,
    DataType, ForeignKey,
    Model,
    PrimaryKey,
    Table, Unique
} from "sequelize-typescript";
import snowflake from "../snowflake";
import UserCard from "./User.model";
import Project from "./Project.model";
@Table({
    freezeTableName: true,
    timestamps: true,
    modelName:"BotGuildRecord"
})
export default class BotGuildRecord extends Model {

    @PrimaryKey
    @Column(DataType.BIGINT)
    id!: string;

    @BeforeCreate
    static setSnowflake(instance:BotGuildRecord){
        instance.id = snowflake.generate();
    }

    @AllowNull(false)
    @Unique
    @Column(DataType.STRING(40))
    guildId!: string;

    @AllowNull(true)
    @Column(DataType.BOOLEAN)
    isDeleted?: boolean = false;

    @ForeignKey(() => Project)
    @AllowNull(true)
    @Column(DataType.STRING(40))
    projectId?: string;
}
