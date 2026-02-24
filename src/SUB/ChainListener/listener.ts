import {getContract} from "../../utils/passcardUtils";
import PassCard, {QualityType} from "../../models/PassCard.model";

export class ChainListener{
    listen(contract: any, quality: QualityType){
        console.log(`start listening ${quality}`);
        return new Promise((resolve, reject) => {
            contract.events.Transfer({filter:{from:"0x0000000000000000000000000000000000000000"}},(err,event)=>{console.log(`event:${event}\n err:${err}`)})
                .on("connected", function (subscriptionId){
                    console.log(`listening to ${subscriptionId}`);
                    resolve(subscriptionId);
                })
                .on("data", function (event){
                    const value = event.returnValues;
                    PassCard.create({
                        address: value.to,
                        tokenId: value.tokenId,
                        quality
                    }).catch(console.log);
                });
        });
    }

    async start(){
        try{
            await this.listen(getContract(QualityType.Pro),QualityType.Pro);
            await this.listen(getContract(QualityType.Premium),QualityType.Premium);
            await this.listen(getContract(QualityType.Standard),QualityType.Standard);
        }
        catch (e) {
            console.log(e);
        }
    }
}
