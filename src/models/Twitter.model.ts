import {
  Model,
  Table,
  Column,
  BelongsTo,
  PrimaryKey,
  AutoIncrement,
  DataType,
  Unique,
  AllowNull, ForeignKey, AfterCreate, AfterFind
} from "sequelize-typescript";
import UserCard from "./User.model";
import {auth} from "twitter-api-sdk";
import {BaseError, TwitterExpired} from "../routers/utils/ResponseFactory";
import {HookReturn} from "sequelize/types/hooks";
import {Attributes, FindOptions, ModelStatic} from "sequelize/types/model";
import {twitterMgr} from "../managers/TwitterManager";

@Table({timestamps:false,freezeTableName:true,modelName:"TwitterCard"})
export default class TwitterCard extends Model{
  @AutoIncrement
  @PrimaryKey
  @Column(DataType.BIGINT)
  id!: string;

  @AllowNull(false)
  @Column
  twitterName!: string;

  @AllowNull(false)
  @Unique
  // TODO: 完善token过期后的异常处理
  @Column({
    type: DataType.STRING(100),
    // get(this: TwitterCard) {
    //   if (Date.now() >= this.expireTime)
    //     // this.destroy().then(); // TODO: 删除自己数据，以便重新授权
    //     throw new TwitterExpired({userId:this.userId});
    //   return this.getDataValue("twitterToken");
    // }
  })
  twitterToken!: string;

  @Column({
    type: DataType.DATE,
    get(this) {
      return (new Date(this.getDataValue("expireTime"))).getTime();
    }
  })
  expireTime?: number;

  @AllowNull(true)
  @Column(DataType.STRING(100))
  twitterSecret: string;

  @BelongsTo(()=>UserCard)
  user?: UserCard;

  @ForeignKey(()=>UserCard)
  @Column(DataType.BIGINT)
  userId?: string;

  @AfterFind
  private static async onAfterFind(instance: TwitterCard) {
    console.log("onAfterFind", instance);
    if (instance && Date.now() >= instance.expireTime) {
      // 如果过期
      console.log("Token Expired!");
      await twitterMgr().refreshTwitterToken(instance);
    }
  }

  // static afterFind<M extends Model>(
  //   this: ModelStatic<M>,
  //   name?: string | ((instancesOrInstance: readonly M[] | M | null, options: FindOptions<Attributes<M>>) => HookReturn),
  //   fn?: (instancesOrInstance: readonly M[] | M | null, options: FindOptions<Attributes<M>>) => HookReturn
  // ) {
  //   console.log("afterFind", this, name, fn);
  // }
}

