const typeDefs = `
    type Query {
        hello: String,
        test: String,
        me(id: Int = 1): User,
        allUsers: [User!]!,
        filterUsers(filters: UserFilter!): [User!]!,
        getUser(id: Int, email: String): User,
        searchUsers(filters: AdvancedUserFilter!, pagination: PaginationInput!): UserPage!
    }

    type Mutation {
        validateUniqueEmail(email: String!, excludedUserId: Int): UniqueEmailResponse!
        createUser(input: CreateUserInput!): User!
        createUsers(inputs: [CreateUserInput!]!): [User!]!
        updateUser(id: Int!, input: UpdateUserInput!): User!
        deleteUser(id: Int!): DeleteResponse!
    }

    type User {
        id: ID!
        name: String!
        email: String!
        age: Int!
    }

    type UserPage {
        data: [User!]!
        total: Int!
        page: Int!
        pageSize: Int!
        totalPages: Int!
    }

    input UserFilter {
        name: String
        email: String
        age: Int
    }

    input AdvancedUserFilter {
        id: Int
        nameContains: String
        emailContains: String
        minAge: Int
        maxAge: Int
    }

    input PaginationInput {
        page: Int! = 1
        pageSize: Int! = 10
    }

    input CreateUserInput {
        name: String!
        email: String!
        age: Int!
        dateCreated: String
    }

    input UpdateUserInput {
        name: String
        email: String
        age: Int
    }

    type DeleteResponse {
        success: Boolean!
        message: String!
        id: Int!
    }

    type UniqueEmailResponse {
        isUnique: Boolean!
        normalizedEmail: String!
        message: String!
    }
`

module.exports = typeDefs