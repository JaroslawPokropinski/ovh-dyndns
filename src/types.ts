export type Credentials = {
  appKey: string;
  appSecret: string;
  consumerKey: string;
};

export type OvhRecord = {
  name: string;
  type: 'A' | 'AAAA' | (string & {});
};

export type Config = {
  records: Record<string, Omit<OvhRecord, 'name'>>;
};
