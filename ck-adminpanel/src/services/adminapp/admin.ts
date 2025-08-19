import network from '@/utils/network';

const USERS = 'office-user';

const loginService = (userData: { email: string; password: string }) => {
  return network.post(`${USERS}/login`, userData);
};

const registerService = (userData: { email: string; password: string }) => {
  return network.post(`${USERS}/register`, userData);
};

export default {
  loginService,
  registerService,
};
