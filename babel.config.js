module.exports = api => {
    const dev = api.env(["development", "test"]);
    return {
        presets: [
            ["@babel/preset-env", { targets: { electron: require("electron/package.json").version } }],
            ["@babel/preset-react", { runtime: "automatic", development: dev }]
        ]
    };
};
