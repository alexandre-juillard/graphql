const express = require("express")
const { ApolloServer } = require("@apollo/server")
const { expressMiddleware } = require("@as-integrations/express5")
const cors = require("cors")

const { extractMutationToken } = require("./config/auth")
const typeDefs = require("./graphql/schema")
const resolvers = require("./graphql/root")

const createApp = async () => {
    const app = express()
    const apolloServer = new ApolloServer({
        typeDefs,
        resolvers,
        introspection: true,
    })

    await apolloServer.start()

    app.use(
        "/graphql",
        cors({
            origin: ["http://localhost:5173"],
            allowedHeaders: ["Content-Type", "Authorization", "x-api-token"],
        }),
        express.json(),
        expressMiddleware(apolloServer, {
            context: async ({ req }) => ({
                mutationToken: extractMutationToken(req),
            }),
        })
    )

    return app
}

module.exports = {
    createApp,
}