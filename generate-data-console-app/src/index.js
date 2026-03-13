require('dotenv').config();
const mongodb = require('mongodb');

const dbNames = ["testdb1", "testdb2", "testdb3"];
const docsPerDb = 100;
const connectionString = process.env.CONNECTION_STRING || 'mongodb://localhost:27017';

console.log('Starting data generation...', connectionString);

async function main () {
    const client = new mongodb.MongoClient(connectionString);

    await client.connect();
    console.log('Connected to MongoDB');

    while (true) {
        await insertData(client);
        const delayTime = Math.random() * 5000;
        console.log(`Batch inserted, waiting for ${delayTime.toFixed(0)} ms before next batch...`);
        await delay(delayTime);
    }
}

main().catch(err => {
    console.error('Error connecting to MongoDB:', err);
    process.exit(1);
});

/**
 * 
 * @param {*} client 
 */
async function insertData(client) {
    for (const dbName of dbNames) {
        const collection = client.db(dbName).collection('people');

        const batch = [];
        const runId = new Date().getTime();

        for (let i = 0; i < docsPerDb; i++) {
            batch.push({
                name: `User_${runId}_${i}`,
                age: Math.floor(Math.random() * 60) + 18,
                createdAt: new Date()
            });
        }

        await collection.insertMany(batch);

        console.log(`Inserted ${docsPerDb} docs into ${dbName}.people`);
    }
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}