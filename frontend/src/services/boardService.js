import api from './api';

export const getBoards = () =>
    api.get('/api/boards/').then(res => res.data);

// GPIO numbers allowed for each kind of part
export const getPinOptions = () =>
    api.get('/api/boards/pins').then(res => res.data);

export const addBoard = (name) =>
    api.post('/api/boards/', { name }).then(res => res.data);

export const updateBoard = (id, changes) =>
    api.put(`/api/boards/${id}`, changes).then(res => res.data);

export const deleteBoard = (id) =>
    api.delete(`/api/boards/${id}`).then(res => res.data);
