const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const ReactRefreshPlugin = require("@pmmmwh/react-refresh-webpack-plugin");
const base = require("./webpack.base");

const dev = !base.isProd;
const port = process.env.PORT || 1212;
const styleLoader = dev ? "style-loader" : MiniCssExtractPlugin.loader;

module.exports = {
    name: "renderer",
    mode: base.mode,
    devtool: base.devtool,
    target: "web",
    entry: path.join(base.root, "src/renderer/index.jsx"),
    output: {
        path: path.join(base.root, "dist/renderer"),
        publicPath: dev ? `http://localhost:${port}/` : "./",
        filename: dev ? "[name].js" : "[name].[contenthash].js",
        assetModuleFilename: "assets/[name][ext]",
        clean: !dev
    },
    resolve: base.resolve,
    module: {
        rules: [
            {
                test: /\.jsx?$/,
                exclude: /node_modules/,
                use: {
                    loader: "babel-loader",
                    options: {
                        cacheDirectory: true,
                        plugins: dev ? [require.resolve("react-refresh/babel")] : []
                    }
                }
            },
            { test: /\.css$/, use: [styleLoader, "css-loader"] },
            { test: /\.(scss|sass)$/, use: [styleLoader, "css-loader", "sass-loader"] },
            { test: /\.(png|jpe?g|gif|svg|ico|woff2?|ttf|otf|eot)$/, type: "asset" }
        ]
    },
    plugins: [
        ...base.plugins,
        new HtmlWebpackPlugin({ template: path.join(base.root, "src/renderer/index.html") }),
        ...(dev ? [new ReactRefreshPlugin()] : [new MiniCssExtractPlugin({ filename: "[name].[contenthash].css" })])
    ],
    optimization: { minimizer: [new CssMinimizerPlugin()] },
    devServer: { port, hot: true, headers: { "Access-Control-Allow-Origin": "*" } }
};
