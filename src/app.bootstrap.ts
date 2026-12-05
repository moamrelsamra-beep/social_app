import {PORT} from "./config/config.service";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import {rateLimit} from "express-rate-limit";
import { AppError, GlobalErrorHandling } from "./common/utils/globalErrorHandling";
import authRouter from "./modules/auth/auth.controller.js";
import userRouter from "./modules/user/user.controller.js";
import connectionDB from "./DB/connectionDB.js";
import  RedisService  from "./DB/redis.connection.js";
import "./common/types/request.type"
import { S3Service } from "./common/service/s3.service.js";
import { NotificationService } from "./common/service/notifictaion.service.js";
import { title } from "process";
const app = express();
const port =PORT;
const limiter = rateLimit({
  windowMs: 15*60*1000, // 15 minutes
  limit: 200,
 message:{
   success: false,
   message: "Game over!!"
}
})

// auth routes (login, OTP, reset...) are the favorite target of attackers -> stricter limit
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { success: false, message: "Too many attempts, please try again later" }
})

const bootstarp = async () => {

    app.use(express.json(), cors(), helmet(), limiter);

    await connectionDB()
    await RedisService.connect()

    app.get('/', (req: Request, res: Response, next: NextFunction) => {
        res.status(200).json({ message: "Hello World!" });
    });
        
    app.use("/auth", authLimiter, authRouter);
    app.use("/users", userRouter);


    app.post("/send-notification", async (req: Request, res: Response, next: NextFunction) => {
        console.log(req.body)
        await NotificationService.sendNotification({
            token: req.body.token,
            data: {
            title:"HIIII",
            body: "HII tany"
            }
        })
        res.status(200).json({ message: "Notification sent" })
    }
    )
    


    app.delete("/upload", async (req: Request, res: Response, next: NextFunction) => {
        const { keys } = req.body as { keys: string[] }
        const data = await new S3Service().deleteFiles(keys)

        res.status(200).json({ data })
    })

    app.get("/upload/pre-signed/*path", async (req: Request, res: Response, next: NextFunction) => {
        const { path } = req.params as { path: string[] }
        const Key = path.join("/")
        const { download } = req.query as { download: string }
        const url = await new S3Service().getPreSignedUrl({ Key, download })  // ...cut off
        res.status(200).json({ url })
    })

    app.get("/upload/*path", async (req: Request, res: Response, next: NextFunction) => {
        const { path } = req.params as { path: string[] }
        const Key = path.join("/")
        const { download } = req.query
        const result = await new S3Service().getFile(Key)
        const stream = result.Body as NodeJS.ReadableStream
        res.setHeader("Content-type", result.ContentType!)
        res.setHeader("cross-origin-resource-policy", "cross-origin")
        if (download && download == "true") {
            res.setHeader("Content-Disposition", `attachment; filename="${path.pop()}"`)
        }
    })
     


    app.use("{/*demo}",  (req: Request, res: Response, next: NextFunction)=> {
       throw new AppError (`Url: ${req.originalUrl} with method ${req.method} not found`, 404)
       // res.status(404).json({})})
       })

       app.use(GlobalErrorHandling)
       
       app.use((err: AppError, req: Request, res: Response, next: NextFunction) => {
        const statusCode = err.statusCode || 500
        res.status(statusCode).json({
            message: err.message,
            statusCode,
            stack: err.stack
        })
    })
       

    app.listen(port, () => console.log(`Example app is listening on port ${port}`));
}

export default bootstarp;