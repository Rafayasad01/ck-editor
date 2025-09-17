import network from '@/utils/network';

const DOCUMENT = 'document';

const list = (qp: any) => {
  return network.get(`${DOCUMENT}/list`, qp);
};

export default {
  list,
};
