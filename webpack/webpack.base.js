const path = require("path");
const webpack = require("webpack");

const isProd = process.env.NODE_ENV === "production";

module.exports = {
    root: path.resolve(__dirname, ".."),
    isProd,
    mode: isProd ? "production" : "development",
    devtool: isProd ? "source-map" : "inline-source-map",
    resolve: { extensions: [".js", ".jsx", ".json"] },
    babelRule: {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: { loader: "babel-loader", options: { cacheDirectory: true } }
    },
    plugins: [
        new webpack.EnvironmentPlugin({ NODE_ENV: isProd ? "production" : "development" })
    ]
};
