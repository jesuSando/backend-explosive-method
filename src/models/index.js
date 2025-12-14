const User = require('./User');
const Video = require('./Video');

User.hasMany(Video, {
    foreignKey: 'user_id',
    as: 'videos',
    onDelete: 'CASCADE'
});

Video.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

const VideoModel = Video;
if (!VideoModel.rawAttributes.user_id) {
    VideoModel.init(VideoModel.rawAttributes, {
        sequelize: VideoModel.sequelize,
        modelName: 'Video',
        tableName: 'videos'
    });

    VideoModel.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'user'
    });
}

module.exports = {
    User,
    Video: VideoModel
};