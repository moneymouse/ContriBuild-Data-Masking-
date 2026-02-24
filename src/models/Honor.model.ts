import {
    Model,
    Table,
    Column,
    ForeignKey, DataType
} from "sequelize-typescript";
import UserCard from "./User.model";
import Badge from "./Badge.model";

@Table({freezeTableName:true,timestamps:false,modelName:"Honor"})
export default class Honor extends Model{
    @ForeignKey(()=>UserCard)
    @Column(DataType.BIGINT)
    userId?: string;

    @ForeignKey(()=>Badge)
    @Column(DataType.BIGINT)
    badgeId?: string;
}