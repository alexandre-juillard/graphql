require("dotenv").config()

const port = process.env.PORT || 4000
const mongoUri = process.env.MONGODB_URI
const mongoDbName = process.env.MONGODB_DB_NAME

module.exports = {
    port,
    mongoUri,
    mongoDbName,
}