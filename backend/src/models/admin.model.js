const mongoose = require('mongoose');
const { APPS, APP_ROLES, ROLES } = require('../constants');

const appRoleSchema = new mongoose.Schema(
    {
        app: {
            type: String,
            enum: [APPS.SERVICEDUNIA, APPS.DESK, APPS.QUOTE],
            required: true,
        },
        role: {
            type: String,
            enum: Object.values(APP_ROLES),
            required: true,
        },
    },
    { _id: false }
);

const adminSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            select: false // Hide password by default
        },
        role: {
            type: String,
            enum: Object.values(ROLES),
            default: ROLES.ADMIN
        },
        appRoles: {
            type: [appRoleSchema],
            default: []
        },
        isActive: {
            type: Boolean,
            default: true
        },
        tokenVersion: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

// Revoke existing sessions on sensitive changes & enforce bcrypt 72-byte safety
adminSchema.pre('save', async function (next) {
    if (
        !this.isNew &&
        (this.isModified('password') ||
            this.isModified('role') ||
            this.isModified('appRoles') ||
            (this.isModified('isActive') && this.isActive === false))
    ) {
        this.tokenVersion = (Number(this.tokenVersion) || 0) + 1;
    }
    if (!this.isModified('password')) return next();
    if (Buffer.byteLength(String(this.password || ''), 'utf8') > 72) {
        return next(new Error('Password must not exceed 72 UTF-8 bytes'));
    }
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Method to compare password
adminSchema.methods.comparePassword = async function (candidatePassword) {
    const bcrypt = require('bcryptjs');
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('Admin', adminSchema);
