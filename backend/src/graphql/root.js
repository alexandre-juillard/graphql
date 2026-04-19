const userService = require("../services/userService")
const { ensureAuthorizedMutation } = require("../config/auth")

const authorizeMutation = context => {
    ensureAuthorizedMutation(context?.mutationToken)
}

const resolvers = {
    Query: {
        hello: () => {
            return "Hello world!"
        },
        test: () => {
            return "toto"
        },
        me: async (_, { id }) => {
            return userService.getUserById(id)
        },
        allUsers: async () => {
            return userService.getAllUsers()
        },
        filterUsers: async (_, { filters }) => {
            return userService.filterUsers(filters)
        },
        getUser: async (_, { id, email }) => {
            if (id !== undefined && id !== null) {
                return userService.getUserById(id)
            }

            if (email) {
                return userService.getUserByEmail(email)
            }

            return null
        },
        searchUsers: async (_, { filters, pagination }) => {
            return userService.searchUsers(filters, pagination)
        },
    },
    Mutation: {
        validateUniqueEmail: async (_, { email, excludedUserId }, context) => {
            authorizeMutation(context)
            return userService.validateUniqueEmail(email, excludedUserId)
        },
        createUser: async (_, { input }, context) => {
            authorizeMutation(context)
            return userService.createUser(input)
        },
        createUsers: async (_, { inputs }, context) => {
            authorizeMutation(context)
            return userService.createUsers(inputs)
        },
        updateUser: async (_, { id, input }, context) => {
            authorizeMutation(context)
            return userService.updateUser(id, input)
        },
        deleteUser: async (_, { id }, context) => {
            authorizeMutation(context)
            return userService.deleteUser(id)
        },
    },
}

module.exports = resolvers