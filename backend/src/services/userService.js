const Counter = require("../models/Counter")
const User = require("../models/User")

const isBlank = value => typeof value !== "string" || value.trim() === ""

const isInvalidAge = value => !Number.isInteger(value) || value < 0

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const toUserResponse = user => ({
    id: user.id,
    name: user.name,
    email: user.email,
    age: user.age,
})

const getNextSequence = async sequenceName => {
    const counter = await Counter.findOneAndUpdate(
        { _id: sequenceName },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean()

    return counter.seq
}

const ensureUniqueEmail = async (email, excludedUserId) => {
    const existingUser = await User.findOne({ email }).lean()

    if (existingUser && existingUser.id !== excludedUserId) {
        throw new Error(`User with email ${email} already exists.`)
    }
}

const buildExactFilterQuery = filters => {
    const query = {}

    if (filters.name) {
        query.name = { $regex: escapeRegex(filters.name.trim()), $options: "i" }
    }

    if (filters.email) {
        query.email = { $regex: escapeRegex(filters.email.trim().toLowerCase()), $options: "i" }
    }

    if (filters.age !== undefined) {
        query.age = filters.age
    }

    return query
}

const buildAdvancedFilterQuery = filters => {
    const query = {}

    if (filters.id !== undefined) {
        query.id = filters.id
    }

    if (filters.nameContains) {
        query.name = { $regex: escapeRegex(filters.nameContains.trim()), $options: "i" }
    }

    if (filters.emailContains) {
        query.email = { $regex: escapeRegex(filters.emailContains.trim().toLowerCase()), $options: "i" }
    }

    if (filters.minAge !== undefined || filters.maxAge !== undefined) {
        query.age = {}

        if (filters.minAge !== undefined) {
            query.age.$gte = filters.minAge
        }

        if (filters.maxAge !== undefined) {
            query.age.$lte = filters.maxAge
        }
    }

    return query
}

const validateCreateUserInput = input => {
    if (!input || isBlank(input.name) || isBlank(input.email) || input.age === undefined || input.age === null) {
        throw new Error("tous les les champs sont requis et ne peuvent pas être vides.")
    }

    if (isInvalidAge(input.age)) {
        throw new Error("Age must be a positive integer or zero.")
    }
}

const validateUniqueEmail = async (email, excludedUserId) => {
    if (isBlank(email)) {
        throw new Error("Email cannot be empty.")
    }

    const normalizedEmail = email.trim().toLowerCase()
    const existingUser = await User.findOne({ email: normalizedEmail }).lean()
    const isUnique = !existingUser || existingUser.id === excludedUserId

    return {
        isUnique,
        normalizedEmail,
        message: isUnique
            ? "Email is available."
            : `User with email ${normalizedEmail} already exists.`,
    }
}

const createUser = async input => {
    validateCreateUserInput(input)

    const email = input.email.trim().toLowerCase()
    await ensureUniqueEmail(email)

    const newUser = await User.create({
        id: await getNextSequence("users"),
        name: input.name.trim(),
        email,
        age: input.age,
    })

    return toUserResponse(newUser)
}

const createUsers = async inputs => {
    const createdUsers = []

    for (const input of inputs) {
        createdUsers.push(await createUser(input))
    }

    return createdUsers
}

const getUserById = async id => {
    const user = await User.findOne({ id: parseInt(id, 10) }).lean()
    return user ? toUserResponse(user) : null
}

const getUserByEmail = async email => {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).lean()
    return user ? toUserResponse(user) : null
}

const getAllUsers = async () => {
    const users = await User.find().sort({ id: 1 }).lean()
    return users.map(toUserResponse)
}

const filterUsers = async filters => {
    const users = await User.find(buildExactFilterQuery(filters)).sort({ id: 1 }).lean()
    return users.map(toUserResponse)
}

const searchUsers = async (filters, pagination) => {
    const providedCriteria = [
        filters.id !== undefined,
        !!filters.nameContains,
        !!filters.emailContains,
        filters.minAge !== undefined,
        filters.maxAge !== undefined,
    ].filter(Boolean).length

    if (providedCriteria < 2) {
        throw new Error("You must provide at least 2 search criteria.")
    }

    const page = pagination.page > 0 ? pagination.page : 1
    const pageSize = pagination.pageSize > 0 ? pagination.pageSize : 10
    const query = buildAdvancedFilterQuery(filters)
    const total = await User.countDocuments(query)
    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const offset = (page - 1) * pageSize
    const data = await User.find(query).sort({ id: 1 }).skip(offset).limit(pageSize).lean()

    return {
        data: data.map(toUserResponse),
        total,
        page,
        pageSize,
        totalPages,
    }
}

const updateUser = async (id, input) => {
    const user = await User.findOne({ id: parseInt(id, 10) })

    if (!user) {
        throw new Error(`User with id ${id} not found.`)
    }

    if (input.name !== undefined && input.name !== null) {
        if (isBlank(input.name)) {
            throw new Error("Name cannot be empty.")
        }

        user.name = input.name.trim()
    }

    if (input.email !== undefined && input.email !== null) {
        if (isBlank(input.email)) {
            throw new Error("Email cannot be empty.")
        }

        const normalizedEmail = input.email.trim().toLowerCase()
        await ensureUniqueEmail(normalizedEmail, user.id)
        user.email = normalizedEmail
    }

    if (input.age !== undefined && input.age !== null) {
        if (isInvalidAge(input.age)) {
            throw new Error("Age must be a positive integer or zero.")
        }

        user.age = input.age
    }

    await user.save()
    return toUserResponse(user)
}

const deleteUser = async id => {
    const deletedUser = await User.findOneAndDelete({ id: parseInt(id, 10) }).lean()

    if (!deletedUser) {
        throw new Error(`User with id ${id} not found.`)
    }

    return {
        success: true,
        message: `User ${deletedUser.name} deleted successfully.`,
        id: deletedUser.id,
    }
}

module.exports = {
    createUser,
    createUsers,
    deleteUser,
    filterUsers,
    getAllUsers,
    getUserByEmail,
    getUserById,
    searchUsers,
    updateUser,
    validateUniqueEmail,
}