import z from "zod";
import { Types } from "mongoose";

export const generalRules = {

id:z.string().refine((value) => {
    Types.ObjectId.isValid(value)? true : false}),

file: z.object({
    fieldname: z.string(),
    originalname: z.string(),
    encoding: z.string(),
    mimetype: z.string(),
    path: z.string(),
    destination: z.string(),
    filename: z.string(),
    size: z.number()
}),
email: z.string().email(),
password: z.string().min(6).max(100),
token: z.object({
    "authorization": z.string(),
    "connection": z.string(),
    "accept-encoding": z.string(),
    "accept": z.string(),
    "user-agent": z.string(),
    "host": z.string(),
    "content-length": z.string(),
    "postman-token": z.string(),
    "cache-control": z.string()
}).strict()

}


