import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// Inisialisasi S3 Client
const s3Client = new S3Client({});

export const handler = async (event) => {
    // Tambahkan pengecekan ini
    if (!event.Records || !Array.isArray(event.Records)) {
        console.log("Event tidak berisi Records. Mengabaikan proses.");
        return { statusCode: 400, body: "Invalid event format" };
    }
    console.log("Processing DynamoDB Stream Records:", JSON.stringify(event.Records));

    try {
        // 1. Ekstrak data dari DynamoDB Stream Records
        const csvRows = event.Records.map(record => {
            if (record.eventName === 'INSERT') {
                const data = record.dynamodb.NewImage;
                
                // Mengambil nilai berdasarkan tipe data di DynamoDB (S = String, N = Number)
                const sensor_id = data.sensor_id?.S || "N/A";
                const timestamp = data.timestamp?.N || Date.now();
                const ldr_value = data.ldr_value?.N || "0";
                const status = data.status?.S || "N/A";

                return `${sensor_id},${timestamp},${ldr_value},${status}`;
            }
            return null;
        }).filter(row => row !== null);

        if (csvRows.length === 0) {
            console.log("No new INSERT records to process.");
            return;
        }

        // 2. Tambahkan Header CSV
        const header = "sensor_id,timestamp,ldr_value,status";
        const csvContent = [header, ...csvRows].join("\n");

        // 3. Tentukan Nama File Unik
        const fileName = `ldr_data_${Date.now()}.csv`;
        const bucketName = "iot-analytic-data-20210202"; // GANTI DENGAN NAMA BUCKET ANDA

        // 4. Upload ke S3
        await s3Client.send(new PutObjectCommand({
            Bucket: bucketName,
            Key: `raw-csv/${fileName}`,
            Body: csvContent,
            ContentType: "text/csv"
        }));

        console.log(`Successfully uploaded ${fileName} to ${bucketName}`);

        return {
            statusCode: 200,
            body: JSON.stringify({ message: "CSV Created", file: fileName })
        };

    } catch (error) {
        console.error("Error processing stream:", error);
        throw error; // Melempar error agar Lambda melakukan retry jika diperlukan
    }
};