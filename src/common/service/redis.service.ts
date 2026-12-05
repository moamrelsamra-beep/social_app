import { Types } from "mongoose"; 
import { RedisClientType } from "redis"; 
import  redis_client  from "../../DB/redis.connection"; 

class RedisService {
    private readonly redis_client = redis_client as unknown as RedisClientType; 

    // incr = async (key: string) => {
    //     try {
    //         return await this.redis_client.incr(key)
    //     } catch (error) {
    //         console.log(error, "\nredis incr failed");
    //     }
    // }
    setValue = async ({key, value, ttl} :{key: string, value: string, ttl?: number} ) => {
    try {
        value = typeof value == "string" ? value : JSON.stringify(value)
        ttl ?
        await this.redis_client.set(key, value, {EX: ttl}) :
        await this.redis_client.set(key, value)
    } catch (error) {
        console.log(error,"\nredis setValue failed");
        
    }
}


 update = async ({key, value, ttl} :{key: string, value: string, ttl?: number} ) => {
    try {
        if(!await this.redis_client.exists(key)) return 0

        return ttl?
        await this.redis_client.set(key, value, {EX:  ttl}) :
        await this.redis_client.set(key, value)
    } catch (error) {
        console.log(error,"\nredis update failed");
        
    }
}


 getValue = async (key: string) => {
    try {

        try {
         return JSON.parse(await this.redis_client.get(key) as string)

        } catch (error) {
            return await this.redis_client.get(key)
        }
    } catch (error) {
        console.log(error,"\nredis get failed");
        
    }
}


 ttl = async (key:string) => {
    try {

        return await this.redis_client.ttl(key)
    } catch (error) {
        console.log(error,"\nredis ttl failed");
        
    }
}


 exists = async (key:string) => {
    try {

        return await this.redis_client.exists(key)
    } catch (error) {
        console.log(error,"\nredis exists failed");
        
    }
}


 expire = async ({key, ttl} :{key: string, ttl: number}) => {
    try {

        return await this.redis_client.expire(key, ttl)
    } catch (error) {
        console.log(error,"\nredis expire failed");
        
    }
}




 deleteKey = async (key: string) => {
    try {
        if(!key?.length) return 0   

        return await this.redis_client.del(key)
    } catch (error) {
        console.log(error,"\nredis deleteKey failed");
        
    }
}

 keys = async (key: string) => {
    try {
               
        return await this.redis_client.keys(`${key}*`)
    } catch (error) {
        console.log(error,"\nredis keys failed");
        
    }
}

 incr = async (key: string) => {
    try {
               
        return await this.redis_client.incr(key)
    } catch (error) {
        console.log(error,"\nredis increment failed");
        
    }
}

    key(userId: Types.ObjectId) {
        return `user:FCM:${userId}`;
    }

    async addFCM({ userId, FCMToken }: { userId: Types.ObjectId, FCMToken: string }) {
        return await this.redis_client.sAdd(this.key(userId), FCMToken);
    }

    async removeFCM({ userId, FCMToken }: { userId: Types.ObjectId, FCMToken: string }) {
        return await this.redis_client.sRem(this.key(userId), FCMToken);
    }

    async getFCMs(userId: Types.ObjectId) {
        return await this.redis_client.sMembers(this.key(userId));
    }

    async hasFCMs(userId: Types.ObjectId) {
        return await this.redis_client.sCard(this.key(userId));
    }

    async removeFCMUser(userId: Types.ObjectId) {
        return await this.redis_client.del(this.key(userId));
    }
}

export default new RedisService() 