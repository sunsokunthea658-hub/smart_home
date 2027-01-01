// The signed-in user: { email, token }
const KEY = 'user';

export const getUser = () => {
    try {
        return JSON.parse(sessionStorage.getItem(KEY));
    } catch {
        return null;
    }
};

export const saveUser = (user) => {
    sessionStorage.setItem(KEY, JSON.stringify(user));
};

export const clearUser = () => {
    sessionStorage.removeItem(KEY);
};
