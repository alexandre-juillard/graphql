const mongoose = require("mongoose")

const userSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true, index: true },
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, trim: true, lowercase: true },
        age: { type: Number, required: true, min: 0 },
    },
    {
        versionKey: false,
        timestamps: true,
    }
)

module.exports = mongoose.model("User", userSchema)