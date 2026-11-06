export const environment = {
    apiBaseUrl: 'http://localhost:3000/api',
    apiAuthUrl: 'http://localhost:3000/api/auth',
    production: false,
    regex: {
        password: '^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$',
    },
};
