const { createApp } = require("./app")
const { connectToDatabase } = require("./config/database")
const { port } = require("./config/env")

const startServer = async () => {
    await connectToDatabase()
    const app = await createApp()

    app.listen(port, () => {
        console.log(`Running an Express API server at http://localhost:${port}/graphql`)
    })
}

module.exports = {
    startServer,
}