const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const base = require("./webpack.base");

const targets = { main: "electron-main", preload: "electron-preload", backend: "electron-renderer" };

const make = name => ({
    name,
    mode: base.mode,
    devtool: base.devtool,
    target: targets[name],
    entry: path.join(base.root, "src", name, `${name}.js`),
    output: {
        path: path.join(base.root, "dist", name),
        filename: `${name}.js`,
        assetModuleFilename: "assets/[name][ext]"
    },
    externals: {
        electron: "commonjs2 electron",
        "zentcash-wallet-backend": "commonjs2 zentcash-wallet-backend"
    },
    module: {
        rules: [
            base.babelRule,
            // El proceso principal necesita los iconos de la ventana como ficheros en dist/main/assets
            ...(name === "main" ? [{ test: /\.(png|ico)$/, type: "asset/resource" }] : [])
        ]
    },
    resolve: base.resolve,
    plugins: [
        ...base.plugins,
        ...(name === "backend"
            ? [
                  new HtmlWebpackPlugin({
                      template: path.join(base.root, "src/backend/backend.html"),
                      filename: "backend.html"
                  })
              ]
            : [])
    ],
    node: { __dirname: false, __filename: false }
});

module.exports = Object.keys(targets).map(make);
