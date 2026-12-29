export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  MainApp: undefined;
  ServiceDetail: { serviceId: string };
  CreateOrder: { serviceId?: string };
  OrderDetail: { orderId: string };
};

export type MainTabParamList = {
  Beranda: undefined;
  Pesanan: undefined;
  Profil: undefined;
};
