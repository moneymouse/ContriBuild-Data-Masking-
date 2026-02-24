import {
    Model,
    Table,
    Column,
    DataType, AllowNull,
} from "sequelize-typescript";

@Table({
    freezeTableName: true,
    timestamps: false,
    modelName: "Admin"
})
export default class Admin extends Model{
    @AllowNull(false)
    @Column(DataType.BIGINT)
    userId: string;

    @AllowNull(false)
    @Column(DataType.BIGINT)
    projectId: string;
}