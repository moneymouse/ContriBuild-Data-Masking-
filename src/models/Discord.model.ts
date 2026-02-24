import {
  Model,
  Table,
  Column,
  BelongsTo,
  PrimaryKey,
  AutoIncrement,
  DataType,
  Unique,
  AllowNull, ForeignKey, BeforeCreate, Default, AfterFind
} from "sequelize-typescript";
import UserCard from "./User.model";
import snowflake from "../snowflake";
import {twitterMgr} from "../managers/TwitterManager";
import {discordMgr} from "../managers/DiscordManager";

@Table({
  freezeTableName:true,
  timestamps:false,
  modelName: "DiscordCard"
})
export default class DiscordCard extends Model {

  @Default(eval(snowflake.generate()))
  @PrimaryKey
  @Column(DataType.BIGINT)
  id!: string;

  // @BeforeCreate
  // static setSnowflake(instance:DiscordCard){
  //     instance.id = snowflake.generate();
  // }

  @AllowNull(false)
  @Column(DataType.STRING(100))
  discordName!: string;

  @AllowNull(false)
  @Unique
  @Column(DataType.STRING(100))
  discordToken!: string;

  @BelongsTo(() => UserCard)
  user?: UserCard

  @ForeignKey(() => UserCard)
  @Column(DataType.BIGINT)
  userId?: string;

  @AllowNull(true)
  @Column(DataType.STRING(100))
  refresh?: string;

  @Column({
    type: DataType.DATE,
    get(this) {
      return (new Date(this.getDataValue("expireTime"))).getTime();
    }
  })
  expireTime?: number;

  @AfterFind
  private static async refreshToken(instance: DiscordCard){
    console.log("onAfterFind", instance);
    if (instance && Date.now() >= instance.expireTime) {
      // 如果过期
      console.log("Token Expired!");
      const data = await discordMgr().refreshAccessToken(instance);
      instance.refresh = data.refresh_token;
      instance.expireTime = data.expires_in * 1000 + Date.now();
      await instance.save();
    }
  }
}
