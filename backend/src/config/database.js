const mongoose = require("mongoose")

const { mongoUri, mongoDbName } = require("./env")

const connectToDatabase = async () => {
    if (!mongoUri) {
        throw new Error("MONGODB_URI is missing. Add it to your environment before starting the server.")
    }

    const connectionOptions = {}

    if (mongoDbName) {
        connectionOptions.dbName = mongoDbName
    }

    await mongoose.connect(mongoUri, connectionOptions)
}

module.exports = {
    connectToDatabase,
}