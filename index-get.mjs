import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";

// Inisialisasi Client
const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

export const handler = async (event) => {
    console.log("Event received:", JSON.stringify(event));

    try {
        // Mengambil parameter 'sensor_id' dari URL (jika ada)
        // Contoh URL: /sensor?sensor_id=LDR_01
        const sensorId = event.queryStringParameters?.sensor_id;
        
        let command;
        const tableName = "Sensor_Data";

        if (sensorId) {
            // Jika user mencari sensor spesifik, gunakan Query (Efisien)
            command = new QueryCommand({
                TableName: tableName,
                KeyConditionExpression: "sensor_id = :s_id",
                ExpressionAttributeValues: {
                    ":s_id": String(sensorId)
                },
                Limit: 20,
                ScanIndexForward: false // Mengurutkan dari data terbaru (descending)
            });
        } else {
            // Jika tidak ada parameter, ambil semua data (Scan)
            command = new ScanCommand({
                TableName: tableName,
                Limit: 20
            });
        }

        const response = await docClient.send(command);

        return {
            statusCode: 200,
            headers: {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*" // Mengizinkan akses dari browser (CORS)
            },
            body: JSON.stringify({
                count: response.Count,
                results: response.Items
            })
        };

    } catch (error) {
        console.error("Error detail:", error);
        return {
            statusCode: 500,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                message: "Gagal mengambil data", 
                error: error.message 
            })
        };
    }
};