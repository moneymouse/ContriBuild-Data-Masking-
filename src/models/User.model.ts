import {
    Table,
    Column,
    Model,
    HasMany,
    DataType,
    PrimaryKey,
    AutoIncrement,
    Unique,
    IsEmail,
    AllowNull,
    BelongsToMany,
    HasOne, Default, BeforeCreate
} from 'sequelize-typescript'
import Task from "./Task.model";
import Contribution from "./Contribution.model";
import Honor from "./Honor.model";
import Badge from "./Badge.model";
import TwitterCard from "./Twitter.model";
import DiscordCard from "./Discord.model";
import snowflake from "../snowflake";
import Project from "./Project.model";
import Participant from "./Participant.model";

@Table({
    freezeTableName: true,
    modelName:"UserCard"
})
export default class UserCard extends Model {
    @PrimaryKey
    @Column(DataType.BIGINT)
    userId!: string;

    @BeforeCreate
    static setSnowflake(instance:UserCard){
        instance.userId = snowflake.generate();
    }

    @Unique
    @AllowNull(false)
    @Column(DataType.STRING(64))
    address!: string;

    @IsEmail
    @Column(DataType.STRING(64))
    email?: string;

    @Column(DataType.STRING)
    google?: string;

    @Column
    github?: string;

    @BelongsToMany(() => Task, () => Contribution)
    tasks?: Array<Task & { Contribution: Contribution }>;

    @BelongsToMany(() => Badge, () => Honor)
    badges?: Array<Badge & { Honor: Honor }>;

    @BelongsToMany(()=>Project,()=>Participant)
    projects?: Array<Project & { Participant: Participant }>;

    @HasOne(()=>TwitterCard)
    twitter?: TwitterCard;

    @HasOne(()=>DiscordCard)
    discord?: DiscordCard;
}
