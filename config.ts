import dotenv from "dotenv";
import { S3Client } from "@aws-sdk/client-s3";

dotenv.config();

export const s3ClientOld = new S3Client({
    region: process.env.AWS_REGION_OLD || "",
    endpoint: process.env.S3_ENDPOINT_OLD || "",
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID_OLD || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY_OLD || "",
    },
    forcePathStyle: true,
});

export const s3ClientNew = new S3Client({
    region: process.env.AWS_REGION_NEW || "",
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID_NEW || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY_NEW || "",
    }, forcePathStyle: true,
}); 
