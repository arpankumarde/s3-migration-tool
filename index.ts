import {
    CopyObjectCommand,
    ListObjectsCommand,
    GetObjectCommand,
    PutObjectCommand,
    type S3Client
} from "@aws-sdk/client-s3";
import { s3ClientOld, s3ClientNew } from "./config";


async function listObjects(s3Client: S3Client, bucket: string) {
    const listObjectsCommand = new ListObjectsCommand({
        Bucket: bucket,
    });
    const response = await s3Client.send(listObjectsCommand);
    return response.Contents;
}

/**
 * Copies a single object from source bucket to destination bucket
 * @param sourceClient S3 client for the source bucket
 * @param sourceBucket Source bucket name
 * @param destClient S3 client for the destination bucket
 * @param destBucket Destination bucket name
 * @param key Object key/path to copy
 */
async function copyObject(
    sourceClient: S3Client,
    sourceBucket: string,
    destClient: S3Client,
    destBucket: string,
    key: string
): Promise<void> {
    try {
        // Get the object from source bucket
        const getObjectCommand = new GetObjectCommand({
            Bucket: sourceBucket,
            Key: key,
        });

        const sourceObject = await sourceClient.send(getObjectCommand);

        // Convert the stream to a buffer
        const chunks: Uint8Array[] = [];
        if (sourceObject.Body) {
            for await (const chunk of sourceObject.Body as any) {
                chunks.push(chunk);
            }
        }
        const body = Buffer.concat(chunks);

        // Put the object to destination bucket with same key
        const putObjectCommand = new PutObjectCommand({
            Bucket: destBucket,
            Key: key,
            Body: body,
            ContentType: sourceObject.ContentType,
            Metadata: sourceObject.Metadata,
            // Preserve other metadata if needed
            ...(sourceObject.CacheControl && { CacheControl: sourceObject.CacheControl }),
            ...(sourceObject.ContentDisposition && { ContentDisposition: sourceObject.ContentDisposition }),
            ...(sourceObject.ContentEncoding && { ContentEncoding: sourceObject.ContentEncoding }),
            ...(sourceObject.ContentLanguage && { ContentLanguage: sourceObject.ContentLanguage }),
            ...(sourceObject.Expires && { Expires: sourceObject.Expires }),
        });

        await destClient.send(putObjectCommand);
        console.log(`Copied: ${key}`);
    } catch (error) {
        console.error(`Error copying ${key}:`, error);
        throw error;
    }
}

/**
 * Copies all objects from source bucket to destination bucket, maintaining the same path/key
 * @param sourceClient S3 client for the source bucket
 * @param sourceBucket Source bucket name
 * @param destClient S3 client for the destination bucket
 * @param destBucket Destination bucket name
 * @param prefix Optional prefix to filter objects (e.g., 'folder/')
 */
async function copyBucket(
    sourceClient: S3Client,
    sourceBucket: string,
    destClient: S3Client,
    destBucket: string,
    prefix?: string
): Promise<void> {
    try {
        const listObjectsCommand = new ListObjectsCommand({
            Bucket: sourceBucket,
            Prefix: prefix,
        });

        const response = await sourceClient.send(listObjectsCommand);
        const objects = response.Contents || [];

        console.log(`Found ${objects.length} objects to copy`);

        // Copy each object
        for (const object of objects) {
            if (object.Key) {
                await copyObject(sourceClient, sourceBucket, destClient, destBucket, object.Key);
            }
        }

        console.log(`Successfully copied ${objects.length} objects`);
    } catch (error) {
        console.error("Error copying bucket:", error);
        throw error;
    }
}



async function main() {
    const sourceBucket = process.env.S3_BUCKET_OLD || "";
    const destBucket = process.env.S3_BUCKET_NEW || "";

    const contentsOld = await listObjects(s3ClientOld, sourceBucket);
    const contentsNew = await listObjects(s3ClientNew, destBucket);
    console.log(`Source bucket objects: ${contentsOld?.length}`);
    console.log(`Destination bucket objects: ${contentsNew?.length}`);

    // Example: Copy all objects from source to destination
    // Uncomment the line below to perform the copy
    await copyBucket(s3ClientOld, sourceBucket, s3ClientNew, destBucket);

    // Example: Copy objects with a specific prefix
    // await copyBucket(s3ClientOld, sourceBucket, s3ClientNew, destBucket, "folder/");
}

main();