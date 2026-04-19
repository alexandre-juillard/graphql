const parseAllowedTokens = value => {
    if (!value) {
        return ["dev-mutation-token"]
    }

    return value
        .split(",")
        .map(token => token.trim())
        .filter(Boolean)
}

const allowedMutationTokens = parseAllowedTokens(process.env.ALLOWED_MUTATION_TOKENS)

const extractMutationToken = request => {
    const apiTokenHeader = request.headers["x-api-token"]
    const authorizationHeader = request.headers.authorization

    if (typeof apiTokenHeader === "string" && apiTokenHeader.trim() !== "") {
        return apiTokenHeader.trim()
    }

    if (typeof authorizationHeader === "string") {
        const [scheme, token] = authorizationHeader.split(" ")

        if (scheme?.toLowerCase() === "bearer" && token?.trim()) {
            return token.trim()
        }
    }

    return null
}

const ensureAuthorizedMutation = mutationToken => {
    if (!mutationToken) {
        throw new Error("Unauthorized mutation: missing token.")
    }

    if (!allowedMutationTokens.includes(mutationToken)) {
        throw new Error("Unauthorized mutation: invalid token.")
    }
}

module.exports = {
    allowedMutationTokens,
    ensureAuthorizedMutation,
    extractMutationToken,
}