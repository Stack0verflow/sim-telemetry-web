module.exports = function (config) {
    config.set({
        basePath: '',
        frameworks: ['jasmine'],
        browsers: ['ChromeHeadlessNoSandbox'],
        plugins: [
            require('karma-jasmine'),
            require('karma-chrome-launcher'),
            require('karma-jasmine-html-reporter'),
            require('karma-coverage'),
        ],
        customLaunchers: {
            ChromeHeadlessNoSandbox: {
                base: 'ChromeHeadless',
                flags: [
                    '--disable-gpu',
                    '--disable-dev-shm-usage',
                    '--no-sandbox',
                ],
            },
        },
        client: {
            clearContext: false,
        },
        coverageReporter: {
            dir: `${__dirname}/coverage`,
            subdir: '.',
            reporters: [
                { type: 'html' },
                { type: 'json-summary' },
                { type: 'text-summary' },
            ],
        },
        reporters: ['progress', 'kjhtml'],
        port: 9876,
        colors: true,
        logLevel: config.LOG_INFO,
        autoWatch: true,
        singleRun: false,
        restartOnFileChange: true,
    });
};
