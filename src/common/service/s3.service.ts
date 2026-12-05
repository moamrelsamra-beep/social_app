import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  HeadObjectCommand,
  ObjectCannedACL,
  
} from "@aws-sdk/client-s3"
import { getSignedUrl as presign } from "@aws-sdk/s3-request-presigner"
import { Upload } from "@aws-sdk/lib-storage"
import { randomUUID } from "node:crypto"
import { createReadStream } from "node:fs"
import { storeEnum } from "../enum/multer.enum.js"

const AWS_BUCKET_NAME = process.env.AWS_BUCKET_NAME as string

export class S3Service {
  private client = new S3Client({
    region: process.env.AWS_REGION as string,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
    },
  })
  // Upload a small file from memory (multer memoryStorage)
async uploadFile({
  file,
  path = "General",
}: {
  file: Express.Multer.File
  path?: string
}) {
  const Key = `social_media_app/${path}/${randomUUID()}__${file.originalname}`
  await this.client.send(
    new PutObjectCommand({
      Bucket: AWS_BUCKET_NAME,
      Key,
      Body: file.buffer,
      ContentType: file.mimetype,
    })
  )
  return Key
}

// Upload a large file from disk (multer diskStorage), uses multipart upload
async uploadLargeFile({
  file,
  path = "General",
}: {
  file: Express.Multer.File
  path?: string
}) {
  const Key = `social_media_app/${path}/${randomUUID()}__${file.originalname}`
  const upload = new Upload({
    client: this.client,
    params: {
      Bucket: AWS_BUCKET_NAME,
      Key,
      Body: createReadStream(file.path),
      ContentType: file.mimetype,
    },
  })
  await upload.done()
  return Key
}

// Download a file (returns a stream in Body)
async getFile(Key: string) {
  return this.client.send(
    new GetObjectCommand({ Bucket: AWS_BUCKET_NAME, Key })
  )
}

// Delete one file
async deleteFile(Key: string) {
  return this.client.send(
    new DeleteObjectCommand({ Bucket: AWS_BUCKET_NAME, Key })
  )
}

// Delete many files at once (max 1000 per call)
async deleteFiles(Keys: string[]) {
  return this.client.send(
    new DeleteObjectsCommand({
      Bucket: AWS_BUCKET_NAME,
      Delete: { Objects: Keys.map((Key) => ({ Key })), Quiet: false },
    })
  )
}

// List files under a folder/prefix
async listFiles(path: string) {
  const res = await this.client.send(
    new ListObjectsV2Command({
      Bucket: AWS_BUCKET_NAME,
      Prefix: `social_media_app/${path}/`,
    })
  )
  return res.Contents ?? []
}

// Check if a file exists
async fileExists(Key: string) {
  try {
    await this.client.send(
      new HeadObjectCommand({ Bucket: AWS_BUCKET_NAME, Key })
    )
    return true
  } catch {
    return false
  }
}

  async createSignedUrl({
    fileName,
    path = "General",
    ContentType,
    expiresIn = 60,
  }: {
    fileName?: string
    ContentType: string
    expiresIn?: number
    path?: string
  }) {
    const command = new PutObjectCommand({
      Bucket: AWS_BUCKET_NAME,
      Key: `social_media_app/${path}/${randomUUID()}__${fileName}`,
      ContentType,
    })
    const url = await presign(this.client, command, { expiresIn })
    return { url, key: command.input.Key }
  }

  async getSignedUrl(Key: string, expiresIn: number = 60 * 5) {
    const command = new GetObjectCommand({
      Bucket: AWS_BUCKET_NAME,
      Key,
    })
    const url = await presign(this.client, command, { expiresIn })
    return url
  }
   async createPreSignedUrl({
        path,
        ContentType,
        fileName,
        expiresIn = 60
    }: {
        path: string,
        ContentType: string,
        fileName: string,
        expiresIn?: number
    }) {
        const Key = `social_media_app/${path}/${randomUUID()}__${fileName}`
        const command = new PutObjectCommand({
            Bucket: AWS_BUCKET_NAME,
            Key,
            ContentType
        })
        const url = await presign(this.client, command, { expiresIn })
        return { url, Key }
    }

    async getPreSignedUrl({
        Key,
        expiresIn = 60,
        download
    }: {
        Key: string,
        expiresIn?: number,
        download?: string | undefined
    }) {
        const command = new GetObjectCommand({
            Key,
            Bucket: AWS_BUCKET_NAME,
            ResponseContentDisposition: download ? `attachment; filename="${Key.split("/").pop()}"` : undefined
        })
        const url = await presign(this.client, command, { expiresIn })
        return url
    }

   async uploadFiles({
        files,
        path= "General",
        ACL = ObjectCannedACL.private,
        store_type = storeEnum.memory,
        isLarge = false
    }: {
        files: Express.Multer.File[];
        path: string;
        ACL?: ObjectCannedACL;
        store_type?: storeEnum;
        isLarge?: boolean;
    }): Promise<string[]> {
        const keys = await Promise.all(
            files.map(async (file) => {
                const key = `${path}/${randomUUID()}_${file.originalname}`;

                const upload = new Upload({
                    client: this.client,
                    params: {
                        Bucket: process.env.AWS_BUCKET_NAME as string, // guessed
                        Key: key,
                        // memoryStorage بيدّي buffer، و diskStorage بيدّي path
                        Body: file.buffer ?? createReadStream(file.path),
                        ContentType: file.mimetype,
                        ACL,
                    },
                });

                await upload.done();
                return key;
            })
        );

        return keys;
    }
}

