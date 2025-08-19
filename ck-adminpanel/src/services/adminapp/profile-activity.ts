import network from '@/utils/network';
const PROFILE_ACTIVITY_PREFIX = 'profile-activity';

const getProfileActivity = (search: string, page: number, size: number) => {
  return network.get(`${PROFILE_ACTIVITY_PREFIX}/list`, {
    search,
    page,
    size,
  });
};

export default { getProfileActivity };
