// import { App, initializeApp, cert } from "firebase-admin/app";
// import { getMessaging } from "firebase-admin/messaging";
// import { readFileSync } from "node:fs";
// import { join } from "node:path";

// class NotificationService {
//     private client: App;

//     constructor() {
//         this.client = initializeApp({
//             credential: cert(
//                 JSON.parse(
//                     readFileSync(
//                         join(__dirname, "../../config/social-app-firebase-adminsdk-fbsvc-78c932d0ef.json"),
//                         "utf-8"
//                     )
//                 )
//             ),
//         });
//     }

//     async sendNotification({ token, data }: { token: string; data: { title: string; body: string } }) {
//         return await getMessaging(this.client).send({ token, data });
//     }

//     async sendNotifications({ tokens, data }: { tokens: string[]; data: { title: string; body: string } }) {
//         return await getMessaging(this.client).sendEachForMulticast({ tokens, data });
//     }
// }



import { cert, initializeApp, App } from 'firebase-admin/app';
import { getMessaging, Messaging } from 'firebase-admin/messaging';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let fileData = JSON.parse(readFileSync(join(__dirname, "./firebase.json"), { encoding: "utf-8" }))

export class NotificationService {
  private client: App
  private messaging: Messaging

  constructor() {
    this.client = initializeApp({
      credential: cert(fileData)
    })
    this.messaging = getMessaging(this.client)
  }

  async sendNotification({ token, data }: { token: string, data: { title: string, body: string } }) {
    return await getMessaging(this.client).send({ token, data });
    
  }

  async sendNotifications({ tokens, title, body }: { tokens: string[], title: string, body: string }) {
    let messages = tokens.map((token) => {
      return {
        token,
        notification: {
          body,
          title
        }
      }
    })
    console.log(messages)
    try {
      return await this.messaging.sendEach(messages)
    } catch (e) {
      console.log(e)
      return
    }
  }
}
export default new NotificationService();