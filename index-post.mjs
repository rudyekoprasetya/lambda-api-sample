import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

// Inisialisasi Client di luar handler agar koneksi dapat digunakan kembali (reused)
const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

export const handler = async (event) => {
    console.log("Event received:", JSON.stringify(event));

    try {
        // Mendapatkan data dari body request
        // Jika dikirim dari API Gateway, body biasanya berupa string JSON
        const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
        
        const { sensor_id, ldr_value } = body;

        // Validasi sederhana
        if (!sensor_id || ldr_value === undefined) {
            return {
                statusCode: 400,
                body: JSON.stringify({ message: "sensor_id dan ldr_value wajib diisi" })
            };
        }

        // Tentukan status berdasarkan nilai LDR
        const status = ldr_value > 500 ? "Gelap" : "Terang";

        const params = {
            TableName: "Sensor_Data",
            Item: {
                sensor_id: String(sensor_id),
                timestamp: Date.now(), // Sort Key
                ldr_value: Number(ldr_value),
                status: status
            }
        };

        // Simpan ke DynamoDB
        await docClient.send(new PutCommand(params));

        return {
            statusCode: 201,
            headers: {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*" // Menangani CORS
            },
            body: JSON.stringify({ 
                message: "Data sensor berhasil disimpan",
                data: params.Item 
            })
        };

    } catch (error) {
        console.error("Error detail:", error);
        return {
            statusCode: 500,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                message: "Gagal menyimpan data", 
                error: error.message 
            })
        };
    }
};